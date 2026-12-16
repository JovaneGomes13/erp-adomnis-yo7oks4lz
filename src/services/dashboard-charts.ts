import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'
import type { DateRange } from '@/services/period-filter'
import { previousRangeOf } from '@/services/dashboard-period'

export type BankTxRecord = {
  id: string
  date: string
  amount: number
  type: string
  description: string
  transfer_pair_id?: string
}

export type CashFlowPoint = { date: string; inflow: number; outflow: number }

export type CashFlowBundle = {
  /** Série do período selecionado, com os valores do anterior alinhados por posição. */
  series: (CashFlowPoint & { prevInflow: number; prevOutflow: number })[]
  /** Série fantasma do período anterior equivalente (rotulada com a data de CADA ponto). */
  prevSeries: { date: string; prevInflow: number; prevOutflow: number }[]
}

export type SalesPoint = { month: string; sales: number; imported: number }

export type SalesTotals = { total: number; sales: number; imported: number }

export type SalesChartBundle = {
  series: SalesPoint[]
  totals: SalesTotals
  previousTotals: SalesTotals
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

function ymd(d: Date): string {
  return d.toISOString().split('T')[0]
}

/** Dia "YYYY-MM-DD" dentro do intervalo (limites opcionais, fuso local). */
function dayInRange(day: string, range?: DateRange | null): boolean {
  if (range?.from && day < range.from) return false
  if (range?.to && day > range.to) return false
  return true
}

type CashFlowAgg = {
  points: CashFlowPoint[]
  spanDays: number
}

/**
 * Agrega movimentações bancárias de UM intervalo: grade diária (até 30 dias de
 * vão) ou mensal. Mesma regra visual do gráfico original. transfer_pair_id é
 * excluído (transferência interna entra e sai do mesmo caixa).
 */
function aggregateCashFlow(rows: BankTxRecord[], range: DateRange | null | undefined): CashFlowAgg {
  const all = rows.filter((t) => dayInRange(t.date.split(' ')[0], range))

  if (all.length === 0) return { points: [], spanDays: 0 }

  const dates = all.map((t) => t.date.split(' ')[0]).sort()
  const oldest = new Date(dates[0] + 'T00:00:00Z')
  const today = new Date()
  const todayUtc = new Date(today.toISOString().split('T')[0] + 'T00:00:00Z')

  // A janela começa na 1ª movimentação do intervalo e termina hoje.
  const spanDays = Math.round((todayUtc.getTime() - oldest.getTime()) / 86400000)
  const monthly = spanDays > 30

  const inflow = new Map<string, number>()
  const outflow = new Map<string, number>()
  const inflowMonth = new Map<string, number>()
  const outflowMonth = new Map<string, number>()
  for (const t of all) {
    if (t.transfer_pair_id) continue // transferência interna: entra e sai do mesmo caixa
    const key = t.date.split(' ')[0]
    const mKey = key.slice(0, 7)
    const dayMap = t.type === 'Saída' ? outflow : inflow
    const monthMap = t.type === 'Saída' ? outflowMonth : inflowMonth
    dayMap.set(key, (dayMap.get(key) ?? 0) + (Number(t.amount) || 0))
    monthMap.set(mKey, (monthMap.get(mKey) ?? 0) + (Number(t.amount) || 0))
  }

  const points: CashFlowPoint[] = []
  if (monthly) {
    const cursor = new Date(Date.UTC(oldest.getUTCFullYear(), oldest.getUTCMonth(), 1))
    const last = new Date(Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), 1))
    while (cursor <= last) {
      const key = ymd(cursor).slice(0, 7) // YYYY-MM
      points.push({
        date: `${MESES[cursor.getUTCMonth()]}/${String(cursor.getUTCFullYear()).slice(2)}`,
        inflow: inflowMonth.get(key) ?? 0,
        outflow: outflowMonth.get(key) ?? 0,
      })
      cursor.setUTCMonth(cursor.getUTCMonth() + 1)
    }
    return { points, spanDays }
  }

  const cursor = new Date(oldest)
  while (cursor <= todayUtc) {
    const key = ymd(cursor)
    // Rótulo no padrão visual original do gráfico (ex.: 01/Mar)
    const label = `${cursor.getUTCDate()}/${MESES[cursor.getUTCMonth()]}`
    points.push({ date: label, inflow: inflow.get(key) ?? 0, outflow: outflow.get(key) ?? 0 })
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return { points, spanDays }
}

