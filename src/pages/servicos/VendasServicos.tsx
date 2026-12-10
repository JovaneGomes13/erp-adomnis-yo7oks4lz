import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Store,
  Printer,
  FileText,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowUpDown,
  X,
  MoreHorizontal,
  Eye,
  Copy,
  Trash2,
  Loader2,
  Receipt,
  Send,
  FileSignature,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'
import { cn } from '@/lib/utils'
import {
  getSales,
  getSaleItems,
  getReceivablesBySale,
  deleteSaleCascade,
  type SaleRecord,
} from '@/services/sales'
import { getNfseEmitter, getNfseNote, findNoteByReceivableId, type NfseNote } from '@/services/nfse'
import { downloadNfseDpsXml } from '@/services/nfse-dps-xml'
import NfseForm, { type NfseFromReceivable } from '@/components/notas/NfseForm'
import type { NfseEmitter } from '@/services/nfse'
import NfseTransmissaoDialog from '@/components/notas/NfseTransmissaoDialog'
import { NovaVendaServicoModal } from '@/components/vendas/NovaVendaServicoModal'
import { servicoFiscalOf } from '@/services/catalog'
import { tomadorFromCustomer } from '@/lib/nfse-tomador'

const brl = (v: number) =>
  (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

const fmtDate = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

type NfseInfo = { id?: string; number: number | null; status?: string }

type SaleRow = SaleRecord & {
  customerName: string
  situation: 'Faturado' | 'Pendente' | 'Cancelada'
  nfse: NfseInfo | null
  receivableId?: string
  receivable?: any
}

const MES = 30 * 24 * 60 * 60 * 1000

export default function VendasServicos() {
  const { toast } = useToast()
  const navigate = useNavigate()

  const [sales, setSales] = useState<SaleRecord[]>([])
  const [receivables, setReceivables] = useState<any[]>([])
  const [nfseByReceivable, setNfseByReceivable] = useState<Record<string, NfseInfo>>({})
  const [loading, setLoading] = useState(true)

  // Filtros (estilo do ERP de referência: período mês/ano + busca + tipo)
  const now = new Date()
  const [refMonth, setRefMonth] = useState(now.getMonth() + 1)
  const [refYear, setRefYear] = useState(now.getFullYear())
  const [search, setSearch] = useState('')
  const [tipo, setTipo] = useState<'Todos' | 'Vendas' | 'Orçamentos'>('Vendas')
  const [situacaoFiltro, setSituacaoFiltro] = useState<string>('todas')
  const [showMoreFilters, setShowMoreFilters] = useState(false)

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [deleteTarget, setDeleteTarget] = useState<SaleRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Fluxo NFS-e (reaproveita NfseForm com receivable_id — sem segundo título)
  const [nfseFrom, setNfseFrom] = useState<NfseFromReceivable | null>(null)
  const [nfseOpen, setNfseOpen] = useState(false)
  const [nfseBlockMsg, setNfseBlockMsg] = useState('')
  const [cloning, setCloning] = useState(false)
  const [novaVendaOpen, setNovaVendaOpen] = useState(false)
  const [transmittingNote, setTransmittingNote] = useState<NfseNote | null>(null)
  const [transmitOpen, setTransmitOpen] = useState(false)
  const [nfseEmitter, setNfseEmitterState] = useState<NfseEmitter | null>(null)
  const [nfseEmitterForTransmit, setNfseEmitterForTransmit] = useState<NfseEmitter | null>(null)
  const [downloadingDpsId, setDownloadingDpsId] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([getSales(), getReceivablesBySale()])
      setSales(s)
      setReceivables(r)
      const notes = await pb.collection('nfse_notes').getFullList({
        filter: withCompanyFilter('receivable_id != ""'),
      })
      const map: Record<string, NfseInfo> = {}
      for (const n of notes as any[]) {
        if (n.receivable_id) map[n.receivable_id] = { id: n.id, number: n.number, status: n.status }
      }
      setNfseByReceivable(map)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])
  useRealtime('sales', (e) => {
    if (e?.action) loadData()
  })

  // Linhas da tabela: venda + cliente (do título) + situação + NFS-e vinculada
  // (cruzamento nfse_notes.receivable_id -> accounts_receivable.sale_id).
  const rows: SaleRow[] = useMemo(() => {
    return sales.map((sale) => {
      const rec = receivables.find((r) => r.sale_id === sale.id)
      const note = rec ? nfseByReceivable[rec.id] : undefined
      let situation: SaleRow['situation'] = 'Pendente'
      if (sale.status === 'Cancelada' || rec?.status === 'Cancelado') situation = 'Cancelada'
      else if (note || rec?.status === 'Recebido') situation = 'Faturado'
      return {
        ...sale,
        customerName: rec?.expand?.customer_id?.name || '',
        situation,
        nfse: note ?? null,
        receivableId: rec?.id,
        receivable: rec,
      }
    })
  }, [sales, receivables, nfseByReceivable])

  // Período (mês/ano de referência) + busca + tipo de negociação + situação
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (tipo === 'Vendas' && row.status === 'Orçamento') return false
      if (tipo === 'Orçamentos') return row.status === 'Orçamento'
      const d = new Date(row.created)
      if (d.getMonth() + 1 !== refMonth || d.getFullYear() !== refYear) return false
      if (situacaoFiltro !== 'todas' && row.situation !== situacaoFiltro) return false
      if (term) {
        const text =
          `${row.number ?? ''} ${row.customerName} ${row.receivable?.description ?? ''}`.toLowerCase()
        if (!text.includes(term)) return false
      }
      return true
    })
  }, [rows, refMonth, refYear, search, tipo, situacaoFiltro])

  const kpis = useMemo(() => {
    let cancelados = 0
    let previstos = 0
    let aprovados = 0
    for (const r of filtered) {
      const v = Number(r.total) || 0
      if (r.situation === 'Cancelada') cancelados += v
      else if (r.situation === 'Pendente') previstos += v
      else aprovados += v
    }
    return { cancelados, previstos, aprovados, total: cancelados + previstos + aprovados }
  }, [filtered])

  const activeChips: { label: string; clear: () => void }[] = []
  if (situacaoFiltro !== 'todas')
    activeChips.push({
      label: `Situação: ${situacaoFiltro}`,
      clear: () => setSituacaoFiltro('todas'),
    })
  if (search.trim())
    activeChips.push({ label: `Busca: ${search.trim()}`, clear: () => setSearch('') })
  if (tipo !== 'Vendas')
    activeChips.push({ label: `Tipo: ${tipo}`, clear: () => setTipo('Vendas') })

  const clearFilters = () => {
    setSearch('')
    setSituacaoFiltro('todas')
    setTipo('Vendas')
  }

  const shiftMonth = (delta: number) => {
    const d = new Date(refYear, refMonth - 1 + delta, 1)
    setRefMonth(d.getMonth() + 1)
    setRefYear(d.getFullYear())
    setSelected(new Set())
  }

  const toggleAll = (checked: boolean) => {
    setSelected(checked ? new Set(filtered.map((r) => r.id)) : new Set())
  }
  const toggleOne = (id: string, checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const openTransmission = async (row: SaleRow) => {
    if (!row.nfse?.id) return
    try {
      const emitterCfg = nfseEmitter ?? (await getNfseEmitter())
      if (!emitterCfg) {
        toast({
          title: 'Emissor não configurado',
          description: 'Configure os dados do emissor em Notas > NFS-e > Configurações.',
          variant: 'destructive',
        })
        return
      }
      setNfseEmitterForTransmit(emitterCfg)
      const note = await getNfseNote(row.nfse.id)
      setTransmittingNote(note)
      setTransmitOpen(true)
    } catch (err: any) {
      toast({
        title: 'Erro',
        description: err?.message || 'Falha ao abrir a transmissão.',
        variant: 'destructive',
      })
    }
  }

  const openNfseFlow = async (row: SaleRow) => {
    if (!row.receivableId) {
      toast({
        title: 'Venda sem título de cobrança',
        description: 'Não há título de Contas a Receber vinculado a esta venda.',
        variant: 'destructive',
      })
      return
    }
    try {
      const emitterCfg = await getNfseEmitter()
      if (!emitterCfg) {
        toast({
          title: 'Emissor não configurado',
          description: 'Configure os dados do emissor em Notas > NFS-e > Configurações.',
          variant: 'destructive',
        })
        return
      }
      const existing = await findNoteByReceivableId(row.receivableId)
      if (existing) {
        setNfseBlockMsg(
          `A venda nº ${row.number} já possui a NFS-e nº ${existing.number} emitida. Não é permitido emitir outra nota para o mesmo título.`,
        )
        return
      }
      // Serviço vinculado à venda (sale_items.product_id -> products): códigos fiscais
      // do cadastro. Cliente da venda (título -> customers): tomador pré-preenchido.
      const saleItems = await getSaleItems(row.id)
      const serviceProduct: any = saleItems.find((it) => it.product_id)?.expand?.product_id
      const customer: any = row.receivable?.expand?.customer_id
      setNfseEmitterState(emitterCfg)
      setNfseEmitterForTransmit(emitterCfg)
      setNfseFrom({
        receivableId: row.receivableId,
        description: row.receivable?.description || `Venda nº ${row.number}`,
        amount: row.receivable?.amount ?? row.total,
        competence: row.receivable?.competence_date,
        dueDate: row.receivable?.due_date,
        customerName: row.customerName || undefined,
        customerDoc: customer?.document,
        tomador: tomadorFromCustomer(customer),
        service: serviceProduct
          ? { name: serviceProduct.name || 'Serviço', fiscal: servicoFiscalOf(serviceProduct) }
          : undefined,
        // Tabela de alíquotas de ISS por município do serviço (fiscal_iss_cities):
        // NfseForm escolhe a linha do município do EMISSOR (fallback: alíquota
        // geral do emissor). servicoFiscalOf normaliza o json cru (array, string
        // ou null) em ServicoIssCidade[] — null-safe.
        issCities: serviceProduct ? servicoFiscalOf(serviceProduct).iss_cities : [],
      })
      setNfseOpen(true)
    } catch (err: any) {
      toast({
        title: 'Erro',
        description: err?.message || 'Falha ao abrir a emissão.',
        variant: 'destructive',
      })
    }
  }

  // Re-baixa o XML do DPS (não assinado) direto da lista de vendas — para assinar
  // fora do sistema sem refazer o diálogo de transmissão.
  const handleDownloadDps = async (row: SaleRow) => {
    if (!row.nfse?.id) return
    setDownloadingDpsId(row.nfse.id)
    try {
      const note = await getNfseNote(row.nfse.id)
      const nomeArquivo = await downloadNfseDpsXml(note)
      toast({
        title: 'XML baixado',
        description: `Arquivo ${nomeArquivo} pronto para assinatura.`,
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
    } catch (err: any) {
      toast({
        title: 'Não foi possível baixar o XML',
        description: err?.message || 'Falha ao gerar o XML do DPS. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setDownloadingDpsId('')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteSaleCascade(deleteTarget.id)
      toast({
        title: 'Venda excluída',
        description: 'Itens, títulos vinculados e movimentações foram removidos/estornados.',
        className: 'bg-emerald-50 border-emerald-200',
      })
      setDeleteTarget(null)
      setSelected(new Set())
      loadData()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message || 'Falha ao excluir a venda.',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  // Clonar: abre o PDV pré-preenchido com os itens da venda original.
  const handleClone = async (row: SaleRow) => {
    setCloning(true)
    try {
      const items = await getSaleItems(row.id)
      navigate('/pdv', {
        state: {
          cloneSale: {
            number: row.number,
            items: items.map((it) => ({
              product_id: it.product_id,
              name: it.expand?.product_id?.name || 'Item',
              price: Number(it.unit_price) || 0,
              qty: Number(it.quantity) || 1,
            })),
          },
        },
      })
    } catch (err: any) {
      toast({
        title: 'Erro',
        description: err?.message || 'Falha ao clonar a venda.',
        variant: 'destructive',
      })
    } finally {
      setCloning(false)
    }
  }

  const selectedRows = filtered.filter((r) => selected.has(r.id))
  const allChecked = filtered.length > 0 && selectedRows.length === filtered.length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh] text-muted-foreground">
        <Loader2 className="w-6 h-6 animate-spin mr-2" /> Carregando vendas...
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in-up">
      {/* Barra superior de botões */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          onClick={() => setNovaVendaOpen(true)}
        >
          <Store className="w-4 h-4 mr-2" /> Nova venda de serviço
        </Button>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          onClick={() => navigate('/pdv', { state: { saleType: 'produto' } })}
        >
          <Store className="w-4 h-4 mr-2" /> Nova venda de produto
        </Button>
        <Button variant="outline" className="border-[#e6e6e6]" disabled>
          <ClipboardList className="w-4 h-4 mr-2" /> Novo orçamento
        </Button>
        <Button variant="outline" className="border-[#e6e6e6]" onClick={() => window.print()}>
          <Printer className="w-4 h-4 mr-2" /> Imprimir
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Período</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="size-8" onClick={() => shiftMonth(-1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <Select value={String(refMonth)} onValueChange={(v) => setRefMonth(Number(v))}>
              <SelectTrigger className="w-40 h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m, i) => (
                  <SelectItem key={m} value={String(i + 1)}>
                    {m} de {refYear}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" className="size-8" onClick={() => shiftMonth(1)}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">
            Pesquisar no período selecionado
          </span>
          <div className="relative">
            <Input
              placeholder="Pesquisar"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-56 pr-8"
            />
            <Search className="absolute right-2.5 top-2.5 size-4 text-muted-foreground" />
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Tipo de negociação</span>
          <div className="flex">
            {(['Todos', 'Vendas', 'Orçamentos'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTipo(t)}
                className={cn(
                  'px-4 h-9 text-sm border first:rounded-l-md last:rounded-r-md transition-colors',
                  tipo === t
                    ? 'bg-[#024756] text-white border-[#024756]'
                    : 'bg-white text-foreground border-[#e6e6e6] hover:bg-muted',
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Mais filtros</span>
          <DropdownMenu open={showMoreFilters} onOpenChange={setShowMoreFilters}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-[#e6e6e6]">
                Mais filtros <ArrowUpDown className="w-3 h-3 ml-1 rotate-90" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => setSituacaoFiltro('todas')}>
                Todas as situações
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSituacaoFiltro('Faturado')}>
                Faturado
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSituacaoFiltro('Pendente')}>
                Pendente
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSituacaoFiltro('Cancelada')}>
                Cancelada
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Chips de filtros ativos */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Mais filtros selecionados</span>
          {activeChips.map((chip) => (
            <span
              key={chip.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#024756]/30 bg-[#024756]/5 px-3 py-1 text-xs text-[#024756]"
            >
              {chip.label}
              <button onClick={chip.clear} aria-label="Remover filtro">
                <X className="size-3" />
              </button>
            </span>
          ))}
          <button
            className="text-xs text-[#024756] underline underline-offset-2 ml-1"
            onClick={clearFilters}
          >
            Limpar filtros
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#e6e6e6] rounded-lg overflow-hidden bg-white">
        <div className="p-4 text-center border-b lg:border-b-0 lg:border-r border-[#e6e6e6]">
          <p className="text-sm text-muted-foreground">
            Cancelados ({filtered.filter((r) => r.situation === 'Cancelada').length})
          </p>
          <p className="text-lg font-bold text-rose-600">R$ {brl(kpis.cancelados)}</p>
        </div>
        <div className="p-4 text-center border-b lg:border-b-0 lg:border-r border-[#e6e6e6]">
          <p className="text-sm text-muted-foreground">
            Previstos ({filtered.filter((r) => r.situation === 'Pendente').length})
          </p>
          <p className="text-lg font-bold text-amber-600">R$ {brl(kpis.previstos)}</p>
        </div>
        <div className="p-4 text-center border-b lg:border-b-0 lg:border-r border-[#e6e6e6]">
          <p className="text-sm text-muted-foreground">
            Aprovados ({filtered.filter((r) => r.situation === 'Faturado').length})
          </p>
          <p className="text-lg font-bold text-emerald-600">R$ {brl(kpis.aprovados)}</p>
        </div>
        <div className="p-4 text-center">
          <p className="text-sm text-muted-foreground">Total do período ({filtered.length})</p>
          <p className="text-lg font-bold text-[#024756]">R$ {brl(kpis.total)}</p>
        </div>
      </div>

      {/* Ações em massa */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">{selected.size} selecionado(s)</span>
        <Button
          variant="outline"
          size="sm"
          className="border-[#e6e6e6] text-[#024756]"
          disabled={selected.size === 0}
        >
          <Receipt className="w-3.5 h-3.5 mr-1" /> Gerar notas fiscais de serviço
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="border-[#e6e6e6] text-[#024756]"
          disabled={selected.size === 0}
          onClick={() => window.print()}
        >
          <Printer className="w-3.5 h-3.5 mr-1" /> Imprimir
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="border-rose-200 text-rose-600 hover:bg-rose-50"
          disabled={selected.size === 0}
          onClick={() => {
            const first = selectedRows[0]
            if (first) setDeleteTarget(first)
          }}
        >
          <Trash2 className="w-3.5 h-3.5 mr-1" /> Excluir
        </Button>
      </div>

      {/* Tabela */}
      <div className="border border-[#e6e6e6] rounded-lg overflow-x-auto bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/40 border-b border-[#e6e6e6]">
              <th className="p-3 w-10">
                <Checkbox checked={allChecked} onCheckedChange={toggleAll} />
              </th>
              <th className="p-3 text-left font-medium">Data</th>
              <th className="p-3 text-left font-medium">Número</th>
              <th className="p-3 text-left font-medium">Cliente</th>
              <th className="p-3 text-right font-medium">Valor (R$)</th>
              <th className="p-3 text-left font-medium">Situação</th>
              <th className="p-3 text-left font-medium">Nota Fiscal</th>
              <th className="p-3 w-12" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground">
                  Nenhuma venda no período/filtros selecionados.
                </td>
              </tr>
            )}
            {filtered.map((row) => (
              <tr key={row.id} className="border-b border-[#e6e6e6]/70 last:border-0">
                <td className="p-3">
                  <Checkbox
                    checked={selected.has(row.id)}
                    onCheckedChange={(c) => toggleOne(row.id, !!c)}
                  />
                </td>
                <td className="p-3 whitespace-nowrap">{fmtDate(row.created)}</td>
                <td className="p-3">{row.number ?? '—'}</td>
                <td className="p-3">
                  {row.customerName || <span className="text-muted-foreground">—</span>}
                </td>
                <td className="p-3 text-right whitespace-nowrap">{brl(Number(row.total) || 0)}</td>
                <td className="p-3">
                  <SituationBadge situation={row.situation} />
                </td>
                <td className="p-3">
                  {row.nfse ? (
                    <button
                      className={cn(
                        'text-[#024756] underline underline-offset-2 text-left',
                        isNfseAutorizadaStatus(row.nfse.status) && 'text-emerald-700',
                      )}
                      onClick={() => openTransmission(row)}
                    >
                      Visualizar nota fiscal (nº {row.nfse.number})
                      {isNfseAutorizadaStatus(row.nfse.status) && (
                        <span className="ml-1 inline-flex items-center rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">
                          Autorizada
                        </span>
                      )}
                    </button>
                  ) : (
                    <button
                      className="text-[#024756] underline underline-offset-2 disabled:opacity-50"
                      disabled={!row.receivableId}
                      onClick={() => openNfseFlow(row)}
                    >
                      Emitir NFS-e
                    </button>
                  )}
                </td>
                <td className="p-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 border-[#e6e6e6]">
                        Ações <MoreHorizontal className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      {row.nfse && (
                        <DropdownMenuItem onClick={() => openTransmission(row)}>
                          <Eye className="w-4 h-4 mr-2" /> Visualizar nota fiscal
                        </DropdownMenuItem>
                      )}
                      {row.nfse && isNfseAutorizadaStatus(row.nfse.status) && (
                        <DropdownMenuItem onClick={() => openTransmission(row)}>
                          <Receipt className="w-4 h-4 mr-2" /> Visualizar recibo
                        </DropdownMenuItem>
                      )}
                      {row.nfse && !isNfseAutorizadaStatus(row.nfse.status) && (
                        <DropdownMenuItem onClick={() => openTransmission(row)}>
                          <Send className="w-4 h-4 mr-2" /> Transmitir
                        </DropdownMenuItem>
                      )}
                      {row.nfse && !isNfseAutorizadaStatus(row.nfse.status) && (
                        <DropdownMenuItem
                          onClick={() => void handleDownloadDps(row)}
                          disabled={downloadingDpsId === row.nfse.id}
                        >
                          {downloadingDpsId === row.nfse.id ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <FileSignature className="w-4 h-4 mr-2" />
                          )}
                          Baixar XML do DPS (assinatura)
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => window.print()}>
                        <Printer className="w-4 h-4 mr-2" /> Imprimir
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleClone(row)} disabled={cloning}>
                        <Copy className="w-4 h-4 mr-2" /> Clonar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-rose-600 focus:text-rose-600"
                        onClick={() => setDeleteTarget(row)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" /> Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Confirmação de exclusão */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir venda {deleteTarget?.number ?? ''}?</DialogTitle>
            <DialogDescription>
              Esta ação afeta o cenário financeiro completo e não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <div className="text-sm text-muted-foreground space-y-2">
            <p>Serão excluídos: a venda, seus itens e os títulos de Contas a Receber vinculados.</p>
            <p>
              {deleteTarget?.receivable?.status === 'Recebido'
                ? 'Como o título já está Recebido, a movimentação bancária será removida e o saldo da conta será estornado automaticamente pelos hooks do servidor.'
                : 'Se houver título Pendente vinculado, ele também será excluído (sem impacto em saldo).'}
            </p>
            {deleteTarget?.nfse &&
              (isNfseAutorizadaStatus(deleteTarget.nfse.status) ? (
                <p className="text-rose-700 font-medium">
                  Atenção: a NFS-e nº {deleteTarget.nfse.number} vinculada a esta venda está
                  Autorizada no fisco. Antes de excluir, CANCELE a nota no portal do Emissor
                  Nacional (nfse.gov.br) — a exclusão no ERP não substitui o cancelamento fiscal.
                </p>
              ) : (
                <p className="text-amber-700">
                  A NFS-e nº {deleteTarget.nfse.number} vinculada a esta venda também será excluída.
                </p>
              ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-rose-600 hover:bg-rose-700 text-white"
              disabled={deleting}
              onClick={confirmDelete}
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Excluir venda
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Emissão de NFS-e (reaproveita o fluxo existente) */}
      <Dialog open={nfseOpen} onOpenChange={setNfseOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Emitir NFS-e para a venda</DialogTitle>
          </DialogHeader>
          {nfseEmitter && nfseFrom && (
            <NfseForm
              emitter={nfseEmitter}
              fromReceivable={nfseFrom}
              onEmitted={() => {
                setNfseOpen(false)
                loadData()
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!nfseBlockMsg} onOpenChange={(o) => !o && setNfseBlockMsg('')}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>NFS-e já emitida</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{nfseBlockMsg}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNfseBlockMsg('')}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transmissão ao Emissor Nacional */}
      <NfseTransmissaoDialog
        note={transmittingNote}
        emitter={nfseEmitterForTransmit}
        open={transmitOpen}
        onOpenChange={setTransmitOpen}
        onAuthorized={loadData}
      />

      {/* Nova venda de serviço — formulário em modal (Conta Azul), não o PDV */}
      <NovaVendaServicoModal
        open={novaVendaOpen}
        onOpenChange={setNovaVendaOpen}
        tipo="servico"
        onSaved={loadData}
      />
    </div>
  )
}

function isNfseAutorizadaStatus(status?: string) {
  return status === 'autorizada' || status === 'transmitida'
}

function SituationBadge({ situation }: { situation: SaleRow['situation'] }) {
  if (situation === 'Faturado')
    return (
      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-transparent">
        Faturado
      </Badge>
    )
  if (situation === 'Cancelada')
    return (
      <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100 border-transparent">
        Cancelada
      </Badge>
    )
  return (
    <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-transparent">
      Pendente
    </Badge>
  )
}
