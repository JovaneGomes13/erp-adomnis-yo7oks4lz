/**
 * Comparação diária de saldos: SISTEMA (todas as bank_transactions) vs BANCO
 * (apenas as movimentações vindas do OFX, identificadas por ofx_id).
 *
 * Somente LEITURA — nenhum hook, saldo ou movimentação é alterado aqui.
 *
 * PERNAS ESPELHO DE TRANSFERÊNCIA (fix do Pix duplicado de R$ 500 em 13/10):
 * o lado BANCO espelha EXATAMENTE o extrato importado — só entra o que tem
 * ofx_id. A perna espelho de transferência (transfer_pair_id, SEM ofx_id,
 * criada pelo hook na conta destino, ex. "Empréstimo - Sócio") NÃO existe no
 * OFX da conta e permanece "só no sistema": contá-la no banco duplicava o Pix
 * de R$ 500 no dia 13/10 e fabricava diferença −500 nos dias anteriores
 * (06/10–12/10, abertura implícita derivada do current_balance). Critério
 * seguro (validado nos dados reais): movimentações livres legítimas em
 * bank_transactions SEMPRE têm ofx_id ou transfer_pair_id — nenhuma cai fora
 * do lado banco por esta regra; apenas a espelho sem confirmação do extrato.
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
 * o saldo do banco acumula o extrato importado MAIS as pernas espelho
 * confirmadas pelo extrato, com abertura derivada do saldo atual menos esse
 * líquido. NUNCA força zero.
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
  /** Rendimento/juros/lançamento do banco que o OFX NÃO traz como transação */
  untrackedBankDelta: number
  /** systemBalance + untrackedBankDelta − bankBalance (0 quando sem âncora) */
  adjustedDiff: number
}

/** Âncora de saldo real: o saldo oficial de um extrato importado, com a data. */
export interface BankBalanceAnchor {
  /** Saldo oficial do extrato (LEDGERBAL/BALAMT), ex. 1831.54 */
  balance: number
  /** Data do saldo (DTASOF), "yyyy-MM-dd" */
  date: string
}

/**
 * Delta bancário NÃO RASTREADO até a âncora do extrato: saldo oficial do
 * extrato (LEDGERBAL, ex. 1.484,34 em 31/01/2026) menos o líquido das
 * movimentações do banco daquela conta até aquela data (1.484,24). É o que o
 * banco lançou e o extrato OFX NÃO traz como transação — rendimento, juros,
 * tarifa (a diferença de R$ 0,10 do jan/2026). Nunca lança: âncora ausente,
 * inválida ou sem movimentações retorna 0; a chamada da série passa sempre
 * bankTxs válido, mas a defesa evita regressão de runtime (o app já caiu uma
 * vez por função ausente nesta cadeia).
 */
export function untrackedBankDeltaOf(
  anchor: BankBalanceAnchor | null | undefined,
  bankTxs: any[] | null | undefined,
): number {
  const balance = Number(anchor?.balance)
  if (!Number.isFinite(balance)) return 0
  const txs = Array.isArray(bankTxs) ? bankTxs : []
  const bankNet = txs.reduce((acc, t) => acc + signedAmount(t), 0)
  return round2(balance - bankNet)
}

/**
 * Lado BANCO = EXATAMENTE o extrato OFX: só entra o que tem ofx_id.
 *
 * Perna espelho de transferência (transfer_pair_id, SEM ofx_id) fica FORA —
 * ela não existe no OFX importado da conta e contá-la no banco duplicava o
 * lançamento (Pix de R$ 500 em 13/10) e fabricava diferença nos dias
 * anteriores. O parâmetro ofxIds é mantido por compatibilidade com as
 * chamadas existentes e não altera o resultado.
 */
export function isBankSide(t: any, _ofxIds?: Set<string>): boolean {
  return !!t?.ofx_id
}

/** ids das pernas vindas do extrato OFX (para casar pares de transferência). */
export function ofxSideIds(transactions: any[]): Set<string> {
  return new Set(transactions.filter((t) => !!t?.ofx_id).map((t) => String(t.id)))
}

/**
 * Classifica as movimentações do dia para a decomposição da diferença:
 * "só no sistema" = não é do lado banco (baixas de títulos, transferências
 * cujo par NÃO veio do extrato); "também no extrato OFX" = com ofx_id ou
 * espelho confirmado pelo OFX (a correspondência banco↔sistema fecha).
 * O delta (só-sistema − excedente OFX) é exatamente a variação da diferença
 * acumulada entre este dia e o anterior — o que explica cada centavo.
 */
