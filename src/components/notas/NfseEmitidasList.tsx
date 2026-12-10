import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  ExternalLink,
  Inbox,
  MoreVertical,
  Send,
  Search,
  XCircle,
  FileSignature,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { useRealtime } from '@/hooks/use-realtime'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  cancelNfseNote,
  getNfseEmitter,
  getNfseNotes,
  isNfseAutorizada,
  type NfseEmitter,
  type NfseNote,
} from '@/services/nfse'
import { brl, fmtDate } from '@/lib/format'
import { downloadNfseDpsXml } from '@/services/nfse-dps-xml'
import NfseViewDialog from './NfseViewDialog'
import NfseCancelDialog from './NfseCancelDialog'
import NfseTransmissaoDialog from './NfseTransmissaoDialog'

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

type SituationKey = 'open' | 'sending' | 'authorized' | 'failed' | 'canceled' | 'total'

type Situation = { key: SituationKey; label: string; className: string }

// Data de referência da nota = data de EMISSÃO no fisco (authorized_at — a
// mesma gravada no import de XML e na transmissão). Fallback: competência,
// depois created (só para notas sem emissão/competência). Usar `created`
// diretamente agrupa notas de jan/2026 no mês do import.
const noteDate = (n: NfseNote): string => n.authorized_at || n.competence_date || n.created

// Situação da nota = status real + situação do título vinculado, quando existe.
// Notas importadas de XML nascem 'autorizada' com o título 'Pendente'.
const situationOf = (note: NfseNote): Situation => {
  const recStatus = note.expand?.receivable_id?.status
  if (note.status === 'cancelada')
    return {
      key: 'canceled',
      label: 'Cancelada',
      className: 'bg-muted text-muted-foreground',
    }
  if (recStatus === 'Recebido')
    return { key: 'authorized', label: 'Recebida', className: 'bg-teal-100 text-teal-800' }
  if (isNfseAutorizada(note))
    return { key: 'authorized', label: 'Emitida', className: 'bg-emerald-100 text-emerald-800' }
  if (note.status === 'transmitida')
    return { key: 'sending', label: 'Em transmissão', className: 'bg-sky-100 text-sky-800' }
  return { key: 'open', label: 'Em aberto', className: 'bg-amber-100 text-amber-800' }
}

// Download do XML: conteúdo gerado do DPS armazenado + dados da autorização.
const downloadXml = (note: NfseNote) => {
  const dps = (note.dps_payload || {}) as Record<string, any>
  const t = (note.tomador_data || {}) as Record<string, any>
  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<NFSE>',
    `  <Numero>${esc(note.fiscal_number || note.number)}</Numero>`,
    `  <CodigoVerificacao>${esc(dps.verification_code || '')}</CodigoVerificacao>`,
    `  <DataEmissao>${esc(note.authorized_at || note.created)}</DataEmissao>`,
    `  <Situacao>${esc(note.status)}</Situacao>`,
    `  <ChaveAcesso>${esc(note.access_key)}</ChaveAcesso>`,
    '  <Prestador>',
    `    <CpfCnpj>${esc(dps?.prestador?.cpfCnpj || dps?.emit?.cnpj)}</CpfCnpj>`,
    `    <InscricaoMunicipal>${esc(dps?.prestador?.inscricaoMunicipal || dps?.emit?.im)}</InscricaoMunicipal>`,
    '  </Prestador>',
    '  <Tomador>',
    `    <NomeRazaoSocial>${esc(t.nome)}</NomeRazaoSocial>`,
    `    <CpfCnpj>${esc(t.doc)}</CpfCnpj>`,
    `    <Email>${esc(t.email)}</Email>`,
    '  </Tomador>',
    '  <Servico>',
    `    <CodigoLc116>${esc(note.service_code)}</CodigoLc116>`,
    `    <Discriminacao>${esc(note.service_description)}</Discriminacao>`,
    `    <ValorServicos>${esc(note.gross_value)}</ValorServicos>`,
    `    <ValorLiquido>${esc(note.net_value)}</ValorLiquido>`,
    `    <ValorISS>${esc(note.iss_value)}</ValorISS>`,
    '  </Servico>',
    `  <Competencia>${esc(note.competence_date)}</Competencia>`,
    `  <MotivoCancelamento>${esc(dps.cancellation_reason || '')}</MotivoCancelamento>`,
    '</NFSE>',
  ].join('\n')
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `NFSE-${note.fiscal_number || note.number || note.id}.xml`
  a.click()
  URL.revokeObjectURL(url)
}

// Cards de totais por situação (estilo Conta Azul) — um por coluna.
const TOTAL_CARDS: { key: SituationKey; label: string; valueClass: string }[] = [
  { key: 'open', label: 'Em aberto', valueClass: 'text-amber-600' },
  { key: 'sending', label: 'Em transmissão', valueClass: 'text-sky-600' },
  { key: 'authorized', label: 'Emitidas', valueClass: 'text-emerald-600' },
  { key: 'failed', label: 'Com falha', valueClass: 'text-rose-600' },
  { key: 'canceled', label: 'Canceladas', valueClass: 'text-muted-foreground' },
  { key: 'total', label: 'Total do período', valueClass: 'text-[#024756]' },
]

