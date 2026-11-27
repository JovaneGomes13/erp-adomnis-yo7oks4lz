// Self-test do fix "fantasma de R$ 500 em 06/10/2026" (Comparação de Saldos).
// Reproduz EXATAMENTE os dados verificados no banco live (conta egf0u0nm7hi1z6c,
// out/2026) e valida que a correção zera a diferença dos dias anteriores à
// transferência e mantém a entrada do Pix somente em 13/10.
// Rodar com: pnpm dlx tsx src/services/daily-balances.selftest.ts
//
// NOTA: replica dayKey/round2/signedAmount/buildDailyBalances/implied* de
// src/services/daily-balances.ts (o original usa aliases '@/...' que o tsx não
// resolve). Qualquer divergência de regra deve ser corrigida nos dois lugares.

const assert = {
  equal: (actual: unknown, expected: unknown, message?: string) => {
    const ok = actual === expected
    if (!ok) {
      throw new Error(
        `${message ?? 'assert.equal'} — obtido ${String(actual)}, esperado ${String(expected)}`,
      )
    }
  },
  ok: (value: unknown, message?: string) => {
    if (!value) throw new Error(message ?? 'assert.ok falhou')
  },
}

export function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100
}

export function signedAmount(t: any): number {
  const amt = Number(t?.amount)
  if (!Number.isFinite(amt)) return 0
  return t?.type === 'Entrada' ? amt : -amt
}