/**
 * Dados do gráfico "Fluxo de Caixa" a partir das movimentações bancárias REAIS
 * (bank_transactions: date, type 'Entrada'/'Saída', amount). Agrupa por dia
 * (padrão visual do gráfico) nos últimos 30 dias; quando a movimentação mais
 * antiga for de outro mês, agrupa por mês desde então (máx. 12 meses).
 * Somente LEITURA: nada é criado ou alterado.
 */
export async function getCashFlowData(range?: DateRange | null): Promise<CashFlowPoint[]> {
  const rows = (await pb.collection('bank_transactions').getFullList({
    sort: 'date',
    filter: withCompanyFilter(),
  })) as unknown as BankTxRecord[]

  const { points } = aggregateCashFlow(rows, range)
  if (points.length === 0) {
    // Sem movimentações: mostra o mês corrente zerado (não um gráfico vazio).
    const now = new Date()
    return [
      {
        date: `${MESES[now.getUTCMonth()]}/${String(now.getUTCFullYear()).slice(2)}`,
        inflow: 0,
        outflow: 0,
      },
    ]
  }
  return points
}

/**
 * Fluxo de caixa do período selecionado + série do período anterior equivalente
 * (mesma duração, imediatamente anterior), alinhada por POSIÇÃO (dia 1 contra
 * dia 1, mês 1 contra mês 1) para comparação visual no mesmo eixo. As janelas
 * são disjuntas — nenhum valor entra nas duas séries; nenhuma soma é duplicada.
 */
export async function getCashFlowBundle(range?: DateRange | null): Promise<CashFlowBundle> {
  const safeRange: DateRange | null = range ?? { from: null, to: null }
  const prevRange = previousRangeOf(safeRange)
  const hasPrev = !!prevRange.from && !!prevRange.to

  const rows = (await pb.collection('bank_transactions').getFullList({
    sort: 'date',
    filter: withCompanyFilter(),
  })) as unknown as BankTxRecord[]

  const cur = aggregateCashFlow(rows, safeRange)
  const prev = hasPrev
    ? aggregateCashFlow(rows, { from: prevRange.from, to: prevRange.to })
    : { points: [] as CashFlowPoint[], spanDays: 0 }

  let curPoints = cur.points
  if (curPoints.length === 0) {
    const now = new Date()
    curPoints = [
      {
        date: `${MESES[now.getUTCMonth()]}/${String(now.getUTCFullYear()).slice(2)}`,
        inflow: 0,
        outflow: 0,
      },
    ]
  }

  const series = curPoints.map((p, i) => ({
    ...p,
    prevInflow: prev.points[i]?.inflow ?? 0,
    prevOutflow: prev.points[i]?.outflow ?? 0,
  }))
  const prevSeries = prev.points.map((p) => ({
    date: p.date,
    prevInflow: p.inflow,
    prevOutflow: p.outflow,
  }))
  return { series, prevSeries }
}

type SalesRow = { total: number; status: string; created: string }
type NoteRow = {
  status: string
  competence_date: string
  authorized_at: string
  created: string
  gross_value: number
  dps_payload: unknown
}

async function fetchSalesSources(): Promise<{ sales: SalesRow[]; notes: NoteRow[] }> {
  const [sales, notes] = await Promise.all([
    pb.collection('sales').getFullList({
      filter: withCompanyFilter(),
    }) as unknown as SalesRow[],
    pb.collection('nfse_notes').getFullList({
      filter: withCompanyFilter(),
      fields: 'status,competence_date,authorized_at,created,gross_value,dps_payload',
    }) as unknown as NoteRow[],
  ])
  return { sales, notes }
}

/** Nota importada autorizada (emitida fora do sistema) — a única que entra como 'imported'. */
function isImportedNote(n: NoteRow): boolean {
  let payload: unknown = n.dps_payload
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload)
    } catch {
      payload = null
    }
  }
  return (
    !!payload &&
    typeof payload === 'object' &&
    (payload as Record<string, unknown>).importado === true &&
    (n.status === 'autorizada' || n.status === 'transmitida')
  )
}

/** Dia de competência da nota importada ('YYYY-MM-DD', com fallbacks known). */
function noteDay(n: NoteRow): string | null {
  const base = n.competence_date || n.authorized_at || n.created
  const d = String(base ?? '').slice(0, 10)
  return /^\d{4}-\d{2}/.test(d) ? d : null
}

