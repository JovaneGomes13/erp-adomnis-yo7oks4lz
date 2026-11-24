import { useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, FileUp, Loader2, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter } from '@/lib/company'
import { todayISO, brl } from '@/lib/format'
import { parseNfseXml, type NfseXmlData } from '@/lib/nfse-xml-parser'
import { createNfseNote, getNfseNotes } from '@/services/nfse'
import { createCustomer, getCustomers } from '@/services/customers'

// Importação de XMLs de NFS-e emitidas no fisco (janela jan/2026 → hoje).
//
// Fluxo: o usuário escolhe 1..N arquivos .xml → parse (NfseXmlData) → tela de
// revisão com vencimento editável por nota → confirmação grava, POR nota:
//   1) o cliente (vinculado pelo documento, criado se não existir);
//   2) o título em accounts_receivable — Pendente, com company do usuário,
//      pronto para baixa/conciliação (sem movimentação, sem saldo);
//   3) a nota em nfse_notes com status 'autorizada' + receivable_id vinculado
//      (o hook on_nfse_note_create NÃO cria outro título quando receivable_id
//      vem preenchido, e NÃO renumera quando number vem preenchido).
// Por fim, nfse_emitters.last_note_number avança para o maior número importado
// (as próximas notas emitidas no ERP continuam a sequência real do fisco).
//
// Nada de hook financeiro é tocado: o título nasce Pendente e a baixa segue o
// fluxo já existente (hook cria a bank_transaction e atualiza o saldo).

type ImportRow = {
  fileName: string
  data?: NfseXmlData
  error?: string
  dueDate: string
  duplicate?: boolean
  status?: 'ok' | 'erro' | 'gravando' | 'gravado'
  resultMsg?: string
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: () => void
}

const digits = (v: string) => (v || '').replace(/\D/g, '')

const firstOfMonthISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-01-01`
}

export default function NfseImportXmlDialog({ open, onOpenChange, onImported }: Props) {
  const [rows, setRows] = useState<ImportRow[]>([])
  const [parsing, setParsing] = useState(false)
  const [importing, setImporting] = useState(false)
  const [done, setDone] = useState<{ ok: number; fail: number } | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const titleValue = (r: ImportRow): number => {
    const d = r.data!
    return d.issRetained ? d.netValue : d.grossValue || d.netValue
  }

  const reset = () => {
    setRows([])
    setDone(null)
    setParsing(false)
    setImporting(false)
  }

  const handleOpenChange = (o: boolean) => {
    if (!o && !importing) reset()
    onOpenChange(o)
  }

  const readFiles = async (files: FileList | File[]) => {
    setParsing(true)
    setDone(null)
    try {
      // Números já gravados (empresa do usuário) — base da anti-duplicidade.
      const existing = await getNfseNotes()
      const existingNumbers = new Set(existing.map((n) => Number(n.number)))

      const fileArr = Array.from(files).filter((f) => /\.xml$/i.test(f.name) || /xml/i.test(f.type))
      const newRows: ImportRow[] = []
      const seenInBatch = new Set<number>()

      for (const file of fileArr) {
        try {
          const text = await file.text()
          const data = parseNfseXml(text)
          const duplicate =
            existingNumbers.has(Number(data.number)) || seenInBatch.has(Number(data.number))
          seenInBatch.add(Number(data.number))
          newRows.push({
            fileName: file.name,
            data,
            duplicate,
            // Vencimento: data de pagamento no XML, senão competência, senão
            // emissão — sempre editável na tabela antes de confirmar.
            dueDate:
              data.paymentDate || data.competence || data.issuedAt?.slice(0, 10) || todayISO(),
            status: duplicate ? 'erro' : undefined,
            resultMsg: duplicate ? `Nota nº ${data.number} já está importada.` : undefined,
          })
        } catch (err: any) {
          newRows.push({
            fileName: file.name,
            error: err?.message || 'XML não reconhecido como NFS-e.',
            dueDate: '',
            status: 'erro',
          })
        }
      }

      if (newRows.length === 0) {
        newRows.push({
          fileName: '—',
          error: 'Nenhum arquivo .xml selecionado.',
          dueDate: '',
          status: 'erro',
        })
      }
      setRows((prev) => [...prev, ...newRows])
    } catch (err: any) {
      setRows([
        {
          fileName: '—',
          error: err?.message || 'Falha ao ler os arquivos.',
          dueDate: '',
          status: 'erro',
        },
      ])
    } finally {
      setParsing(false)
    }
  }

  const importable = rows.filter((r) => r.data && !r.duplicate && r.status !== 'gravado')

  const handleImport = async () => {
    if (importable.length === 0) return
    setImporting(true)
    let ok = 0
    let fail = 0

    // Categoria padrão "1.01.02 Receitas de Serviços" do plano de contas da
    // empresa; fallback: qualquer Receita. Título fica sem categoria se falhar.
    let categoryId = ''
    try {
      const cats = await pb
        .collection('financial_categories')
        .getFullList({ filter: withCompanyFilter() })
      const receitas = cats.filter((c) => c.type === 'Receita')
      const pref =
        receitas.find((c) => /1\.01\.02/.test(c.name)) ||
        receitas.find((c) => /servi/i.test(c.name)) ||
        receitas[0]
      categoryId = pref?.id || ''
    } catch {
      // sem categoria: o título é criado igualmente
    }

    const userId = pb.authStore.record?.id

    for (const row of importable) {
      const data = row.data!
      setRows((prev) =>
        prev.map((r) => (r.fileName === row.fileName ? { ...r, status: 'gravando' } : r)),
      )
      try {
        // 1) Cliente: vincula pelo documento, cria quando não existe.
        let customerId = ''
        const doc = digits(data.tomador.doc)
        if (doc) {
          const found = (await getCustomers()).find((c) => digits(c.document) === doc)
          customerId = found?.id || ''
          if (!customerId) {
            const created = await createCustomer({
              document: doc,
              name: data.tomador.nome || 'Tomador NFS-e',
              email: data.tomador.email || '',
              street: data.tomador.logradouro || '',
              number: data.tomador.numero || '',
              city: data.tomador.cidade || '',
              state: data.tomador.uf || '',
              zip_code: digits(data.tomador.cep || ''),
              status: 'Ativo',
            })
            customerId = created.id
          }
        }

        // 2) Título em Contas a Receber — Pendente, sem movimentação (a baixa
        // pelo fluxo normal gera a bank_transaction e move o saldo).
        const dueDate = row.dueDate || data.competence || data.issuedAt?.slice(0, 10) || todayISO()
        const competence = data.competence || data.issuedAt?.slice(0, 10) || dueDate
        const receivable = await pb.collection('accounts_receivable').create(
          withCompany({
            user_id: userId,
            customer_id: customerId || undefined,
            description: `NFS-e ${data.number}${data.serviceDescription ? ` — ${data.serviceDescription}` : ''}`,
            // ISS retido: entra no caixa o líquido; não retido: o bruto
            // (mesma regra dos títulos criados na emissão pelo ERP).
            amount: titleValue(row),
            due_date: dueDate,
            competence_date: competence,
            status: 'Pendente',
            category_id: categoryId || undefined,
          }),
        )

        // 3) Nota com status autorizada (veio do fisco) e receivable_id — o
        // hook do servidor não renumera e não cria outro título.
        await createNfseNote({
          number: data.number,
          status: 'autorizada',
          access_key: data.accessKey || '',
          fiscal_number: String(data.number),
          authorized_at: data.issuedAt || '',
          competence_date: competence,
          gross_value: data.grossValue,
          net_value: data.netValue,
          iss_value: data.issValue,
          iss_retained: data.issRetained,
          cbs_value: data.cbsValue,
          ibs_value: data.ibsValue,
          service_code: data.serviceCode || '',
          service_description: data.serviceDescription || '',
          tomador_data: { ...data.tomador },
          receivable_id: receivable.id,
          dps_payload: { importado: true, arquivo: row.fileName },
        })

        ok++
        setRows((prev) =>
          prev.map((r) =>
            r.fileName === row.fileName
              ? { ...r, status: 'gravado', resultMsg: 'Nota e título gravados.' }
              : r,
          ),
        )
      } catch (err: any) {
        fail++
        setRows((prev) =>
          prev.map((r) =>
            r.fileName === row.fileName
              ? {
                  ...r,
                  status: 'erro',
                  resultMsg: err?.message || 'Falha ao gravar a nota/título.',
                }
              : r,
          ),
        )
      }
    }

    // Continuidade da numeração: as próximas notas emitidas no ERP seguem após
    // o maior número importado (o emissor mantém last_note_number).
    const maxImported = Math.max(
      0,
      ...rows.filter((r) => r.data).map((r) => Number(r.data!.number) || 0),
    )
    if (maxImported > 0) {
      try {
        const emitters = await pb
          .collection('nfse_emitters')
          .getList(1, 1, { filter: withCompanyFilter() })
        const em = emitters.items[0]
        if (em && Number(em.last_note_number || 0) < maxImported) {
          await pb.collection('nfse_emitters').update(em.id, { last_note_number: maxImported })
        }
      } catch {
        // Não bloqueia a importação: o fallback do hook (maior número + 1) cobre.
      }
    }

    setImporting(false)
    setDone({ ok, fail })
    if (ok > 0) onImported()
  }

  const totalValor = importable.reduce((s, r) => s + titleValue(r), 0)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Importar XML de NFS-e</DialogTitle>
          <DialogDescription>
            Selecione os XMLs das notas emitidas no portal do fisco (Padrão Nacional ou ABRASF).
            Cada nota é gravada como Autorizada e gera um título Pendente em Contas a Receber,
            pronto para baixa e conciliação.
          </DialogDescription>
        </DialogHeader>

        <div
          className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
            dragOver ? 'border-[#024756] bg-[#024756]/5' : 'border-[#e6e6e6]'
          }`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            if (e.dataTransfer.files?.length) readFiles(e.dataTransfer.files)
          }}
        >
          <FileUp className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            Arraste os arquivos .xml aqui ou selecione no botão abaixo. Período sugerido: jan/2026
            até hoje.
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <input
              ref={fileInputRef}
              id="nfse-import-xml-input"
              type="file"
              accept=".xml,text/xml,application/xml"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) readFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={parsing || importing}
              onClick={() => fileInputRef.current?.click()}
            >
              {parsing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              {parsing ? 'Lendo arquivos...' : 'Selecionar XMLs'}
            </Button>
          </div>
          <Label htmlFor="nfse-import-xml-input" className="sr-only">
            Selecionar arquivos XML de NFS-e
          </Label>
        </div>

        {rows.length > 0 && (
          <ScrollArea className="flex-1 min-h-0 rounded-lg border border-[#e6e6e6]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Arquivo / Nº</TableHead>
                  <TableHead>Tomador</TableHead>
                  <TableHead className="text-right">Bruto</TableHead>
                  <TableHead className="text-right">Líquido</TableHead>
                  <TableHead>Vencimento do título</TableHead>
                  <TableHead>Situação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.fileName + (r.data?.number ?? '')}>
                    <TableCell className="max-w-[220px]">
                      <p className="truncate text-sm font-medium" title={r.fileName}>
                        {r.fileName}
                      </p>
                      {r.data && (
                        <p className="text-xs text-muted-foreground">
                          Nota nº {r.data.number}
                          {r.data.competence ? ` · competência ${r.data.competence}` : ''}
                          {r.data.accessKey ? ' · com chave' : ''}
                        </p>
                      )}
                      {r.data?.serviceDescription && (
                        <p
                          className="truncate text-xs text-muted-foreground"
                          title={r.data.serviceDescription}
                        >
                          {r.data.serviceDescription}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[180px]">
                      {r.data ? (
                        <>
                          <p className="truncate text-sm">{r.data.tomador.nome || '—'}</p>
                          <p className="text-xs text-muted-foreground">
                            {r.data.tomador.doc || '—'}
                          </p>
                        </>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {r.data ? brl(r.data.grossValue) : '—'}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {r.data ? brl(r.data.netValue) : '—'}
                    </TableCell>
                    <TableCell>
                      {r.data && !r.duplicate && r.status !== 'gravado' ? (
                        <Input
                          type="date"
                          aria-label={`Vencimento do título da nota ${r.data.number}`}
                          value={r.dueDate}
                          disabled={importing}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x) =>
                                x.fileName === r.fileName ? { ...x, dueDate: e.target.value } : x,
                              ),
                            )
                          }
                          className="w-36"
                        />
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      {r.status === 'gravado' ? (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
                          <CheckCircle2 className="mr-1 h-3 w-3" /> Importada
                        </Badge>
                      ) : r.status === 'gravando' ? (
                        <Badge variant="outline">
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Gravando...
                        </Badge>
                      ) : r.duplicate ? (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                          Já importada
                        </Badge>
                      ) : r.error || r.resultMsg ? (
                        <div>
                          <Badge className="bg-rose-100 text-rose-800 border-rose-200">
                            <AlertCircle className="mr-1 h-3 w-3" /> Erro
                          </Badge>
                          <p className="mt-1 text-xs text-rose-700">{r.error || r.resultMsg}</p>
                        </div>
                      ) : (
                        <Badge variant="outline">Pronta</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-muted-foreground">
            {done ? (
              <span>
                {done.ok} nota(s) importada(s)
                {done.fail > 0 ? ` · ${done.fail} com erro` : ''}. Títulos criados em Contas a
                Receber como Pendentes.
              </span>
            ) : importable.length > 0 ? (
              <span>
                {importable.length} nota(s) a gravar · títulos totalizando {brl(totalValor)}
              </span>
            ) : (
              <span>Nenhuma nota válida pendente de gravação.</span>
            )}
          </div>
          <div className="flex gap-2">
            {rows.length > 0 && !importing && (
              <Button
                type="button"
                variant="ghost"
                className="text-rose-600 hover:text-rose-700"
                onClick={reset}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Limpar lista
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={importing}
            >
              {done ? 'Fechar' : 'Cancelar'}
            </Button>
            <Button
              type="button"
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              onClick={handleImport}
              disabled={importable.length === 0 || importing || !!done}
            >
              {importing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              {importing ? 'Importando...' : `Importar ${importable.length} nota(s)`}
            </Button>
          </div>
        </DialogFooter>
    </DialogContent>
  </Dialog>
)
}
                className="text-rose-600 hover:text-rose-700"
                onClick={reset}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Limpar lista
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={importing}
            >
              {done ? 'Fechar' : 'Cancelar'}
            </Button>
            <Button
              type="button"
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              onClick={handleImport}
              disabled={importable.length === 0 || importing || !!done}
            >
              {importing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              {importing ? 'Importando...' : `Importar ${importable.length} nota(s)`}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
