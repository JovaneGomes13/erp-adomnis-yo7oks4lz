import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Store,
  Printer,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  MoreHorizontal,
  Eye,
  Send,
  Ban,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { brl, fmtDate } from '@/lib/format'
import {
  getNfseNotes,
  isNfseAutorizada,
  cancelNfseNote,
  type NfseNote,
  type NfseNoteStatus,
} from '@/services/nfse'
import { getSales, type SaleRecord } from '@/services/sales'
import { getCustomers } from '@/services/customers'
import type { CustomerRecord } from '@/services/customers'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'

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

type SituacaoFiltro =
  | 'todas'
  | 'em_aberto'
  | 'em_transmissao'
  | 'emitidas'
  | 'com_falha'
  | 'canceladas'

type NotaRow = {
  id: string
  fiscalNumber?: string
  rpsNumber?: number | null
  status: NfseNoteStatus
  data: string
  valor: number
  cliente: string
  vendaId?: string
  vendaNumero?: string | number
}

/** Rótulo/badge por status real da coleção nfse_notes. */
function situacaoOf(status: NfseNoteStatus): {
  label: string
  kpi: SituacaoFiltro
  badgeCls: string
} {
  switch (status) {
    case 'autorizada':
    case 'transmitida':
      return {
        label: 'Emitida com sucesso',
        kpi: 'emitidas',
        badgeCls: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-transparent',
      }
    case 'pronta_para_transmissao':
      return {
        label: 'Em transmissão',
        kpi: 'em_transmissao',
        badgeCls: 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-transparent',
      }
    case 'com_falha':
      return {
        label: 'Com falha',
        kpi: 'com_falha',
        badgeCls: 'bg-rose-100 text-rose-700 hover:bg-rose-100 border-transparent',
      }
    case 'cancelada':
      return {
        label: 'Cancelada',
        kpi: 'canceladas',
        badgeCls: 'bg-rose-100 text-rose-700 hover:bg-rose-100 border-transparent',
      }
    case 'em_digitacao':
    default:
      return {
        label: 'Em aberto',
        kpi: 'em_aberto',
        badgeCls: 'bg-slate-100 text-slate-700 hover:bg-slate-100 border-transparent',
      }
  }
}