export default function NfseEmitidasList() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [notes, setNotes] = useState<NfseNote[] | null>(null)
  const [emitter, setEmitter] = useState<NfseEmitter | null>(null)
  const [refMonth, setRefMonth] = useState(() => new Date().getMonth() + 1)
  const [refYear, setRefYear] = useState(() => new Date().getFullYear())
  const [search, setSearch] = useState('')
  const [viewTarget, setViewTarget] = useState<NfseNote | null>(null)
  const [cancelTarget, setCancelTarget] = useState<NfseNote | null>(null)
  const [transmitTarget, setTransmitTarget] = useState<NfseNote | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [downloadingDpsId, setDownloadingDpsId] = useState('')

  const load = useCallback(async () => {
    try {
      const [rows, em] = await Promise.all([getNfseNotes(), getNfseEmitter().catch(() => null)])
      // Só notas emitidas/importadas (não as em digitação do formulário).
      setNotes(rows.filter((n) => n.status !== 'em_digitacao'))
      setEmitter(em)
    } catch {
      setNotes([])
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useRealtime('nfse_notes', load)

  const shiftMonth = (delta: number) => {
    const d = new Date(refYear, refMonth - 1 + delta, 1)
    setRefMonth(d.getMonth() + 1)
    setRefYear(d.getFullYear())
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (notes || []).filter((n) => {
      const d = new Date(noteDate(n))
      if (!d || isNaN(d.getTime())) return false
      if (d.getMonth() + 1 !== refMonth || d.getFullYear() !== refYear) return false
      if (!q) return true
      const t = (n.tomador_data || {}) as Record<string, any>
      const rec = n.expand?.receivable_id
      const number = String(n.fiscal_number || n.number || '')
      return [number, t.nome, t.doc, rec?.description, n.service_description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [notes, refMonth, refYear, search])

  const totals = useMemo(() => {
    const acc: Record<SituationKey, { count: number; value: number }> = {
      open: { count: 0, value: 0 },
      sending: { count: 0, value: 0 },
      authorized: { count: 0, value: 0 },
      failed: { count: 0, value: 0 },
      canceled: { count: 0, value: 0 },
      total: { count: 0, value: 0 },
    }
    for (const n of filtered) {
      const value = Number(n.net_value || n.gross_value) || 0
      const sit = situationOf(n)
      acc.total.count++
      acc.total.value += value
      acc[sit.key].count++
      acc[sit.key].value += value
    }
    return acc
  }, [filtered])

  const handleCancel = async (note: NfseNote, motivo: string) => {
    setCancelling(true)
    try {
      await cancelNfseNote(note.id, motivo)
      setCancelTarget(null)
      toast({
        title: 'NFS-e cancelada',
        description: `Nota nº ${note.number} e título vinculado marcados como Cancelado.`,
      })
      await load()
    } catch (err: any) {
      // Bloqueio por título Recebido e falhas de rede: mensagem clara, sem estorno.
      setCancelTarget(null)
      toast({
        title: 'Não foi possível cancelar',
        description: getErrorMessage(err) || err?.message || 'Falha ao cancelar a nota.',
        variant: 'destructive',
      })
    } finally {
      setCancelling(false)
    }
  }

  // "Abrir a venda": navega para Vendas de serviços (sem reload de página).
  const handleOpenSale = (note: NfseNote) => {
    const saleId = note.expand?.receivable_id?.sale_id
    navigate('/servicos/vendas', saleId ? { state: { highlightSaleId: saleId } } : undefined)
  }

  // Re-baixa o XML do DPS (não assinado) direto da lista — para assinar fora do
  // sistema sem refazer o diálogo de transmissão.
  const handleDownloadDps = async (note: NfseNote) => {
    setDownloadingDpsId(note.id)
    try {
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

  const exportCsv = () => {
    const rows = [
      ['Data', 'Número', 'Venda', 'Cliente', 'Valor', 'Situação', 'Chave de acesso'],
      ...filtered.map((n) => {
        const t = (n.tomador_data || {}) as Record<string, any>
        const rec = n.expand?.receivable_id
        return [
          fmtDate(noteDate(n)),
          String(n.fiscal_number || n.number || ''),
          rec?.sale_id ? String(rec.sale_id) : '',
          t.nome || '',
          (Number(n.net_value || n.gross_value) || 0).toFixed(2).replace('.', ','),
          situationOf(n).label,
          n.access_key || '',
        ]
      }),
    ]
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
      .join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nfse-emitidas-${refYear}-${String(refMonth).padStart(2, '0')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Período + busca */}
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
            <span className="w-36 text-center text-sm font-medium" aria-live="polite">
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
        <div className="space-y-1 min-w-[220px]">
          <label htmlFor="nfse-search" className="text-xs font-medium text-muted-foreground">
            Pesquisar no período selecionado
          </label>
          <div className="relative">
            <Input
              id="nfse-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Número, cliente, valor, chave..."
              className="pl-9"
            />
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={!filtered.length}>
          <Download className="mr-2 size-4" /> Exportar CSV
        </Button>
      </div>

      {/* Cards de totais — grid de 6 colunas, alinhado como no Conta Azul */}
      <div className="rounded-lg border border-[#e6e6e6] overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-x divide-y lg:divide-y-0 divide-[#e6e6e6]">
          {TOTAL_CARDS.map((c) => (
            <div
              key={c.key}
              className="flex flex-col items-center justify-center gap-0.5 px-3 py-3 min-h-[64px] text-center"
            >
              <span className="text-xs text-muted-foreground">
                {c.label} ({totals[c.key].count})
              </span>
              <span className={cn('text-sm font-semibold', c.valueClass)}>
                {brl(totals[c.key].value)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabela */}
      <div className="rounded-lg border border-[#e6e6e6] overflow-hidden">
        {notes === null ? (
          <div className="p-4 space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            <Inbox className="mx-auto size-8 mb-2 opacity-40" aria-hidden />
            {notes.length === 0
              ? 'Nenhuma nota emitida ou importada ainda. Use "Emitir" ou "Importar XML".'
              : 'Nenhuma nota no período/filtro selecionado.'}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Número</TableHead>
                <TableHead>Venda</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Valor (R$)</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((n) => {
                const t = (n.tomador_data || {}) as Record<string, any>
                const rec = n.expand?.receivable_id
                const sit = situationOf(n)
                const num = n.fiscal_number || (n.number ? String(n.number) : '')
                return (
                  <TableRow key={n.id}>
                    <TableCell className="whitespace-nowrap">{fmtDate(noteDate(n))}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <p className="font-medium">NFS-e {num || '—'}</p>
                      {n.access_key && (
                        <p className="text-[10px] font-mono text-muted-foreground break-all max-w-[140px]">
                          {n.access_key}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {rec?.sale_id ? (
                        <button
                          type="button"
                          className="text-xs text-[#024756] hover:underline focus-visible:underline"
                          onClick={() => handleOpenSale(n)}
                        >
                          Ver venda
                        </button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[240px] truncate" title={t.nome}>
                      {t.nome || '—'}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {(Number(n.net_value || n.gross_value) || 0).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn('border-transparent', sit.className)}
                      >
                        {sit.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Ações da nota ${num || 'sem número'}`}
                          >
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                          <DropdownMenuItem onSelect={() => setViewTarget(n)}>
                            <Eye className="mr-2 size-4" /> Visualizar NFS-e
                          </DropdownMenuItem>
                          {rec?.sale_id && (
                            <DropdownMenuItem onSelect={() => handleOpenSale(n)}>
                              <ExternalLink className="mr-2 size-4" /> Abrir a venda
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onSelect={() => downloadXml(n)}>
                            <Download className="mr-2 size-4" /> Download do XML
                          </DropdownMenuItem>
                          {!isNfseAutorizada(n) && (
                            <DropdownMenuItem
                              onSelect={() => void handleDownloadDps(n)}
                              disabled={downloadingDpsId === n.id}
                            >
                              {downloadingDpsId === n.id ? (
                                <Loader2 className="mr-2 size-4 animate-spin" />
                              ) : (
                                <FileSignature className="mr-2 size-4" />
                              )}
                              Baixar XML do DPS (assinatura)
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          {n.status === 'pronta_para_transmissao' && (
                            <DropdownMenuItem onSelect={() => setTransmitTarget(n)}>
                              <Send className="mr-2 size-4" /> Transmitir NFS-e
                            </DropdownMenuItem>
                          )}
                          {isNfseAutorizada(n) && (
                            <DropdownMenuItem
                              className="text-rose-600 focus:text-rose-700"
                              onSelect={() => setCancelTarget(n)}
                            >
                              <XCircle className="mr-2 size-4" /> Cancelar nota
                            </DropdownMenuItem>
                          )}
                          {!isNfseAutorizada(n) && n.status !== 'pronta_para_transmissao' && (
                            <DropdownMenuItem disabled>
                              <AlertCircle className="mr-2 size-4" /> Sem ações disponíveis
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Diálogos */}
      <NfseViewDialog
        note={viewTarget}
        emitter={emitter}
        open={!!viewTarget}
        onOpenChange={(o) => !o && setViewTarget(null)}
        onDownloadXml={downloadXml}
      />
      <NfseCancelDialog
        note={cancelTarget}
        receivableStatus={cancelTarget?.expand?.receivable_id?.status}
        open={!!cancelTarget}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        onConfirm={(motivo) => cancelTarget && handleCancel(cancelTarget, motivo)}
        busy={cancelling}
      />
      <NfseTransmissaoDialog
        note={transmitTarget}
        emitter={emitter}
        open={!!transmitTarget}
        onOpenChange={(o) => !o && setTransmitTarget(null)}
        onAuthorized={() => load()}
      />
    </div>
  )
}
