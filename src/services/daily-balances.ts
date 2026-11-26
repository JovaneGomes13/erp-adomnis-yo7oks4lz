/**
 * Comparação diária de saldos: SISTEMA (todas as bank_transactions) vs BANCO
 * (apenas as movimentações vindas do OFX, identificadas por ofx_id).
 *
 * Somente LEITURA — nenhum hook, saldo ou movimentação é alterado aqui.
 * O saldo do sistema acumula TODAS as movimentações da conta até o dia
 * (coerente com o current_balance mantido pelo hook on_bank_transaction_balance);
 * o saldo do banco acumula somente o extrato importado, com abertura derivada
 * do saldo atual menos o líquido OFX. A diferença do dia mostra exatamente o
 * que o usuário precisa investigar (ex.: título baixado no sistema cujo
 * lançamento bancário está num mês ainda não importado/conciliado).
 * NUNCA força zero: a diferença real é o que se quer ver.
 */
import type { ParsedOfxTransaction } from '@/lib/ofx-parser'

export interface DailyBalanceRow {
  /** "2026-01-13" (chave do dia, fuso seguro) */
  day: string
  /** "13/01/2026" */
  label: string
  /** "Terça-feira" */
  weekday: string
  /** Saldo acumulado do SISTEMA ao fim do dia (todas as movimentações até o dia) */
  systemBalance: number
  /** Saldo acumulado do BANCO ao fim do dia (OFX, running do saldo inicial) */
  bankBalance: number
  /** systemBalance − bankBalance */
  diff: number
  /** Movimentações do sistema naquele dia (para o desmembramento) */
  systemTxs: any[]
  /** Transações do extrato OFX naquele dia (lado banco) */
  bankTxs: any[]
  /** true quando há título/transferência vinculado em todas as movimentações */
  allConciliated: boolean
}

const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
]

/** "2026-01-13 12:00:00.000Z" → "2026-01-13"; nunca lança. */
export function dayKey(value: any): string {
  const day = String(value ?? '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''
}

export function weekdayOf(dayKeyStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKeyStr)) return ''
  const [y, m, d] = dayKeyStr.split('-').map(Number)
  return WEEKDAYS_PT[new Date(y, m - 1, d).getDay()]
}

/** Sinal da movimentação: Entrada soma, Saída subtrai; valor ausente = 0. */
export function signedAmount(t: any): number {
  const amt = Number(t?.amount)
  if (!Number.isFinite(amt)) return 0
  return t?.type === 'Entrada' ? amt : -amt
}

export interface BuildDailyBalancesOptions {
  /** Todas as movimentações da CONTA até o fim do mês selecionado (sort por date) */
  transactions: any[]
  /** Mês em foco, "yyyy-MM" — só dias deste mês viram linhas */
  month: string
  /** Saldo de abertura do SISTEMA (antes da 1ª movimentação conhecida) */
  openingBalance: number
  /** Saldo de abertura do BANCO (antes do 1º lançamento OFX conhecido) */
  bankOpeningBalance: number
}

/**
 * Constrói a série diária: uma linha por dia COM movimentação no mês, com
 * saldos acumulados (sistema vs banco) e as movimentações para o expandir.
 */
export function buildDailyBalances({
  transactions,
  month,
  openingBalance,
  bankOpeningBalance,
}: BuildDailyBalancesOptions): DailyBalanceRow[] {
  const validMonth = /^\d{4}-\d{2}$/.test(String(month))
  const rows: DailyBalanceRow[] = []
  if (!validMonth) return rows

  // Ordena por dia (e created como desempate) — a ordem dentro do dia não
  // altera o saldo acumulado do dia.
  const sorted = [...transactions].sort((a, b) => {
    const ka = dayKey(a?.date)
    const kb = dayKey(b?.date)
    if (ka !== kb) return ka < kb ? -1 : 1
    return String(a?.created ?? '').localeCompare(String(b?.created ?? ''))
  })

  let systemRunning = openingBalance
  let bankRunning = bankOpeningBalance
  let current: DailyBalanceRow | null = null

  const closeRow = () => {
    if (!current) return
    current.systemBalance = systemRunning
    current.bankBalance = bankRunning
    current.diff = current.systemBalance - current.bankBalance
    current.allConciliated = current.systemTxs.every(
      (t) => t?.payable_id || t?.receivable_id || t?.transfer_pair_id,
    )
    rows.push(current)
  }

  for (const t of sorted) {
    const key = dayKey(t?.date)
    if (!key) continue // data inválida: fora da série (não derruba nada)

    if (key.slice(0, 7) === month) {
      if (!current || current.day !== key) {
        closeRow()
        current = {
          day: key,
          label: `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}`,
          weekday: weekdayOf(key),
          systemBalance: 0,
          bankBalance: 0,
          diff: 0,
          systemTxs: [],
          bankTxs: [],
          allConciliated: true,
        }
      }
      current.systemTxs.push(t)
      if (t?.ofx_id) current.bankTxs.push(t)
    }

    // Acumula SEMPRE: sistema soma tudo; banco soma somente o extrato OFX.
    // Meses anteriores ao selecionado compõem o saldo corrido até o dia.
    const delta = signedAmount(t)
    systemRunning += delta
    if (t?.ofx_id) bankRunning += delta
  }
  closeRow()

  return rows
}

export interface DailyBalancesSummary {
  totalDays: number
  daysOk: number
  daysWithDiff: number
  /** Maior diferença absoluta do período (para o banner) */
  maxAbsDiff: number
}

export function summarizeDaily(rows: DailyBalanceRow[]): DailyBalancesSummary {
  let daysOk = 0
  let daysWithDiff = 0
  let maxAbsDiff = 0
  for (const r of rows) {
    if (Math.abs(r.diff) < 0.005) daysOk++
    else {
      daysWithDiff++
      maxAbsDiff = Math.max(maxAbsDiff, Math.abs(r.diff))
    }
  }
  return { totalDays: rows.length, daysOk, daysWithDiff, maxAbsDiff }
}

/**
 * Saldo de abertura do SISTEMA: saldo atual menos o líquido de TODAS as
 * movimentações conhecidas (o current_balance é a verdade do hook de saldo).
 */
export function impliedOpeningBalance(allTransactions: any[], currentBalances: number[]): number {
  const totalBalance = currentBalances.reduce((acc, v) => acc + (Number(v) || 0), 0)
  const net = allTransactions.reduce((acc, t) => acc + signedAmount(t), 0)
  return totalBalance - net
}

/**
 * Saldo de abertura do BANCO: saldo atual menos o líquido SOMENTE do extrato
 * OFX importado (ofx_id presente). O dedupe por ofx_id garante que
 * reimportar não duplica o histórico.
 */
export function impliedBankOpeningBalance(
  allTransactions: any[],
  currentBalances: number[],
): number {
  const totalBalance = currentBalances.reduce((acc, v) => acc + (Number(v) || 0), 0)
  const ofxNet = allTransactions
    .filter((t) => t?.ofx_id)
    .reduce((acc, t) => acc + signedAmount(t), 0)
  return totalBalance - ofxNet
}

export type { ParsedOfxTransaction }
