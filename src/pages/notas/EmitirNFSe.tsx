import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  FileText,
  Loader2,
  Printer,
  RotateCcw,
  Send,
  Settings2,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { LC116_SERVICES } from '@/lib/lc116'
import {
  deleteNfseNote,
  getNfseEmitter,
  getNfseNotes,
  isNfseAutorizada,
  type NfseEmitter,
  type NfseNote,
} from '@/services/nfse'
import NfseEmissorConfig from '@/components/notas/NfseEmissorConfig'
import NfseDeleteDialog from '@/components/notas/NfseDeleteDialog'
import NfseForm from '@/components/notas/NfseForm'
import NfseImportXmlDialog from '@/components/notas/NfseImportXmlDialog'
import NfseTransmissaoDialog from '@/components/notas/NfseTransmissaoDialog'

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  em_digitacao: { label: 'Em digitação', cls: 'bg-amber-100 text-amber-800' },
  pronta_para_transmissao: { label: 'Pronta para transmissão', cls: 'bg-blue-100 text-blue-800' },
  transmitida: { label: 'Autorizada', cls: 'bg-emerald-100 text-emerald-800' },
  autorizada: { label: 'Autorizada', cls: 'bg-emerald-100 text-emerald-800' },
  cancelada: { label: 'Cancelada', cls: 'bg-red-100 text-red-800' },
}

const brl = (v: number) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('pt-BR') : '—')

