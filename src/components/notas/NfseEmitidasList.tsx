import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Link2,
  Loader2,
  MoreHorizontal,
  Printer,
  Search,
  Upload,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'
import {
  cancelNfseNote,
  getNfseEmitter,
  getNfseNotes,
  type NfseEmitter,
  type NfseNote,
} from '@/services/nfse'
import NfseCancelDialog from '@/components/notas/NfseCancelDialog'
import NfseImportXmlDialog from '@/components/notas/NfseImportXmlDialog'
import NfseViewDialog from '@/components/notas/NfseViewDialog'
import NfseTransmissaoDialog from '@/components/notas/NfseTransmissaoDialog'

const brl = (v: number) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('pt-BR') : '—')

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

type CardKey = 'aberto' | 'transmissao' | 'emitidas' | 'falha' | 'canceladas'

const CARD_META: Record<CardKey, { label: string; valueCls: string }> = {
  aberto: { label: 'Em aberto', valueCls: 'text-sky-600' },
  transmissao: { label: 'Em transmissão', valueCls: 'text-amber-600' },
  emitidas: { label: 'Emitidas', valueCls: 'text-emerald-600' },
  falha: { label: 'Com falha', valueCls: 'text-rose-600' },
  canceladas: { label: 'Canceladas', valueCls: 'text-rose-600' },
}

/** Mapeia os status reais de nfse_notes para os cards de situação. */
const cardOf = (status: string): CardKey | null => {
  switch (status) {
    case 'em_digitacao':
      return 'aberto'
    case 'pronta_para_transmissao':
      return 'transmissao'
    case 'transmitida':
    case 'autorizada':
      return 'emitidas'
    case 'cancelada':
      return 'canceladas'
    default:
      return null
  }
}

const SITUACAO: Record<string, { label: string; cls: string }> = {
  em_digitacao: { label: 'Em aberto (digitação)', cls: 'bg-sky-100 text-sky-800' },
  pronta_para_transmissao: { label: 'Pronta para transmissão', cls: 'bg-amber-100 text-amber-800' },
  transmitida: { label: 'Emitida com sucesso', cls: 'bg-emerald-100 text-emerald-800' },
  autorizada: { label: 'Emitida com sucesso', cls: 'bg-emerald-100 text-emerald-800' },
  cancelada: { label: 'Cancelada', cls: 'bg-rose-100 text-rose-800' },
}

/** XML de download: dps_payload.xml (importação) ou o JSON do payload (fallback). */
const noteXml = (n: NfseNote): string | null => {
  const xml = (n.dps_payload as any)?.xml
  if (typeof xml === 'string' && xml.trim()) return xml
  try {
    return JSON.stringify(n.dps_payload ?? {}, null, 2)
  } catch {
    return null
  }
}