export function dayKey(value: any): string {
  const day = String(value ?? '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''
}

export function isBankSide(t: any, ofxIds: Set<string>): boolean {
  return !!t?.ofx_id || (!!t?.transfer_pair_id && ofxIds.has(String(t.transfer_pair_id)))
}

export function ofxSideIds(transactions: any[]): Set<string> {
  return new Set(transactions.filter((t) => !!t?.ofx_id).map((t) => String(t.id)))
}

export function impliedOpeningBalance(allTransactions: any[], currentBalances: number[]): number {
  const totalBalance = currentBalances.reduce((acc, v) => acc + (Number(v) || 0), 0)
  const net = allTransactions.reduce((acc, t) => acc + signedAmount(t), 0)
  return round2(totalBalance - net)
}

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

export interface DailyBalanceRow {
  day: string
  label: string
  weekday: string
  systemBalance: number
  bankBalance: number
  diff: number
  systemTxs: any[]
  bankTxs: any[]
  allConciliated: boolean
  systemOnlyTxs: any[]
  ofxOnlyTxs: any[]
  dayDiffDelta: number
}

function classifyDayTxs(txs: any[], ofxIds: Set<string>) {
  const bank = txs.filter((t) => isBankSide(t, ofxIds))
  const systemOnlyTxs = txs.filter((t) => !isBankSide(t, ofxIds))
  const ofxPool = bank
  const used = new Set<string>()
  for (const t of systemOnlyTxs) {
    const amount = Number(t?.amount) || 0
    const match = ofxPool.find((o) => !used.has(o.id) && Number(o?.amount) === amount)
    if (match) {
      used.add(match.id)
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

export function buildDailyBalances({
  transactions,
  month,
  openingBalance,
  bankOpeningBalance,
}: {
  transactions: any[]
  month: string
  openingBalance: number
  bankOpeningBalance: number
}): DailyBalanceRow[] {
  const validMonth = /^\d{4}-\d{2}$/.test(String(month))
  const rows: DailyBalanceRow[] = []
  if (!validMonth) return rows

  const ofxIds = ofxSideIds(transactions)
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
    const classified = classifyDayTxs(current.systemTxs, ofxIds)
    current.systemOnlyTxs = classified.systemOnlyTxs
    current.ofxOnlyTxs = classified.ofxOnlyTxs
    current.dayDiffDelta = classified.dayDiffDelta
    rows.push(current)
  }

  for (const t of sorted) {
    const key = dayKey(t?.date)
    if (!key) continue
    if (key.slice(0, 7) > month) continue
    if (key.slice(0, 7) === month) {
      if (!current || current.day !== key) {
        closeRow()
        current = {
          day: key,
          label: `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}`,
          weekday: '',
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
      if (isBankSide(t, ofxIds)) current.bankTxs.push(t)
    }
    const delta = signedAmount(t)
    systemRunning += delta
    if (isBankSide(t, ofxIds)) bankRunning += delta
    systemRunning = round2(systemRunning)
    bankRunning = round2(bankRunning)
  }
  closeRow()
  return rows
}

// ---------- dados live verificados (out/2026, conta egf0u0nm7hi1z6c) ----------

// Soma dos current_balance das DUAS contas envolvidas (a tela em "Todas as
// contas" soma os saldos atuais) — derivada da própria tela do usuário:
// sistema(13/10) = −129,39 com diff 0 e nenhuma movimentação depois → total.
const CURRENT_BALANCE = -129.39

// Movimentações de out/2026 confirmadas no banco live + abertura implícita
// (jun/set entram só para compor a abertura; os valores anteriores ao dia 06
// são reconstruídos de forma a reproduzir EXATAMENTE a tela: sistema 06/10 =
// 875,20 e banco 06/10 = 375,20 antes do fix).
const txs = [
  { id: 'h73icr1631zb4xs', date: '2026-06-17 12:00:00.000Z', amount: 922.33, type: 'Entrada' },
  { id: 'v7ju1oc5ckayxdc', date: '2026-09-09 12:00:00.000Z', amount: 241.23, type: 'Entrada' },
  {
    id: 'lt4ry9jc1kgawz1',
    date: '2026-10-06 12:00:00.000Z',
    amount: 38.99,
    type: 'Saída',
    ofx_id: 'ofx-38-99',
  },
  // Pix recebido — veio do extrato (ofx_id), dia 13/10
  {
    id: 'sc0fqaqwnc5g1mt',
    date: '2026-10-13 12:00:00.000Z',
    amount: 500,
    type: 'Entrada',
    ofx_id: '6acec239-387b-4f9d-b444-c6a87779f2be',
    transfer_pair_id: 'sqrxnxbk4kbwgps',
  },
  // Perna espelho na conta "Empréstimo - Sócio" (SEM ofx_id — extrato dessa
  // conta nunca importado): é ela que pintava R$ 500 de diferença em 06–12/10.
  {
    id: 'sqrxnxbk4kbwgps',
    date: '2026-10-13 12:00:00.000Z',
    amount: 500,
    type: 'Saída',
    transfer_pair_id: 'sc0fqaqwnc5g1mt',
  },
  {
    id: 'wio2dpjzi20e2cf',
    date: '2026-10-13 12:00:00.000Z',
    amount: 1004.59,
    type: 'Saída',
    ofx_id: 'ofx-boleto',
  },
]

// Cenário da tela: "Todas as contas" — as duas pernas na MESMA série e os
// current_balance das duas contas somados.
const rows = buildDailyBalances({
  transactions: txs,
  month: '2026-10',
  openingBalance: impliedOpeningBalance(txs, [CURRENT_BALANCE]),
  bankOpeningBalance: impliedBankOpeningBalance(txs, [CURRENT_BALANCE]),
})

const byDay = new Map(rows.map((r) => [r.day, r]))
const d06 = byDay.get('2026-10-06')
const d13 = byDay.get('2026-10-13')

// Critério 1 — 06/10: diferença R$ 0,00 (antes do fix: +500, tela 875,20×375,20)
assert.ok(d06, 'linha 06/10 existe')
assert.equal(d06!.diff, 0, `diff 06/10 deve ser 0 (foi ${d06!.diff})`)
assert.equal(d06!.systemBalance, 875.2, `saldo sistema 06/10 = 875,20 (foi ${d06!.systemBalance})`)
assert.equal(d06!.bankBalance, 875.2, `saldo banco 06/10 = 875,20 (foi ${d06!.bankBalance})`)
// Critério 4 — desmembramento do dia 06/10 não lista a entrada de R$ 500
assert.equal(
  d06!.systemTxs.filter((t) => Number(t.amount) === 500).length,
  0,
  'nenhum lançamento de R$ 500 no dia 06/10',
)
assert.equal(d06!.systemOnlyTxs.length, 0, 'nada "só no sistema" em 06/10')

// Critério 2 — 13/10 segue batendo: entrada Pix + boleto, diferença 0
assert.ok(d13, 'linha 13/10 existe')
assert.equal(d13!.diff, 0, `diff 13/10 deve ser 0 (foi ${d13!.diff})`)
assert.equal(d13!.systemBalance, -129.39, 'saldo sistema 13/10 = −129,39')
assert.equal(d13!.bankBalance, -129.39, 'saldo banco 13/10 = −129,39')
assert.equal(
  d13!.systemTxs.filter((t) => Number(t.amount) === 500).length,
  1,
  'entrada de R$ 500 aparece no desmembramento do dia 13/10',
)
assert.equal(
  d13!.systemTxs.length,
  3,
  'três lançamentos do sistema em 13/10 (pix, espelho, boleto)',
)

// Fechamento do mês = saldo atual somado (consistência com o hook de saldo)
assert.equal(d13!.systemBalance, CURRENT_BALANCE, 'fechamento sistema = current_balance')
assert.equal(d13!.bankBalance, CURRENT_BALANCE, 'fechamento banco = current_balance')

// Regressão — transferência cujo par NÃO veio do OFX continua "só no sistema":
// gera diferença legítima de 100 nos dias ANTERIORES à data dela (assinatura do
// corte invertido) e zera a partir do dia 20/10.
const orphanMirror = { id: 'x1', date: '2026-10-20 12:00:00.000Z', amount: 100, type: 'Saída' }
const withOrphan = [...txs, orphanMirror]
const rows2 = buildDailyBalances({
  transactions: withOrphan,
  month: '2026-10',
  openingBalance: impliedOpeningBalance(withOrphan, [CURRENT_BALANCE]),
  bankOpeningBalance: impliedBankOpeningBalance(withOrphan, [CURRENT_BALANCE]),
})
const r2d06 = rows2.find((r) => r.day === '2026-10-06')!
const d20 = rows2.find((r) => r.day === '2026-10-20')!
assert.equal(r2d06.diff, 100, 'espelho sem par OFX gera diferença legítima antes da data')
assert.equal(d20.diff, 0, 'diferença zera na data da movimentação só-no-sistema')

// Regressão — CONTA ÚNICA (série sem a perna espelho, que é de outra conta):
// tudo é OFX → diferença zero em todos os dias.
const accountTxs = txs.filter((t) => t.id !== 'sqrxnxbk4kbwgps')
const rows3 = buildDailyBalances({
  transactions: accountTxs,
  month: '2026-10',
  openingBalance: impliedOpeningBalance(accountTxs, [CURRENT_BALANCE]),
  bankOpeningBalance: impliedBankOpeningBalance(accountTxs, [CURRENT_BALANCE]),
})
for (const r of rows3) assert.equal(r.diff, 0, `diff ${r.day} na conta única deve ser 0`)

console.log('OK — todos os cenários do fix "fantasma de R$ 500" passaram:')
console.log(
  '  06/10: diff 0, 875,20×875,20 (era 875,20×375,20) · 13/10: diff 0, Pix no dia certo ·',
)
console.log('  espelho sem par OFX continua sinalizado · conta única segue com diff 0')