export default function NotasFiscaisServicos() {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [notes, setNotes] = useState<NfseNote[]>([])
  const [sales, setSales] = useState<SaleRecord[]>([])
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [loading, setLoading] = useState(true)

  const now = new Date()
  const [refMonth, setRefMonth] = useState(now.getMonth() + 1)
  const [refYear, setRefYear] = useState(now.getFullYear())
  const [search, setSearch] = useState('')
  const [situacaoFiltro, setSituacaoFiltro] = useState<SituacaoFiltro>('todas')
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const [cancelTarget, setCancelTarget] = useState<NotaRow | null>(null)
  const [cancelMotivo, setCancelMotivo] = useState('')
  const [cancelling, setCancelling] = useState(false)

  const loadData = useMemo(
    () => async () => {
      setLoading(true)
      try {
        const [ns, ss, cs] = await Promise.all([getNfseNotes(), getSales(), getCustomers()])
        setNotes(ns)
        setSales(ss)
        setCustomers(cs)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    loadData()
  }, [loadData])
  useRealtime('nfse_notes', loadData)

  const saleById = useMemo(() => {
    const m = new Map<string, SaleRecord>()
    for (const s of sales) m.set(s.id, s)
    return m
  }, [sales])

  // Índice por documento (CPF/CNPJ): o tomador_data.documento da nota guarda o
  // documento do cliente, não o id do registro.
  const customerByDoc = useMemo(() => {
    const m = new Map<string, CustomerRecord>()
    for (const c of customers) {
      const doc = (c.document || '').replace(/\D/g, '')
      if (doc) m.set(doc, c)
    }
    return m
  }, [customers])

  const rows: NotaRow[] = useMemo(() => {
    return notes.map((n) => {
      const rec = n.expand?.receivable_id
      const sale = rec?.sale_id ? saleById.get(rec.sale_id) : undefined
      return {
        id: n.id,
        fiscalNumber: n.fiscal_number || '',
        rpsNumber: n.number,
        status: n.status,
        data: n.authorized_at || n.competence_date || n.created,
        valor: Number(n.gross_value) || 0,
        cliente:
          n.tomador_data?.razao_social ||
          n.tomador_data?.nome ||
          (n.tomador_data?.documento
            ? (customerByDoc.get(String(n.tomador_data.documento).replace(/\D/g, ''))?.name ?? '')
            : ''),
        vendaId: sale?.id,
        vendaNumero: sale?.number ?? undefined,
      }
    })
  }, [notes, saleById, customerByDoc])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rows.filter((r) => {
      const d = new Date(r.data)
      if (d.getMonth() + 1 !== refMonth || d.getFullYear() !== refYear) return false
      const sit = situacaoOf(r.status).kpi
      if (situacaoFiltro !== 'todas' && sit !== situacaoFiltro) return false
      if (term) {
        const text =
          `${r.fiscalNumber ?? ''} ${r.rpsNumber ?? ''} ${r.cliente} ${r.vendaNumero ?? ''}`.toLowerCase()
        if (!text.includes(term)) return false
      }
      return true
    })
  }, [rows, refMonth, refYear, search, situacaoFiltro])

  const kpis = useMemo(() => {
    let emAberto = 0
    let emTransmissao = 0
    let emitidas = 0
    let comFalha = 0
    let canceladas = 0
    for (const r of rows) {
      const v = r.valor
      const sit = situacaoOf(r.status).kpi
      if (sit === 'em_aberto') emAberto += v
      else if (sit === 'em_transmissao') emTransmissao += v
      else if (sit === 'emitidas') emitidas += v
      else if (sit === 'com_falha') comFalha += v
      else if (sit === 'canceladas') canceladas += v
    }
    return {
      emAberto,
      emTransmissao,
      emitidas,
      comFalha,
      canceladas,
      total: emAberto + emTransmissao + emitidas + comFalha + canceladas,
    }
  }, [rows])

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

  const confirmCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await cancelNfseNote(cancelTarget.id, cancelMotivo)
      toast({
        title: 'Nota cancelada',
        description: 'A NFS-e foi marcada como cancelada e o título vinculado atualizado.',
        className: 'bg-emerald-50 border-emerald-200',
      })
      setCancelTarget(null)
      setCancelMotivo('')
      loadData()
    } catch (err: any) {
      toast({
        title: 'Erro ao cancelar',
        description: err?.message || 'Falha ao cancelar a nota.',
        variant: 'destructive',
      })
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh] text-muted-foreground">
        Carregando notas fiscais de serviço...
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fade-in-up">
      {/* Barra de botões (modelo Conta Azul) */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          className="bg-[#C4510A] hover:bg-[#a84408] text-white font-semibold"
          onClick={() => navigate('/servicos/vendas')}
        >
          <Store className="w-4 h-4 mr-2" /> Nova venda
        </Button>
        <Button variant="outline" className="border-[#e6e6e6]" onClick={() => window.print()}>
          <Printer className="w-4 h-4 mr-2" /> Imprimir
        </Button>
        <Button variant="outline" className="border-[#e6e6e6]">
          <Download className="w-4 h-4 mr-2" /> Exportar
        </Button>
      </div>

      {/* Filtros: período + busca + mais filtros */}
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Período</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="size-8" onClick={() => shiftMonth(-1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <Select value={String(refMonth)} onValueChange={(v) => setRefMonth(Number(v))}>
              <SelectTrigger className="w-44 h-9">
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
              className="w-64 pr-8"
            />
            <Search className="absolute right-2.5 top-2.5 size-4 text-muted-foreground" />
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
              <DropdownMenuItem onClick={() => setSituacaoFiltro('em_aberto')}>
                Em aberto
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSituacaoFiltro('em_transmissao')}>
                Em transmissão
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSituacaoFiltro('emitidas')}>
                Emitidas
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSituacaoFiltro('com_falha')}>
                Com falha
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSituacaoFiltro('canceladas')}>
                Canceladas
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* KPIs por situação (valores do período) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 border border-[#e6e6e6] rounded-lg overflow-hidden bg-white">
        <KpiBox
          label="Em aberto"
          count={rows.filter((r) => situacaoOf(r.status).kpi === 'em_aberto').length}
          value={kpis.emAberto}
          valueCls="text-slate-700"
        />
        <KpiBox
          label="Em transmissão"
          count={rows.filter((r) => situacaoOf(r.status).kpi === 'em_transmissao').length}
          value={kpis.emTransmissao}
          valueCls="text-amber-600"
        />
        <KpiBox
          label="Emitidas"
          count={rows.filter((r) => situacaoOf(r.status).kpi === 'emitidas').length}
          value={kpis.emitidas}
          valueCls="text-emerald-600"
        />
        <KpiBox
          label="Com falha"
          count={rows.filter((r) => situacaoOf(r.status).kpi === 'com_falha').length}
          value={kpis.comFalha}
          valueCls="text-rose-600"
        />
        <KpiBox
          label="Canceladas"
          count={rows.filter((r) => situacaoOf(r.status).kpi === 'canceladas').length}
          value={kpis.canceladas}
          valueCls="text-rose-500"
        />
        <KpiBox
          label="Total do período"
          count={rows.length}
          value={kpis.total}
          valueCls="text-[#024756]"
          highlight
        />
      </div>

      {/* Tabela */}
      <div className="border border-[#e6e6e6] rounded-lg overflow-x-auto bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/40 border-b border-[#e6e6e6]">
              <th className="p-3 w-10">
                <Checkbox
                  checked={filtered.length > 0 && selected.size === filtered.length}
                  onCheckedChange={toggleAll}
                />
              </th>
              <th className="p-3 text-left font-medium">Data</th>
              <th className="p-3 text-left font-medium">Número</th>
              <th className="p-3 text-left font-medium">Venda</th>
              <th className="p-3 text-left font-medium">Cliente</th>
              <th className="p-3 text-right font-medium">Valor (R$)</th>
              <th className="p-3 text-left font-medium">Situação</th>
              <th className="p-3 w-12" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground">
                  Nenhuma nota fiscal de serviço no período/filtros selecionados.
                </td>
              </tr>
            )}
            {filtered.map((r) => {
              const sit = situacaoOf(r.status)
              return (
                <tr key={r.id} className="border-b border-[#e6e6e6]/70 last:border-0">
                  <td className="p-3">
                    <Checkbox
                      checked={selected.has(r.id)}
                      onCheckedChange={(c) => toggleOne(r.id, !!c)}
                    />
                  </td>
                  <td className="p-3 whitespace-nowrap">{fmtDate(r.data)}</td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="font-medium">
                      {r.fiscalNumber ? `NFS-e: ${r.fiscalNumber}` : '—'}
                    </span>
                    <br />
                    <span className="text-xs text-muted-foreground">RPS: {r.rpsNumber ?? '—'}</span>
                  </td>
                  <td className="p-3">
                    {r.vendaId ? (
                      <button
                        className="text-[#024756] underline underline-offset-2"
                        onClick={() => navigate('/servicos/vendas')}
                      >
                        {r.vendaNumero ?? 'Ver venda'}
                      </button>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-3">
                    {r.cliente || <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">{brl(r.valor)}</td>
                  <td className="p-3">
                    <Badge className={sit.badgeCls}>{sit.label}</Badge>
                  </td>
                  <td className="p-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-8 border-[#e6e6e6]">
                          Ações <MoreHorizontal className="w-3.5 h-3.5 ml-1" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem onClick={() => window.print()}>
                          <Eye className="w-4 h-4 mr-2" /> Imprimir
                        </DropdownMenuItem>
                        {!isNfseAutorizada({ status: r.status }) && r.status !== 'cancelada' && (
                          <DropdownMenuItem onClick={() => navigate('/notas/nfse')}>
                            <Send className="w-4 h-4 mr-2" /> Transmitir
                          </DropdownMenuItem>
                        )}
                        {isNfseAutorizada({ status: r.status }) && (
                          <DropdownMenuItem
                            className="text-rose-600 focus:text-rose-600"
                            onClick={() => setCancelTarget(r)}
                          >
                            <Ban className="w-4 h-4 mr-2" /> Cancelar NFS-e
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Confirmação de cancelamento (mesma regra da listagem existente) */}
      <Dialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Cancelar NFS-e{' '}
              {cancelTarget?.fiscalNumber ||
                (cancelTarget?.rpsNumber ? `RPS ${cancelTarget.rpsNumber}` : '')}
              ?
            </DialogTitle>
            <DialogDescription>
              O ERP não apaga registros: a nota vai para "Cancelada" e o título em Contas a Receber
              é atualizado — saldos e conciliação não são tocados.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Motivo do cancelamento (opcional)"
            value={cancelMotivo}
            onChange={(e) => setCancelMotivo(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Voltar
            </Button>
            <Button
              className="bg-rose-600 hover:bg-rose-700 text-white"
              disabled={cancelling}
              onClick={confirmCancel}
            >
              Confirmar cancelamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function KpiBox({
  label,
  count,
  value,
  valueCls,
  highlight,
}: {
  label: string
  count: number
  value: number
  valueCls: string
  highlight?: boolean
}) {
  return (
    <div
      className={cn(
        'p-4 text-center border-[#e6e6e6]',
        highlight
          ? 'border-t-2 border-t-[#C4510A]'
          : 'border-b md:border-b-0 md:border-r last:border-r-0',
      )}
    >
      <p className="text-sm text-muted-foreground">
        {label} ({count})
      </p>
      <p className={cn('text-lg font-bold', valueCls)}>{brl(value)}</p>
    </div>
  )
}
