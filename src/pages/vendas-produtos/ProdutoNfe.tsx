import { useCallback, useEffect, useMemo, useState } from 'react'
import { FileText, Upload } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { brl, fmtDate } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'
import {
  getNfeProductNotes,
  createNfeProductNote,
  deleteNfeProductNote,
  type NfeProductNote,
} from '@/services/nfe-product'

/**
 * NOTAS FISCAIS DE PRODUTOS (NFe modelo 55) — FASE 1: registro/importação da
 * nota AUTORIZADA. A assinatura e a transmissão SEFAZ acontecem FORA da
 * plataforma (openssl nunca existirá na VM Skip — suporte Skip): esta tela NÃO
 * transmite. A nota fica vinculada à venda de produto (sale_id) quando houver.
 */

type ImportPreview = {
  number: string
  series: string
  accessKey: string
  issuedAt: string
  totalProducts: number
  total: number
  items: { description: string; quantity: number; unit_price: number; total_price: number }[]
  destName: string
  destDocument: string
  natureza: string
  cfop: string
  xml: string
}

const num = (v: string | null | undefined) => Number(v) || 0

function firstText(el: Element | null | undefined, tag: string): string {
  return el?.getElementsByTagName(tag)[0]?.textContent?.trim() || ''
}

/** Lê o XML da NFe autorizada (leiaute 4.00) para conferência antes de gravar. */
function parseNfeImport(xml: string): ImportPreview | null {
  const doc = new DOMParser().parseFromString(xml, 'text/xml')
  if (doc.getElementsByTagName('parsererror').length > 0) return null
  const inf = doc.getElementsByTagName('infNFe')[0]
  if (!inf) return null

  const ide = inf.getElementsByTagName('ide')[0]
  const emit = inf.getElementsByTagName('emit')[0]
  const dest = inf.getElementsByTagName('dest')[0]
  const tot = inf.getElementsByTagName('ICMSTot')[0]

  // Chave: atributo Id="NFe..." tem prioridade; fallback: tag protNFe/infProt.
  let accessKey = (inf.getAttribute('Id') || '').replace(/^NFe/, '')
  if (!accessKey) {
    accessKey = firstText(inf, 'chNFe')
  }

  const dEmi = firstText(ide, 'dhEmi') || firstText(ide, 'dEmi')

  const items: ImportPreview['items'] = []
  const dets = inf.getElementsByTagName('det')
  for (let i = 0; i < dets.length; i++) {
    const prod = dets[i].getElementsByTagName('prod')[0]
    if (!prod) continue
    const qCom = num(firstText(prod, 'qCom'))
    const vUnCom = num(firstText(prod, 'vUnCom'))
    const vProd = num(firstText(prod, 'vProd'))
    items.push({
      description: firstText(prod, 'xProd') || firstText(prod, 'cProd') || `Item ${i + 1}`,
      quantity: qCom,
      unit_price: vUnCom,
      total_price: vProd || qCom * vUnCom,
    })
  }

  const totalProducts = num(firstText(tot, 'vProd'))
  const total = num(firstText(tot, 'vNF'))
  const discount = num(firstText(tot, 'vDesc'))
  const shipping = num(firstText(tot, 'vFrete'))

  const cfops: string[] = []
  for (let i = 0; i < dets.length; i++) {
    const cfop = firstText(dets[i], 'CFOP')
    if (cfop && !cfops.includes(cfop)) cfops.push(cfop)
  }

  return {
    number: firstText(ide, 'nNF'),
    series: firstText(ide, 'serie') || '1',
    accessKey,
    issuedAt: dEmi ? new Date(dEmi).toISOString() : new Date().toISOString(),
    totalProducts,
    total,
    items,
    destName: firstText(dest, 'xNome'),
    destDocument: firstText(dest, 'CNPJ') || firstText(dest, 'CPF'),
    natureza: firstText(ide, 'natOp') || 'VENDA DE MERCADORIA',
    cfop: cfops.join(', '),
    // vProd do XML inclui desconto/frete — a nota guarda o total líquido.
    total: total || totalProducts - discount + shipping,
    xml,
  }
}