const downloadFile = (name: string, content: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

type Props = {
  notes: NfseNote[]
  emitter: NfseEmitter | null
  reload: () => void
  onNewNote: () => void
}

export default function NfseEmitidasList({ notes, emitter, reload, onNewNote }: Props) {
  const { toast } = useToast()
  const now = new Date()

  const [refMonth, setRefMonth] = useState(now.getMonth() + 1)
  const [refYear, setRefYear] = useState(now.getFullYear())
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [importOpen, setImportOpen] = useState(false)
  const [viewing, setViewing] = useState<NfseNote | null>(null)
  const [transmitting, setTransmitting] = useState<NfseNote | null>(null)
  const [cancelling, setCancelling] = useState<NfseNote | null>(null)
  const [cancelBusy, setCancelBusy] = useState(false)

  useRealtime('nfse_notes', () => reload())

  const shiftMonth = (delta: number) => {
    const d = new Date(refYear, refMonth - 1 + delta, 1)
    setRefMonth(d.getMonth() + 1)
    setRefYear(d.getFullYear())
    setSelected(new Set())
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return notes.filter((n) => {
      const d = new Date(n.competence_date || n.created)
      if (d.getMonth() + 1 !== refMonth || d.getFullYear() !== refYear) return false
      if (term) {
        const sale = n.expand?.receivable_id?.sale_id ? String(n.expand.receivable_id.sale_id) : ''
        const text =
          `${n.number ?? ''} ${n.fiscal_number ?? ''} ${n.access_key ?? ''} ` +
          `${n.tomador_data?.nome ?? ''} ${n.service_description ?? ''} ${sale}`.toLowerCase()
        if (!text.includes(term)) return false
      }
      return true
    })
  }, [notes, refMonth, refYear, search])

  const cards = useMemo(() => {
    const base: Record<CardKey | 'total', { count: number; value: number }> = {
      aberto: { count: 0, value: 0 },
      transmissao: { count: 0, value: 0 },
      emitidas: { count: 0, value: 0 },
      falha: { count: 0, value: 0 },
      canceladas: { count: 0, value: 0 },
      total: { count: 0, value: 0 },
    }
    for (const n of filtered) {
      const v = Number(n.gross_value) || 0
      const key = cardOf(n.status)
      if (key) {
        base[key].count++
        base[key].value += v
      }
      base.total.count++
      base.total.value += v
    }
    return base
  }, [filtered])

  const toggleAll = (checked: boolean) =>
    setSelected(checked ? new Set(filtered.map((n) => n.id)) : new Set())
  const toggleOne = (id: string, checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })

  const downloadXml = (n: NfseNote) => {
    const xml = noteXml(n)
    if (!xml) {
      toast({
        title: 'XML indisponível',
        description: 'Esta nota não possui XML/payload armazenado.',
        variant: 'destructive',
      })
      return
    }
    const isXml = !!((n.dps_payload as any)?.xml || '').trim?.()
    downloadFile(`nfse-${n.fiscal_number || n.number}.xml`, xml, 'application/xml')
    if (!isXml) {
      toast({
        title: 'Payload em JSON',
        description: 'Esta nota não tem XML armazenado — baixamos o payload salvo (JSON).',
      })
    }
  }

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows = filtered.map((n) =>
      [
        fmtDate(n.competence_date || n.created),
        n.fiscal_number || n.number,
        n.rps_number || '',
        n.expand?.receivable_id?.sale_id || '',
        n.tomador_data?.nome ?? '',
        n.gross_value,
        SITUACAO[n.status]?.label ?? n.status,
      ]
        .map(esc)
        .join(';'),
    )
    const csv =
      '\uFEFF' + ['Data;Número;RPS;Venda;Cliente;Valor (R$);Situação', ...rows].join('\r\n')
    downloadFile(`notas-fiscais-servico-${refMonth}-${refYear}.csv`, csv, 'text/csv;charset=utf-8')
  }

  const confirmCancel = async (motivo: string) => {
    if (!cancelling) return
    setCancelBusy(true)
    try {
      await cancelNfseNote(cancelling.id, motivo)
      toast({
        title: 'NFS-e cancelada',
        description: 'Nota e título em Contas a Receber agora têm status "Cancelado".',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      setCancelling(null)
      reload()
    } catch (err: any) {
      toast({
        title: 'Não foi possível cancelar',
        description: err?.message || 'Falha ao cancelar a nota.',
        variant: 'destructive',
      })
    } finally {
      setCancelBusy(false)
    }
  }

  const openCancel = (n: NfseNote) => {
    const recStatus = n.receivable_id ? n.expand?.receivable_id?.status : undefined
    if (recStatus === 'Recebido') {
      toast({
        title: 'Cancelamento bloqueado',
        description:
          'O título vinculado já foi RECEBIDO (baixado). Estorne o recebimento em Contas a Receber antes de cancelar a nota.',
        variant: 'destructive',
      })
      return
    }
    setCancelling(n)
  }

  const allChecked = filtered.length > 0 && filtered.every((n) => selected.has(n.id))

  return (
    <div className="space-y-4">
      {/* Botões de topo */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={onNewNote}
          className="bg-[#024756] hover:bg-[#024756]/90 text-white font-semibold"
        >
          Nova NFS-e
        </Button>
        <Button variant="outline" onClick={() => setImportOpen(true)}>
          <Upload className="mr-2 h-4 w-4" /> Importar XML
        </Button>
        <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
          Exportar
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" /> Imprimir
        </Button>
      </div>

      {/* Filtro de período + busca */}
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Período</span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              aria-label="Mês anterior"
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-36 rounded-md border border-[#e6e6e6] px-3 py-1.5 text-center text-sm">
              {MONTHS[refMonth - 1]} de {refYear}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              aria-label="Próximo mês"
              onClick={() => shiftMonth(1)}
            >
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
              aria-label="Pesquisar no período selecionado"
            />
            <Search className="absolute right-2.5 top-2.5 size-4 text-muted-foreground" />
          </div>
        </div>
        {(search.trim() || (refMonth === now.getMonth() + 1 && refYear === now.getFullYear())) && (
          <Button
            variant="ghost"
            size="sm"
            className="text-[#024756]"
            onClick={() => {
              setSearch('')
              setRefMonth(now.getMonth() + 1)
              setRefYear(now.getFullYear())
            }}
          >
            <X className="mr-1 h-3.5 w-3.5" /> Limpar filtros
          </Button>
        )}
      </div>

      {/* Cards de totais por situação (estilo Conta Azul) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 border border-[#e6e6e6] rounded-lg overflow-hidden bg-white">
        {(['aberto', 'transmissao', 'emitidas', 'falha', 'canceladas'] as CardKey[]).map((k, i) => (
          <div
            key={k}
            className={cn(
              'p-4 text-center',
              i < 5 && 'border-b xl:border-b-0 xl:border-r border-[#e6e6e6]',
            )}
          >
            <p className="text-sm text-muted-foreground">
              {CARD_META[k].label} ({cards[k].count})
            </p>
            <p className={cn('text-lg font-bold', CARD_META[k].valueCls)}>{brl(cards[k].value)}</p>
          </div>
        ))}
        <div className="col-span-2 md:col-span-1 p-4 text-center border-t md:border-t-0 border-[#e6e6e6]">
          <p className="text-sm font-medium">Total do período ({cards.total.count})</p>
          <p className="text-lg font-bold text-[#024756]">{brl(cards.total.value)}</p>
        </div>
      </div>

      {/* Tabela */}
      <div className="border border-[#e6e6e6] rounded-lg overflow-x-auto bg-white">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="w-10">
                <Checkbox
                  checked={allChecked}
                  onCheckedChange={(c) => toggleAll(!!c)}
                  aria-label="Selecionar todas as notas"
                />
              </TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Número</TableHead>
              <TableHead>Venda vinculada</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead className="text-right">Valor (R$)</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="p-8 text-center text-muted-foreground">
                  Nenhuma nota fiscal de serviço no período/filtros selecionados.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((n) => {
              const st = SITUACAO[n.status] ?? { label: n.status, cls: 'bg-muted' }
              const receivable = n.receivable_id ? n.expand?.receivable_id : undefined
              const saleId = receivable?.sale_id
              const recStatus = receivable?.status
              const canCancel = recStatus !== 'Recebido' && n.status !== 'cancelada'
              return (
                <TableRow key={n.id}>
                  <TableCell>
                    <Checkbox
                      checked={selected.has(n.id)}
                      onCheckedChange={(c) => toggleOne(n.id, !!c)}
                      aria-label={`Selecionar nota ${n.number}`}
                    />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {fmtDate(n.competence_date || n.created)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">NFS-e {n.number}</div>
                    <div className="text-xs text-muted-foreground">RPS {n.number}</div>
                  </TableCell>
                  <TableCell>
                    {saleId ? (
                      <a
                        href={`/servicos/vendas`}
                        className="text-[#024756] underline underline-offset-2"
                        onClick={(e) => {
                          e.preventDefault()
                          window.location.href = `/servicos/vendas`
                        }}
                      >
                        Venda
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{n.tomador_data?.nome || '—'}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {brl(n.gross_value)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                        st.cls,
                      )}
                    >
                      {st.label}
                    </span>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 border-[#e6e6e6]"
                          aria-label={`Ações da nota ${n.number}`}
                        >
                          Ações <MoreHorizontal className="ml-1 h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuItem onClick={() => setViewing(n)}>
                          <Eye className="mr-2 h-4 w-4" /> Visualizar NFS-e
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!saleId} onClick={() => setViewing(n)}>
                          <Link2 className="mr-2 h-4 w-4" /> Abrir a venda desta nota
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => downloadXml(n)}>
                          <Download className="mr-2 h-4 w-4" /> Fazer download do XML
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className={cn(canCancel && 'text-rose-600 focus:text-rose-600')}
                          disabled={!canCancel}
                          onClick={() => openCancel(n)}
                        >
                          Cancelar nota
                          {!canCancel && recStatus === 'Recebido' && (
                            <span className="sr-only"> — título já recebido</span>
                          )}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <NfseViewDialog
        note={viewing}
        emitter={emitter}
        open={!!viewing}
        onOpenChange={(o) => !o && setViewing(null)}
        onDownloadXml={downloadXml}
      />

      <NfseTransmissaoDialog
        note={transmitting}
        emitter={emitter}
        open={!!transmitting}
        onOpenChange={(o) => !o && setTransmitting(null)}
        onAuthorized={reload}
      />

      <NfseCancelDialog
        note={cancelling}
        receivableStatus={
          cancelling?.receivable_id ? cancelling.expand?.receivable_id?.status : undefined
        }
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        onConfirm={confirmCancel}
        busy={cancelBusy}
      />

      <NfseImportXmlDialog open={importOpen} onOpenChange={setImportOpen} onImported={reload} />
    </div>
  )
}
