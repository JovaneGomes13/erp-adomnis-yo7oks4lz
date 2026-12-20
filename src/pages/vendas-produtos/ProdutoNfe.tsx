import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Package,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'
import { brl, fmtDate } from '@/lib/format'
import {
  getNfeProductNotes,
  deleteNfeProductNote,
  type NfeProductNote,
  createNfeProductNote,
} from '@/services/nfe-product'
import NfeEmissorConfig from '@/components/notas/NfeEmissorConfig'

type StatusInfo = {
  label: string
  className: string
  icon: typeof CheckCircle2
}

const STATUS_MAP: Record<string, StatusInfo> = {
  autorizada: {
    label: 'Autorizada',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  rejeitada: {
    label: 'Rejeitada',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    icon: XCircle,
  },
  processando: {
    label: 'Processando',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  em_digitacao: {
    label: 'Em digitação',
    className: 'bg-slate-50 text-slate-800 border-slate-200',
    icon: FileText,
  },
  cancelada: {
    label: 'Cancelada',
    className: 'bg-zinc-100 text-zinc-800 border-zinc-200',
    icon: XCircle,
  },
  erro: {
    label: 'Erro',
    className: 'bg-red-50 text-red-800 border-red-200',
    icon: AlertCircle,
  },
}

export default function ProdutoNfe() {
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<'list' | 'emitter'>('list')
  const [notes, setNotes] = useState<NfeProductNote[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('todos')

  // Modais de detalhes e exclusão
  const [selectedNote, setSelectedNote] = useState<NfeProductNote | null>(null)
  const [viewXmlNote, setViewXmlNote] = useState<NfeProductNote | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<NfeProductNote | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadNotes = useCallback(async () => {
    try {
      setLoading(true)
      const list = await getNfeProductNotes()
      setNotes(list)
    } catch (err) {
      console.error('Falha ao carregar notas:', err)
      toast({
        title: 'Erro ao carregar notas',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void loadNotes()
  }, [loadNotes])

  useRealtime('nfe_notes', loadNotes)

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (statusFilter !== 'todos' && n.status !== statusFilter) return false
      if (!busca.trim()) return true
      const q = busca.toLowerCase()
      const num = String(n.number || '').toLowerCase()
      const cliente = (n.dest_data?.name || '').toLowerCase()
      const chave = (n.access_key || '').toLowerCase()
      const saleNum = String(n.expand?.sale_id?.number || '')
      return num.includes(q) || cliente.includes(q) || chave.includes(q) || saleNum.includes(q)
    })
  }, [notes, busca, statusFilter])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteNfeProductNote(deleteTarget.id)
      toast({ title: 'Nota fiscal excluída com sucesso.' })
      setDeleteTarget(null)
      await loadNotes()
    } catch (err) {
      toast({
        title: 'Erro ao excluir nota',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  const downloadXml = (note: NfeProductNote) => {
    const xml = note.xml_authorized || note.xml_draft
    if (!xml) {
      toast({
        title: 'XML indisponível',
        description: 'Esta nota fiscal não possui conteúdo XML gravado.',
        variant: 'destructive',
      })
      return
    }
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `NFe-${note.access_key || note.number || note.id}.xml`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6" /> Notas Fiscais de Produtos (NFe)
          </h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe o status das emissões para a SEFAZ (modelo 55), baixe XMLs e configure o
            emissor.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadNotes()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} /> Atualizar
          </Button>
          <Button asChild size="sm" className="bg-[#024756] hover:bg-[#024756]/90 text-white">
            <Link to="/vendas-produtos/vendas">
              <Send className="h-4 w-4 mr-1.5" /> Ir para Vendas (Emitir)
            </Link>
          </Button>
        </div>
      </div>

      {/* Navegação por Abas */}
      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)} className="w-full">
        <TabsList className="grid w-full sm:w-80 grid-cols-2">
          <TabsTrigger value="list" className="flex items-center gap-1.5">
            <FileText className="h-4 w-4" /> Notas Emitidas
          </TabsTrigger>
          <TabsTrigger value="emitter" className="flex items-center gap-1.5">
            <Building2 className="h-4 w-4" /> Configurar Emissor
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: Listagem das Notas Fiscais */}
        <TabsContent value="list" className="space-y-4 pt-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">Histórico de NFe</CardTitle>
                  <CardDescription>
                    Listagem de notas emitidas, processadas ou rejeitadas pela SEFAZ.
                  </CardDescription>
                </div>

                {/* Filtros */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-64">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar por nº, cliente ou chave..."
                      className="pl-9 h-9 text-sm"
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                    />
                  </div>

                  <select
                    className="h-9 px-3 text-sm rounded-md border border-input bg-background"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="todos">Todos os status</option>
                    <option value="autorizada">Autorizadas</option>
                    <option value="rejeitada">Rejeitadas</option>
                    <option value="processando">Processando</option>
                    <option value="em_digitacao">Em digitação</option>
                    <option value="cancelada">Canceladas</option>
                    <option value="erro">Com erro</option>
                  </select>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="p-12 text-center text-muted-foreground">
                  <RefreshCw className="mx-auto h-6 w-6 animate-spin mb-2" />
                  Carregando notas fiscais de produto...
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground space-y-3">
                  <Package className="mx-auto h-10 w-10 text-muted-foreground/60" />
                  <div className="font-medium">Nenhuma NFe encontrada</div>
                  <p className="text-xs max-w-sm mx-auto">
                    {notes.length === 0
                      ? 'Nenhuma nota foi emitida ainda. Você pode emitir notas diretamente a partir das Vendas de Produtos.'
                      : 'Nenhuma nota corresponde aos filtros pesquisados.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-24">Número</TableHead>
                        <TableHead className="w-16">Série</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead className="w-28 text-right">Valor Total</TableHead>
                        <TableHead className="w-28">Emissão</TableHead>
                        <TableHead className="w-32">Status</TableHead>
                        <TableHead>Chave / Motivo</TableHead>
                        <TableHead className="w-28 text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredNotes.map((note) => {
                        const st = STATUS_MAP[note.status] || STATUS_MAP.em_digitacao
                        const StIcon = st.icon
                        const xmlContent = note.xml_authorized || note.xml_draft

                        return (
                          <TableRow key={note.id}>
                            <TableCell className="font-mono font-medium">
                              #{note.number || '—'}
                            </TableCell>
                            <TableCell className="font-mono">{note.series || '1'}</TableCell>
                            <TableCell>
                              <div className="font-medium text-sm">
                                {note.dest_data?.name ||
                                  note.expand?.sale_id?.expand?.customer_id?.name ||
                                  'Consumidor Não Identificado'}
                              </div>
                              {note.dest_data?.document && (
                                <div className="text-xs text-muted-foreground">
                                  {note.dest_data.document}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {brl(Number(note.total_amount) || 0)}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {fmtDate(note.issued_at || note.created)}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`gap-1 ${st.className}`}>
                                <StIcon className="h-3 w-3" />
                                {st.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-xs truncate text-xs">
                              {note.status === 'autorizada' && note.access_key && (
                                <span
                                  className="font-mono text-muted-foreground cursor-pointer hover:text-foreground"
                                  title={note.access_key}
                                >
                                  {note.access_key.slice(0, 10)}…{note.access_key.slice(-8)}
                                </span>
                              )}
                              {note.status === 'rejeitada' && (
                                <span
                                  className="text-rose-600 font-medium"
                                  title={note.rejection_reason || 'Rejeitada pela SEFAZ'}
                                >
                                  {note.rejection_reason || 'Rejeição SEFAZ'}
                                </span>
                              )}
                              {note.status === 'processando' && (
                                <span className="text-amber-600">Aguardando lote SEFAZ...</span>
                              )}
                              {note.status === 'em_digitacao' && (
                                <span className="text-muted-foreground">Rascunho</span>
                              )}
                              {note.status === 'erro' && (
                                <span
                                  className="text-red-600"
                                  title={note.rejection_reason || 'Falha de comunicação'}
                                >
                                  {note.rejection_reason || 'Erro'}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                {xmlContent && (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                      title="Ver XML"
                                      onClick={() => setViewXmlNote(note)}
                                    >
                                      <Code2 className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                      title="Baixar XML"
                                      onClick={() => downloadXml(note)}
                                    >
                                      <Download className="h-4 w-4" />
                                    </Button>
                                  </>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                                  title="Excluir Registro"
                                  onClick={() => setDeleteTarget(note)}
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
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ABA 2: Configurações do Emissor NFe */}
        <TabsContent value="emitter" className="pt-4">
          <NfeEmissorConfig onSaved={() => void loadNotes()} />
        </TabsContent>
      </Tabs>

      {/* Modal Visualizar XML */}
      <Dialog open={!!viewXmlNote} onOpenChange={(open) => !open && setViewXmlNote(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>XML da NFe #{viewXmlNote?.number || viewXmlNote?.id}</DialogTitle>
            <DialogDescription>
              {viewXmlNote?.access_key
                ? `Chave de acesso: ${viewXmlNote.access_key}`
                : 'Conteúdo XML gerado para o lote da SEFAZ'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-auto bg-muted/40 p-4 rounded-md border font-mono text-xs">
            <pre className="whitespace-pre-wrap break-all">
              {viewXmlNote?.xml_authorized || viewXmlNote?.xml_draft || ''}
            </pre>
          </div>

          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => viewXmlNote && downloadXml(viewXmlNote)}
              className="mr-auto"
            >
              <Download className="mr-1.5 h-4 w-4" /> Baixar Arquivo XML
            </Button>
            <Button onClick={() => setViewXmlNote(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Confirmar Exclusão */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Registro da NFe</DialogTitle>
            <DialogDescription>
              Tem certeza de que deseja remover a NFe #{deleteTarget?.number || deleteTarget?.id} do
              sistema? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Excluindo...' : 'Excluir Nota'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