export default function EmitirNFSe() {
  const { toast } = useToast()
  const [tab, setTab] = useState<'emitir' | 'notas' | 'config'>('emitir')
  const [emitter, setEmitter] = useState<NfseEmitter | null>(null)
  const [emitterLoaded, setEmitterLoaded] = useState(false)
  const [notes, setNotes] = useState<NfseNote[]>([])
  const [loading, setLoading] = useState(true)
  const [viewing, setViewing] = useState<NfseNote | null>(null)
  const [deleting, setDeleting] = useState<NfseNote | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [transmitting, setTransmitting] = useState<NfseNote | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const reload = () => {
    setLoading(true)
    Promise.all([getNfseEmitter(), getNfseNotes()])
      .then(([em, ns]) => {
        setEmitter(em)
        setNotes(ns || [])
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(reload, [])

  // Recarrega quando o usuário volta para "notas" ou emite nova nota
  useEffect(() => {
    if (tab !== 'emitir') return
    // noop — notas são recarregadas após emissão pelo listener abaixo
  }, [tab])

  const serviceLabel = (code: string) => {
    const s = LC116_SERVICES.find((x) => x.code === code)
    return s ? `${s.code} — ${s.description}` : code
  }

  // Exclusão da nota: o hook on_nfse_note_delete.js no backend exclui também o
  // título em Contas a Receber vinculado (e estorna saldo, se recebido) — aqui
  // só chamamos o delete do registro.
  const handleDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await deleteNfseNote(deleting.id)
      toast({
        title: 'NFS-e excluída',
        description: deleting.receivable_id
          ? 'Nota e título de Contas a Receber removidos; saldo estornado quando aplicável.'
          : 'Nota removida do histórico.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      setDeleting(null)
      reload()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message || 'Falha ao excluir a nota.',
        variant: 'destructive',
      })
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Emitir NFS-e</h1>
          <p className="text-muted-foreground">
            Nota Fiscal de Serviço eletrônica — Padrão Nacional (CGNFS-e).
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={tab === 'emitir' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setTab('emitir')
              reload()
            }}
          >
            <FileText className="mr-2 h-4 w-4" /> Emitir
          </Button>
          <Button
            variant={tab === 'notas' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setTab('notas')
              reload()
            }}
          >
            Notas emitidas
          </Button>
          <Button
            variant={tab === 'config' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTab('config')}
          >
            <Settings2 className="mr-2 h-4 w-4" /> Emissor
          </Button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center p-8 text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Carregando...
        </div>
      )}

      {!loading && tab === 'config' && <NfseEmissorConfig onSaved={reload} />}

      {!loading && tab === 'emitir' && emitter && <NfseForm emitter={emitter} onEmitted={reload} />}
      {!loading && tab === 'emitir' && !emitter && (
        <Card className="border-[#e6e6e6]">
          <CardHeader>
            <CardTitle>Configure o emissor</CardTitle>
            <CardDescription>
              Antes de emitir, cadastre os dados da empresa prestadora na aba "Emissor".
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!loading && tab === 'notas' && (
        <Card className="border-[#e6e6e6]">
          <CardHeader>
            <CardTitle>Notas emitidas</CardTitle>
            <CardDescription>
              Histórico de NFS-e com número sequencial, tomador, valores e status.
            </CardDescription>
          </CardHeader>
          <div className="px-6 pb-2">
            <Button
              variant="outline"
              size="sm"
              className="border-[#024756] text-[#024756] hover:bg-[#024756]/5"
              onClick={() => setImportOpen(true)}
            >
              <Upload className="mr-2 h-4 w-4" /> Importar XML
            </Button>
          </div>
          <CardContent>
            {notes.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nenhuma nota emitida ainda.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nº</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Tomador</TableHead>
                    <TableHead>Serviço</TableHead>
                    <TableHead className="text-right">Bruto</TableHead>
                    <TableHead className="text-right">Líquido</TableHead>
                    <TableHead>Título vinculado</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notes.map((n) => {
                    const st = STATUS_LABEL[n.status] ?? { label: n.status, cls: 'bg-muted' }
                    return (
                      <TableRow key={n.id}>
                        <TableCell className="font-medium">{n.number}</TableCell>
                        <TableCell>{fmtDate(n.competence_date || n.created)}</TableCell>
                        <TableCell>{n.tomador_data?.nome ?? '—'}</TableCell>
                        <TableCell className="max-w-xs truncate">
                          {serviceLabel(n.service_code)}
                        </TableCell>
                        <TableCell className="text-right">{brl(n.gross_value)}</TableCell>
                        <TableCell className="text-right">{brl(n.net_value)}</TableCell>
                        <TableCell className="max-w-[180px] truncate text-xs text-muted-foreground">
                          {n.expand?.receivable_id?.description ?? '—'}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setViewing(n)}>
                              <Printer className="h-4 w-4" />
                            </Button>
                            {n.status === 'pronta_para_transmissao' && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 border-[#024756] px-2 text-xs text-[#024756] hover:bg-[#024756]/5"
                                onClick={() => setTransmitting(n)}
                              >
                                <Send className="mr-1 h-3.5 w-3.5" /> Transmitir
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:text-rose-700"
                              onClick={() => setDeleting(n)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Visualização / impressão */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto print:max-h-none print:overflow-visible">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#024756]" />
              NFS-e nº {viewing?.number}
              <span className="ml-2">
                <Badge variant="outline">
                  {STATUS_LABEL[viewing?.status ?? '']?.label ?? viewing?.status}
                </Badge>
              </span>
            </DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-4 text-sm print:text-black">
              {isNfseAutorizada(viewing) && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-1">
                  <p className="flex items-center gap-2 font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" /> Autorizada no fisco
                  </p>
                  {viewing.access_key && (
                    <p className="break-all font-mono text-xs">
                      Chave de acesso: <strong>{viewing.access_key}</strong>
                    </p>
                  )}
                  {viewing.fiscal_number && (
                    <p>
                      Número da NFS-e (fisco): <strong>{viewing.fiscal_number}</strong>
                    </p>
                  )}
                  {viewing.authorized_at && (
                    <p>
                      Emissão no fisco:{' '}
                      {new Date(viewing.authorized_at).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </p>
                  )}
                  {viewing.portal_protocol && <p>Protocolo: {viewing.portal_protocol}</p>}
                </div>
              )}
              <div className="rounded-lg border p-4 space-y-1">
                <p className="font-semibold">Prestador</p>
                <p>
                  {emitter?.razao_social} — CNPJ {emitter?.cnpj}
                </p>
                {emitter?.im && <p>IM: {emitter.im}</p>}
                {emitter?.endereco && <p>{emitter.endereco}</p>}
                <p className="text-muted-foreground">
                  Regime: {emitter?.regime} · Ambiente: {emitter?.ambiente}
                </p>
              </div>
              <div className="rounded-lg border p-4 space-y-1">
                <p className="font-semibold">Tomador</p>
                <p>{viewing.tomador_data?.nome}</p>
                <p>
                  {viewing.tomador_data?.docTipo === 'cpf' ? 'CPF' : 'CNPJ'}:{' '}
                  {viewing.tomador_data?.doc}
                </p>
                {viewing.tomador_data?.logradouro && (
                  <p>
                    {viewing.tomador_data.logradouro}, {viewing.tomador_data.numero} —{' '}
                    {viewing.tomador_data.bairro}, {viewing.tomador_data.cidade}/
                    {viewing.tomador_data.uf} — CEP {viewing.tomador_data.cep}
                  </p>
                )}
                {viewing.tomador_data?.email && <p>{viewing.tomador_data.email}</p>}
              </div>
              <div className="rounded-lg border p-4 space-y-1">
                <p className="font-semibold">Serviço</p>
                <p>{serviceLabel(viewing.service_code)}</p>
                <p>{viewing.service_description}</p>
                <p>Competência: {fmtDate(viewing.competence_date)}</p>
              </div>
              <div className="rounded-lg border p-4 space-y-1">
                <p className="font-semibold">Valores</p>
                <p>Valor bruto: {brl(viewing.gross_value)}</p>
                <p>
                  ISS: {brl(viewing.iss_value)} {viewing.iss_retained ? '(retido)' : '(não retido)'}
                </p>
                {(Number(viewing.cbs_value) > 0 || Number(viewing.ibs_value) > 0) && (
                  <>
                    <p>CBS: {brl(viewing.cbs_value)}</p>
                    <p>IBS: {brl(viewing.ibs_value)}</p>
                  </>
                )}
                <p className="font-semibold">Valor líquido: {brl(viewing.net_value)}</p>
              </div>
              <div className="flex gap-2 print:hidden">
                {viewing.status === 'pronta_para_transmissao' && (
                  <Button
                    variant="outline"
                    className="border-[#024756] text-[#024756]"
                    onClick={() => {
                      setViewing(null)
                      setTransmitting(viewing)
                    }}
                  >
                    <Send className="mr-2 h-4 w-4" /> Transmitir
                  </Button>
                )}
                {isNfseAutorizada(viewing) && (
                  <div className="flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Autorizada
                  </div>
                )}
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer className="mr-2 h-4 w-4" /> Imprimir
                </Button>
                <Button variant="outline" onClick={() => setViewing(null)}>
                  <X className="mr-2 h-4 w-4" /> Fechar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {loading === false && tab === 'notas' && notes.length > 0 && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <RotateCcw className="h-3 w-3" /> Clique no ícone de impressão para visualizar a nota.
        </p>
      )}

      {tab === 'notas' && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Notas "Prontas para transmissão" têm
          botão de transmissão pelo Emissor Nacional (nfse.gov.br/EmissorNacional).
        </p>
      )}

      <NfseDeleteDialog
        note={deleting}
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
      />

      <NfseTransmissaoDialog
        note={transmitting}
        emitter={emitter}
        open={!!transmitting}
        onOpenChange={(o) => !o && setTransmitting(null)}
        onAuthorized={reload}
      />

      <NfseImportXmlDialog open={importOpen} onOpenChange={setImportOpen} onImported={reload} />
    </div>
  )
}
