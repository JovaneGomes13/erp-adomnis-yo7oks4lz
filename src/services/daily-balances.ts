/**
 * Comparação diária de saldos: SISTEMA (todas as bank_transactions) vs BANCO
 * (apenas as movimentações vindas do OFX, identificadas por ofx_id).
 *
 * Somente LEITURA — nenhum hook, saldo ou movimentação é alterado aqui.
 *
 * CORTE DE MÊS (fix da diferença fantasma): a série de cada lado é fechada no
 * FIM DO MÊS selecionado — movimentações dos meses seguintes NÃO entram em
 * nenhum dos lados. Antes, o lado "banco" carregava o current_balance de HOJE
 * (que já reflete fev→nov) para trás, e o fechamento de janeiro mostrava o
 * saldo de hoje (ex.: R$ 1.216,67) em vez do de 31/jan (R$ 1.484,24) — a
 * diferença de R$ 267,57 era exatamente o líquido dos meses seguintes.
 *
 * O saldo do sistema acumula TODAS as movimentações da conta até o dia
 * (coerente com o current_balance mantido pelo hook on_bank_transaction_balance);
 * o saldo do banco acumula somente o extrato importado, com abertura derivada
 * do saldo atual menos o líquido OFX (movimentações sem ofx_id — baixas de
 * títulos, transferências manuais — não existem no extrato e por isso criam
 * diferença legítima, mostrada na tela). NUNCA força zero.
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
  /** Movimentações SÓ NO SISTEMA naquele dia (sem ofx_id — baixas de títulos, transferências manuais) */
  systemOnlyTxs: any[]
  /** Lançamentos OFX daquele dia sem correspondência só-sistema no MESMO dia/valor (lado banco excedente) */
  ofxOnlyTxs: any[]
  /** systemOnlyTxs − ofxOnlyTxs (líquido com sinal) — explica a variação da diferença do dia */
  dayDiffDelta: number
}

/**
 * Classifica as movimentações do dia para a decomposição da diferença:
 * "só no sistema" = sem ofx_id (baixas de títulos, transferências manuais);
 * "também no extrato OFX" = com ofx_id (a correspondência banco↔sistema fecha).
 * O delta (só-sistema − excedente OFX) é exatamente a variação da diferença
 * acumulada entre este dia e o anterior — o que explica cada centavo.
 */
function classifyDayTxs(txs: any[]) {
  const systemOnlyTxs = txs.filter((t) => !t?.ofx_id)
  const ofxOnlyTxs: any[] = []
  const ofxPool = txs.filter((t) => !!t?.ofx_id)
  const used = new Set<string>()

  for (const t of systemOnlyTxs) {
    const amount = Number(t?.amount) || 0
    const match = ofxPool.find((o) => !used.has(o.id) && Number(o?.amount) === amount)
    if (match) {
      used.add(match.id)
      ofxOnlyTxs.push(match)
    }
  }
  return {
    systemOnlyTxs,
    ofxOnlyTxs: ofxPool.filter((o) => !used.has(o.id)),
    dayDiffDelta: round2(
      systemOnlyTxs.reduce((acc, t) => acc - signedAmount(t), 0) +
        ofxPool.filter((o) => !used.has(o.id)).reduce((acc, t) => acc + signedAmount(t), 0),
    ),
  }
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

/** Arredondamento monetário a 2 casas — elimina ruído de float (ex. 0,10). */
export function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100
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
    current.systemBalance = round2(systemRunning)
    current.bankBalance = round2(bankRunning)
    current.diff = round2(current.systemBalance - current.bankBalance)
    current.allConciliated = current.systemTxs.every(
      (t) => t?.payable_id || t?.receivable_id || t?.transfer_pair_id,
    )
    // Desmembramento do dia (para a Comparação de saldos): sem isto os campos
    // saem undefined e o expandir do dia derruba o app no ErrorBoundary.
    const classified = classifyDayTxs(current.systemTxs)
    current.systemOnlyTxs = classified.systemOnlyTxs
    current.ofxOnlyTxs = classified.ofxOnlyTxs
    current.dayDiffDelta = classified.dayDiffDelta
    rows.push(current)
  }

  for (const t of sorted) {
    const key = dayKey(t?.date)
    if (!key) continue // data inválida: fora da série (não derruba nada)

    // CORTE DE MÊS: meses DEPOIS do selecionado não entram em NENHUM lado do
    // acumulado — a abertura implícita já os descontou do current_balance.
    // Antes eles somavam em systemRunning/bankRunning e o fechamento do mês
    // herdava o saldo de hoje (a diferença fantasma de R$ 267,57 em jan/2026).
    if (key.slice(0, 7) > month) continue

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
          systemOnlyTxs: [],
          ofxOnlyTxs: [],
          dayDiffDelta: 0,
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
    systemRunning = round2(systemRunning)
    bankRunning = round2(bankRunning)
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
  return round2(totalBalance - net)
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
  return round2(totalBalance - ofxNet)
}