function classifyDayTxs(txs: any[], ofxIds: Set<string>) {
  const bank = txs.filter((t) => isBankSide(t, ofxIds))
  const systemOnlyTxs = txs.filter((t) => !isBankSide(t, ofxIds))
  const used = new Set<string>()

  for (const t of systemOnlyTxs) {
    const amount = Number(t?.amount) || 0
    const match = bank.find((o) => !used.has(o.id) && Number(o?.amount) === amount)
    if (match) used.add(match.id)
  }
  const ofxOnlyTxs = bank.filter((o) => !used.has(o.id))
  return {
    systemOnlyTxs,
    ofxOnlyTxs,
    dayDiffDelta: round2(
      systemOnlyTxs.reduce((acc, t) => acc - signedAmount(t), 0) +
        ofxOnlyTxs.reduce((acc, t) => acc + signedAmount(t), 0),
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

/** Âncora de saldo de extrato vinculada a UMA conta (migração 0049). */
export interface AccountBalanceAnchor {
  /** id da bank_account dona da âncora */
  accountId: string
  /** saldo oficial do extrato (LEDGERBAL) e a data dele */
  anchor: BankBalanceAnchor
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
  /** Âncoras de saldo de extrato por conta (opcional; sem elas, adjustedDiff = diff) */
  balanceAnchors?: AccountBalanceAnchor[]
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
  balanceAnchors = [],
}: BuildDailyBalancesOptions): DailyBalanceRow[] {
  const validMonth = /^\d{4}-\d{2}$/.test(String(month))
  const rows: DailyBalanceRow[] = []
  if (!validMonth) return rows

  // Pernas de transferência confirmadas pelo extrato: a espelho também é real
  // para o banco (ver header). Calculado uma vez para toda a série.
  const ofxIds = ofxSideIds(transactions)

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

  // Âncora de saldo real (LEDGERBAL): rendimento/juros creditados pelo banco
  // que o OFX não traz como transação. A diferença do extrato nasce na DATA DA
  // ÂNCORA (o saldo do extrato é oficial naquela data) — dias anteriores ficam
  // com diff puro, deste dia em diante o diff mostra o ajuste com o motivo
  // "rendimento/juros lançado só no banco".
  const anchorByAccount = new Map(
    balanceAnchors
      .filter((a) => !!a?.anchor?.date)
      .map((a) => [String(a.accountId), a.anchor] as const),
  )
  const firstAnchorDay =
    [...anchorByAccount.values()]
      .map((a) => String(a.date).slice(0, 10))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort()[0] ?? ''
  // FIX DE VOLUME (crash da conciliação com a empresa real): o líquido do lado
  // banco por conta era recalculado com um filter O(n) POR DIA da série — com
  // meses de extrato isso virava O(dias × movimentações) e congelava a aba de
  // saldos. O líquido acumulado por conta passa a ser pré-computado UMA vez
  // (soma prefixa sobre a MESMA lista ordenada) e cada consulta vira busca
  // binária. Resultado EXATAMENTE igual: mesmo conjunto (mesma conta, dayKey
  // válida, dia ≤ dia consultado, lado banco), mesma soma de signedAmount.
  const bankNetByAccount = new Map<string, { days: string[]; prefix: number[] }>()
  for (const t of sorted) {
    const key = dayKey(t?.date)
    if (!key || !isBankSide(t, ofxIds)) continue
    const accountId = String(t?.bank_account_id ?? '')
    const entry = bankNetByAccount.get(accountId) ?? { days: [], prefix: [] }
    entry.days.push(key)
    entry.prefix.push(
      (entry.prefix.length > 0 ? entry.prefix[entry.prefix.length - 1] : 0) + signedAmount(t),
    )
    bankNetByAccount.set(accountId, entry)
  }
  /** Líquido do lado banco da conta até o dia (inclusive) — mesmo valor do filter+reduce anterior. */
  const bankNetUntil = (accountId: string, dayKeyStr: string): number => {
    const entry = bankNetByAccount.get(accountId)
    if (!entry || entry.days.length === 0) return 0
    let lo = 0
    let hi = entry.days.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (entry.days[mid] <= dayKeyStr) lo = mid + 1
      else hi = mid
    }
    return lo === 0 ? 0 : entry.prefix[lo - 1]
  }
  const untrackedDeltaFor = (dayKeyStr: string) =>
    round2(
      [...anchorByAccount.entries()].reduce((acc, [accountId, anchor]) => {
        // Mesma semântica de untrackedBankDeltaOf (saldo oficial − líquido do
        // lado banco até o dia), consultando a soma prefixa em O(log n).
        const balance = Number(anchor?.balance)
        if (!Number.isFinite(balance)) return acc
        return acc + (balance - bankNetUntil(accountId, dayKeyStr))
      }, 0),
    )

  const closeRow = () => {
    if (!current) return
    current.systemBalance = round2(systemRunning)
    current.bankBalance = round2(bankRunning)
    current.diff = round2(current.systemBalance - current.bankBalance)
    current.untrackedBankDelta = current.day >= firstAnchorDay ? untrackedDeltaFor(current.day) : 0
    current.adjustedDiff = round2(current.diff + current.untrackedBankDelta)
    current.allConciliated = current.systemTxs.every(
      (t) => t?.payable_id || t?.receivable_id || t?.transfer_pair_id,
    )
    // Desmembramento do dia (para a Comparação de saldos): sem isto os campos
    // saem undefined e o expandir do dia derruba o app no ErrorBoundary.
    const classified = classifyDayTxs(current.systemTxs, ofxIds)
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
          untrackedBankDelta: 0,
          adjustedDiff: 0,
        }
      }
      current.systemTxs.push(t)
      if (isBankSide(t, ofxIds)) current.bankTxs.push(t)
    }

    // Acumula SEMPRE: sistema soma tudo; banco soma o extrato OFX e as pernas
    // espelho de transferência confirmadas pelo extrato (mesma regra do corte).
    // Meses anteriores ao selecionado compõem o saldo corrido até o dia.
    const delta = signedAmount(t)
    systemRunning += delta
    if (isBankSide(t, ofxIds)) bankRunning += delta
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
 * Saldo de abertura do BANCO: saldo atual menos o líquido do lado BANCO —
 * extrato OFX importado (ofx_id) MAIS as pernas espelho de transferência
 * confirmadas pelo extrato (isBankSide; mesma regra da série diária, para a
 * abertura não dessincronizar do running).
 */