/**
 * Dados do gráfico "Vendas" a partir de DUAS fontes, agregadas por mês (últimos
 * 6 meses, padrão visual do gráfico), cada uma em seu próprio segmento:
 *  - sales: vendas registradas no sistema (canceladas não são somadas);
 *  - nfse_notes: NFS-e AUTORIZADAS emitidas fora do sistema e importadas via
 *    XML (dps_payload.importado = true). Competência = competence_date, com
 *    fallback para authorized_at/created.
 *
 * Dupla contagem: cada R$ entra em UMA origem só — venda no segmento 'sales',
 * nota importada no segmento 'imported' (título de nota importada nunca tem
 * sale_id; não há vínculo nfse_notes→sales no schema).
 */
export async function getSalesChartData(range?: DateRange | null): Promise<SalesPoint[]> {
  const { sales, notes } = await fetchSalesSources()
  const now = new Date()

  const monthlySales = new Map<string, number>()
  for (const s of sales) {
    if (s.status === 'Cancelado' || s.status === 'Cancelada') continue
    const d = s.created.split(' ')[0]
    if (!dayInRange(d, range)) continue
    const key = d.slice(0, 7)
    monthlySales.set(key, (monthlySales.get(key) ?? 0) + (Number(s.total) || 0))
  }

  const monthlyImported = new Map<string, number>()
  for (const n of notes) {
    if (!isImportedNote(n)) continue
    const d = noteDay(n)
    if (!d || !dayInRange(d, range)) continue
    const key = d.slice(0, 7)
    monthlyImported.set(key, (monthlyImported.get(key) ?? 0) + (Number(n.gross_value) || 0))
  }

  const points: SalesPoint[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    const key = ymd(d).slice(0, 7)
    points.push({
      month: MESES[d.getUTCMonth()],
      sales: monthlySales.get(key) ?? 0,
      imported: monthlyImported.get(key) ?? 0,
    })
  }
  return points
}

/**
 * Gráfico de Vendas + totais do período selecionado E do período anterior
 * equivalente (mesma duração imediatamente anterior). Uma única busca alimenta
 * série e comparativo. Períodos disjuntos: cada venda/nota conta em UMA janela.
 * Regras idênticas às da série do gráfico (canceladas fora; NFS-e importada só
 * quando autorizada e marcada como importada) — nenhum valor é somado duas vezes.
 */
export async function getSalesChartBundle(range?: DateRange | null): Promise<SalesChartBundle> {
  const safeRange: DateRange | null = range ?? { from: null, to: null }
  const prevRange = previousRangeOf(safeRange)
  const hasPrev = !!prevRange.from && !!prevRange.to

  const { sales, notes } = await fetchSalesSources()
  const now = new Date()

  const monthlySales = new Map<string, number>()
  let curSales = 0
  let prevSales = 0
  for (const s of sales) {
    if (s.status === 'Cancelado' || s.status === 'Cancelada') continue
    const d = s.created.split(' ')[0]
    if (!d) continue
    const key = d.slice(0, 7)
    if (dayInRange(d, safeRange)) {
      const v = Number(s.total) || 0
      curSales += v
      monthlySales.set(key, (monthlySales.get(key) ?? 0) + v)
    } else if (hasPrev && dayInRange(d, prevRange)) {
      prevSales += Number(s.total) || 0
    }
  }

  const monthlyImported = new Map<string, number>()
  let curImported = 0
  let prevImported = 0
  for (const n of notes) {
    if (!isImportedNote(n)) continue
    const d = noteDay(n)
    if (!d) continue
    const key = d.slice(0, 7)
    if (dayInRange(d, safeRange)) {
      const v = Number(n.gross_value) || 0
      curImported += v
      monthlyImported.set(key, (monthlyImported.get(key) ?? 0) + v)
    } else if (hasPrev && dayInRange(d, prevRange)) {
      prevImported += Number(n.gross_value) || 0
    }
  }

  const points: SalesPoint[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    const key = ymd(d).slice(0, 7)
    points.push({
      month: MESES[d.getUTCMonth()],
      sales: monthlySales.get(key) ?? 0,
      imported: monthlyImported.get(key) ?? 0,
    })
  }

  return {
    series: points,
    totals: { total: curSales + curImported, sales: curSales, imported: curImported },
    previousTotals: {
      total: prevSales + prevImported,
      sales: prevSales,
      imported: prevImported,
    },
  }
}
