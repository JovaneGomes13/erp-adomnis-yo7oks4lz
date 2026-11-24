import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'

export type BankTxRecord = {
  id: string
  date: string
  amount: number
  type: string
  description: string
}

export type CashFlowPoint = { date: string; inflow: number; outflow: number }

export type SalesPoint = { month: string; sales: number }

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

function ymd(d: Date): string {
  return d.toISOString().split('T')[0]
}

/**
 * Dados do gráfico "Fluxo de Caixa" a partir das movimentações bancárias REAIS
 * (bank_transactions: date, type 'Entrada'/'Saída', amount). Agrupa por dia
 * (padrão visual do gráfico) nos últimos 30 dias; quando a movimentação mais
 * antiga for de outro mês, agrupa por mês desde então (máx. 12 meses).
 * Transações internas de transferência (transfer_pair_id) são excluídas de
 * ambos os lados para não duplicar entradas/saídas.
 */
export async function getCashFlowData(): Promise<CashFlowPoint[]> {
  const all = (await pb.collection('bank_transactions').getFullList({
    sort: 'date',
    filter: withCompanyFilter(),
  })) as unknown as BankTxRecord[]

  if (all.length === 0) {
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

  const dates = all.map((t) => t.date.split(' ')[0]).sort()
  const oldest = new Date(dates[0] + 'T00:00:00Z')
  const today = new Date()
  const todayUtc = new Date(today.toISOString().split('T')[0] + 'T00:00:00Z')

  // A janela começa na 1ª movimentação da empresa e termina hoje.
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

  if (monthly) {
    const points: CashFlowPoint[] = []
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
    return points
  }

  const points: CashFlowPoint[] = []
  const cursor = new Date(oldest)
  while (cursor <= todayUtc) {
    const key = ymd(cursor)
    // Rótulo no padrão visual original do gráfico (ex.: 01/Mar)
    const label = `${cursor.getUTCDate()}/${MESES[cursor.getUTCMonth()]}`
    points.push({ date: label, inflow: inflow.get(key) ?? 0, outflow: outflow.get(key) ?? 0 })
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return points
}

/**
 * Dados do gráfico "Vendas" a partir das vendas REAIS gravadas (sales: total).
 * Agrupa por mês os últimos 6 meses (padrão visual do gráfico). Vendas
 * canceladas não são somadas.
 */
export async function getSalesChartData(): Promise<SalesPoint[]> {
  const sales = (await pb.collection('sales').getFullList({
    filter: withCompanyFilter(),
  })) as unknown as { total: number; status: string; created: string }[]

  const now = new Date()
  const monthly = new Map<string, number>()
  for (const s of sales) {
    if (s.status === 'Cancelado' || s.status === 'Cancelada') continue
    const d = s.created.split(' ')[0]
    const key = `${d.slice(0, 4)}-${d.slice(5, 7)}`
    monthly.set(key, (monthly.get(key) ?? 0) + (Number(s.total) || 0))
  }

  const points: SalesPoint[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    const key = ymd(d).slice(0, 7)
    points.push({ month: MESES[d.getUTCMonth()], sales: monthly.get(key) ?? 0 })
  }
  return points
}