export function impliedBankOpeningBalance(
  allTransactions: any[],
  currentBalances: number[],
): number {
  const totalBalance = currentBalances.reduce((acc, v) => acc + (Number(v) || 0), 0)
  const ofxIds = ofxSideIds(allTransactions)
  const bankNet = allTransactions
    .filter((t) => isBankSide(t, ofxIds))
    .reduce((acc, t) => acc + signedAmount(t), 0)
  return round2(totalBalance - bankNet)
}

/**
 * Origem da diferença do mês: a soma — com sinal — das movimentações DATADAS
 * DEPOIS do mês selecionado que NÃO são do lado banco (sem ofx_id e sem par
 * de transferência confirmado pelo extrato — baixas de títulos, ajustes e
 * transferências manuais sem correspondência no extrato importado). Com o
 * corte de mês ativo, é exatamente o valor da diferença acumulada do último
 * dia (sistema − banco = −soma). Somente leitura.
 */
export interface PostMonthOrigin {
  /** Líquido (com sinal) das movimentações pós-mês que só existem no sistema */
  net: number
  /** Movimentações pós-mês sem ofx_id, em ordem de data (para o desmembramento) */
  txs: any[]
}

export function postMonthSystemOnlyNet(transactions: any[], month: string): PostMonthOrigin {
  const ofxIds = ofxSideIds(transactions)
  const txs = transactions
    .filter((t) => {
      const key = dayKey(t?.date)
      return !!key && key.slice(0, 7) > month && !isBankSide(t, ofxIds)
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
  const ofxIds = ofxSideIds(transactions)
  const txs = transactions
    .filter((t) => {
      const key = dayKey(t?.date)
      return !!key && key.slice(0, 7) > month
    })
    .sort((a, b) => dayKey(a?.date).localeCompare(dayKey(b?.date)))
  const net = round2(txs.reduce((acc, t) => acc + signedAmount(t), 0))
  const systemOnlyTxs = txs.filter((t) => !isBankSide(t, ofxIds))
  return {
    net,
    count: txs.length,
    ofxCount: txs.length - systemOnlyTxs.length,
    systemOnlyCount: systemOnlyTxs.length,
    systemOnlyTxs,
  }
}

export type { ParsedOfxTransaction }