export default function ProdutoNfe() {
  const { toast } = useToast()
  const [notes, setNotes] = useState<NfeProductNote[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [importing, setImporting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<NfeProductNote | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const list = await getNfeProductNotes()
      setNotes(list)
      setErro('')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao carregar notas.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRealtime('nfe_notes', load)

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return notes
    return notes.filter(
      (n) =>
        (n.number || '').toLowerCase().includes(q) ||
        (n.access_key || '').includes(q) ||
        String(n.expand?.sale_id?.number ?? '').includes(q) ||
        (n.dest_data?.name || '').toLowerCase().includes(q),
    )
  }, [notes, busca])

  const onFile = async (file: File) => {
    try {
      const text = await file.text()
      if (!/<infNFe/i.test(text)) {
        toast({
          title: 'Arquivo inválido',
          description: 'Escolha um XML de NFe (modelo 55) autorizado.',
          variant: 'destructive',
        })
        return
      }
      const parsed = parseNfeImport(text)
      if (!parsed || !parsed.number) {
        toast({
          title: 'XML não reconhecido',
          description: 'Não foi possível ler a NFe deste XML.',
          variant: 'destructive',
        })
        return
      }
      setPreview(parsed)
    } catch (err) {
      toast({
        title: 'Falha ao ler o arquivo',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    }
  }

  const confirmImport = async () => {
    if (!preview) return
    setImporting(true)
    try {
      const dup = notes.find((n) => n.access_key && n.access_key === preview.accessKey)
      if (dup) {
        toast({
          title: 'Nota já importada',
          description: `A chave ${preview.accessKey.slice(0, 10)}… já está registrada.`,
          variant: 'destructive',
        })
        setImporting(false)
        return
      }
      await createNfeProductNote({
        sale_id: '',
        number: preview.number,
        series: preview.series,
        access_key: preview.accessKey,
        status: 'autorizada',
        issued_at: preview.issuedAt,
        total_products: preview.totalProducts,
        total: preview.total,
        items_data: preview.items,
        dest_data: { name: preview.destName, document: preview.destDocument },
        xml_autorizado: preview.xml,
      })
      toast({ title: 'NFe importada e registrada como autorizada.' })
      setPreview(null)
      void load()
    } catch (err) {
      toast({
        title: 'Falha ao importar a nota',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setImporting(false)
    }
  }

  const excluir = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteNfeProductNote(deleteTarget.id)
      toast({ title: 'Registro da nota removido.' })
      setDeleteTarget(null)
      void load()
    } catch (err) {
      toast({
        title: 'Falha ao remover o registro',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  const baixarXml = (n: NfeProductNote) => {
    if (!n.xml_autorizado) return
    const blob = new Blob([n.xml_autorizado], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nfe-${n.number || n.id}.xml`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Notas fiscais de produtos (NFe)</CardTitle>
          <div>
            <Label htmlFor="nfe-xml-upload" className="sr-only">
              Importar XML da NFe autorizada
            </Label>
            <Input
              id="nfe-xml-upload"
              type="file"
              accept=".xml,text/xml,application/xml"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void onFile(f)
                e.target.value = ''
              }}
            />
            <Button
              onClick={() => document.getElementById('nfe-xml-upload')?.click()}
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
            >
              <Upload className="mr-1 size-4" /> Importar XML
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="nfe-busca">Buscar</Label>
              <Input
                id="nfe-busca"
                type="search"
                placeholder="Número, chave ou destinatário"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
          </div>

          {erro && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {erro}
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nº</TableHead>
                  <TableHead>Série</TableHead>
                  <TableHead>Emissão</TableHead>
                  <TableHead>Destinatário</TableHead>
                  <TableHead>Chave de acesso</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ) : filtradas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-sm text-muted-foreground">
                      Nenhuma nota fiscal de produto registrada. Importe o XML da nota autorizada
                      para registrá-la aqui.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtradas.map((n) => (
                    <TableRow key={n.id}>
                      <TableCell className="font-medium">{n.number || '—'}</TableCell>
                      <TableCell>{n.series || '1'}</TableCell>
                      <TableCell>{fmtDate(n.issued_at || n.created)}</TableCell>
                      <TableCell className="max-w-48 truncate">
                        {n.dest_data?.name || '—'}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {n.access_key ? `${n.access_key.slice(0, 12)}…` : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={n.status === 'autorizada' ? 'secondary' : 'destructive'}>
                          {n.status === 'autorizada' ? 'Autorizada' : 'Cancelada'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {brl(Number(n.total) || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!n.xml_autorizado}
                            onClick={() => baixarXml(n)}
                          >
                            <FileText className="mr-1 size-4" /> XML
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Remover registro da nota ${n.number || ''}`}
                            onClick={() => setDeleteTarget(n)}
                          >
                            Remover
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <p className="text-xs text-muted-foreground">
            A emissão (assinatura A1 e transmissão SEFAZ) acontece fora da plataforma — aqui a nota
            AUTORIZADA é registrada/importada e fica vinculada à venda de produto quando informada.
          </p>
        </CardContent>
      </Card>

      {/* Conferência antes de gravar a nota importada */}
      <Dialog open={!!preview} onOpenChange={(v) => !v && setPreview(null)}>
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Conferir nota antes de importar</DialogTitle>
            <DialogDescription>
              Confira os dados lidos do XML da NFe autorizada. A nota será gravada como
              &ldquo;autorizada&rdquo; e vinculada à venda quando houver.
            </DialogDescription>
          </DialogHeader>
          {preview && (
            <div className="grid gap-3 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground">Número/Série: </span>
                  <span className="font-medium">
                    {preview.number} / {preview.series}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Emissão: </span>
                  <span className="font-medium">{fmtDate(preview.issuedAt)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Destinatário: </span>
                  <span className="font-medium">
                    {preview.destName || '—'}
                    {preview.destDocument ? ` (${preview.destDocument})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Natureza: </span>
                  <span className="font-medium">{preview.natureza}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">CFOP(s): </span>
                  <span className="font-medium">{preview.cfop || '—'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Total: </span>
                  <span className="font-medium tabular-nums">{brl(preview.total)}</span>
                </div>
              </div>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descrição</TableHead>
                      <TableHead className="text-right">Qtd.</TableHead>
                      <TableHead className="text-right">Unitário</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.items.map((it, i) => (
                      <TableRow key={i}>
                        <TableCell className="max-w-56 truncate">{it.description}</TableCell>
                        <TableCell className="text-right tabular-nums">{it.quantity}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {brl(it.unit_price)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {brl(it.total_price)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreview(null)}>
              Voltar
            </Button>
            <Button
              onClick={confirmImport}
              disabled={importing}
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
            >
              {importing ? 'Importando...' : 'Importar nota'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de remoção do registro */}
      <Dialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remover registro da nota?</DialogTitle>
            <DialogDescription>
              O registro importado sai da lista. A venda de produto e o estoque não são alterados —
              e o XML pode ser importado de novo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={excluir} disabled={deleting}>
              {deleting ? 'Removendo...' : 'Remover'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