/**
 * Origem da diferença do mês: a soma — com sinal — das movimentações DATADAS
 * DEPOIS do mês selecionado que não têm ofx_id (baixas de títulos, ajustes e
 * transferências manuais lançadas só no sistema, sem correspondência no
 * extrato importado). Com o corte de mês ativo, é exatamente o valor da
 * diferença acumulada do último dia (sistema − banco = −soma). Somente leitura.
 */
export interface PostMonthOrigin {
  /** Líquido (com sinal) das movimentações pós-mês que só existem no sistema */
  net: number
  /** Movimentações pós-mês sem ofx_id, em ordem de data (para o desmembramento) */
  txs: any[]
}

export function postMonthSystemOnlyNet(transactions: any[], month: string): PostMonthOrigin {
  const txs = transactions
    .filter((t) => {
      const key = dayKey(t?.date)
      return !!key && key.slice(0, 7) > month && !t?.ofx_id
    })
    .sort((a, b) => dayKey(a?.date).localeCompare(dayKey(b?.date)))
  const net = round2(txs.reduce((acc, t) => acc + signedAmount(t), 0))
  return { net, txs }
}

/**
 * Reconciliação do saldo ATUAL com o fechamento do mês: saldo de hoje =
 * fechamento do sistema no mês + líquido de TODAS as movimentações posteriores
 * ao mês. As posteriores se dividem em "só no sistema" (sem ofx_id — baixas de
 * títulos, transferências manuais) e "só no extrato OFX" (importadas do banco).
 * É a decomposição usada pela tela para explicar a diferença (ex.: em jan/2026,
 * saldo atual R$ 1.216,67 = fechamento R$ 1.484,24 + líquido fev→nov −R$ 267,57,
 * todo ele vindo do extrato OFX Nubank). Somente leitura.
 */
export interface PostMonthNet {
  /** Líquido (com sinal) de todas as movimentações pós-mês */
  net: number
  /** Total de movimentações pós-mês */
  count: number
  /** Quantas vieram do extrato OFX (têm ofx_id) */
  ofxCount: number
  /** Quantas existem só no sistema (sem ofx_id) */
  systemOnlyCount: number
  /** Movimentações "só no sistema" pós-mês (para desmembramento) */
  systemOnlyTxs: any[]
}

export function postMonthNet(transactions: any[], month: string): PostMonthNet {
  const txs = transactions
    .filter((t) => {
      const key = dayKey(t?.date)
      return !!key && key.slice(0, 7) > month
    })
    .sort((a, b) => dayKey(a?.date).localeCompare(dayKey(b?.date)))
  const net = round2(txs.reduce((acc, t) => acc + signedAmount(t), 0))
  const systemOnlyTxs = txs.filter((t) => !t?.ofx_id)
  return {
    net,
    count: txs.length,
    ofxCount: txs.length - systemOnlyTxs.length,
    systemOnlyCount: systemOnlyTxs.length,
    systemOnlyTxs,
  }
}

export type { ParsedOfxTransaction }
