// Self-test standalone de untrackedBankDeltaOf + âncoras de extrato (migração
// 0049) na série diária. Rodar com: pnpm dlx tsx src/services/daily-balances.selftest.ts
// (caminhos relativos — sem aliases '@/'), roda DENTRO do bundle do Vite
// (importado por main.tsx apenas sob VITE_SELFTEST=1; veja main.tsx).
//
// Cenário: a diferença de R$ 0,10 de jan/2026 (sistema 1.484,24 × extrato
// 1.484,34) — causada por rendimento creditado pelo banco que o OFX não traz
// como transação, apurado pela âncora do saldo oficial do extrato.

import {
  buildDailyBalances,
  untrackedBankDeltaOf,
  type AccountBalanceAnchor,
} from './daily-balances'

let failures = 0
function check(name: string, cond: boolean, extra?: string) {
  if (cond) {
    console.log(`ok - ${name}`)
  } else {
    failures++
    console.error(`FALHOU - ${name}${extra ? ` (${extra})` : ''}`)
  }
}

// ---------- 1. untrackedBankDeltaOf — semântica e segurança ----------

// Caso do usuário: extrato 1.484,34, movimentações do banco até a âncora somam 1.484,24
const txsAte31 = [
  { id: 't1', amount: 1000, type: 'Entrada', ofx_id: 'f1' },
  { id: 't2', amount: 500, type: 'Entrada', ofx_id: 'f2' },
  { id: 't3', amount: 15.9, type: 'Saída', ofx_id: 'f3' },
]
check(
  'delta = 0,10 (rendimento só no banco, jan/2026)',
  untrackedBankDeltaOf({ balance: 1484.34, date: '2026-01-31' }, txsAte31) === 0.1,
)

// Bateu exatamente → 0 (não inventa causa)
check(
  'delta = 0 quando extrato == movimentações',
  untrackedBankDeltaOf({ balance: 1484.1, date: '2026-01-31' }, txsAte31) === 0,
)

// Sem âncora (campo vazio/undefined) → 0, nunca lança
check('sem âncora → 0', untrackedBankDeltaOf(null, txsAte31) === 0)
check('âncora undefined → 0', untrackedBankDeltaOf(undefined, txsAte31) === 0)
check('âncora sem balance → 0', untrackedBankDeltaOf({} as any, txsAte31) === 0)
check(
  'balance NaN → 0',
  untrackedBankDeltaOf({ balance: NaN, date: '2026-01-31' } as any, txsAte31) === 0,
)
check(
  'balance string numérica → calcula',
  untrackedBankDeltaOf({ balance: '1484.34' } as any, txsAte31) === 0.1,
)

// bankTxs ausente/inválido → 0, nunca lança
check('bankTxs null → 0', untrackedBankDeltaOf({ balance: 100, date: 'x' }, null) === 0)
check('bankTxs undefined → 0', untrackedBankDeltaOf({ balance: 100, date: 'x' }, undefined) === 0)
check('bankTxs não-array → 0', untrackedBankDeltaOf({ balance: 100, date: 'x' }, 'x' as any) === 0)
check(
  'txs com amount inválido não quebram',
  untrackedBankDeltaOf({ balance: 100, date: 'x' }, [{ amount: NaN }, null]) === 100,
)

// Extrato MENOR que movimentações → delta negativo (tarifa/juros debitados)
check(
  'delta negativo (extrato < soma)',
  untrackedBankDeltaOf({ balance: 100, date: 'x' }, [
    { amount: 150, type: 'Entrada', ofx_id: 'f' },
  ]) === -50,
)

// ---------- 2. buildDailyBalances COM âncora — série de jan/2026 ----------

// Série sintética jan/2026: sistema e banco batem até 30/01 (1.484,24), âncora
// do extrato em 31/01 com 1.484,34 → a diferença de 0,10 nasce na DATA DA ÂNCORA.
const janTxs = [
  { id: 'a1', date: '2026-01-05 12:00:00.000Z', amount: 1000, type: 'Entrada', ofx_id: 'f1' },
  { id: 'a2', date: '2026-01-10 12:00:00.000Z', amount: 500, type: 'Entrada', ofx_id: 'f2' },
  { id: 'a3', date: '2026-01-30 12:00:00.000Z', amount: 15.9, type: 'Saída', ofx_id: 'f3' },
]
const anchors: AccountBalanceAnchor[] = [
  { accountId: 'acc_nubank', anchor: { balance: 1484.34, date: '2026-01-31' } },
]
const janRows = buildDailyBalances({
  transactions: janTxs,
  month: '2026-01',
  openingBalance: 0,
  bankOpeningBalance: 0,
  balanceAnchors: anchors,
})
const d30 = janRows.find((r) => r.day === '2026-01-30')!
check('série de jan/2026 fecha em 30/01 (último dia com movimentação)', !!d30)
check(
  '30/01: sistema = banco = 1.484,24, diff 0',
  d30.systemBalance === 1484.24 && d30.bankBalance === 1484.24 && d30.diff === 0,
  `sys ${d30.systemBalance} · banco ${d30.bankBalance} · diff ${d30.diff}`,
)
check(
  '30/01: âncora ainda não venceu → delta 0',
  d30.untrackedBankDelta === 0,
  String(d30.untrackedBankDelta),
)

// Dia 31/01: sem movimentação não há linha; com lançamento em 31/01 (o banco
// pode movimentar no próprio dia da âncora) o delta apurado aparece:
const janTxsCom31 = [
  ...janTxs,
  { id: 'a4', date: '2026-01-31 12:00:00.000Z', amount: 200, type: 'Saída', ofx_id: 'f4' },
]
const janRows31 = buildDailyBalances({
  transactions: janTxsCom31,
  month: '2026-01',
  openingBalance: 0,
  bankOpeningBalance: 0,
  balanceAnchors: anchors,
})
const d31 = janRows31.find((r) => r.day === '2026-01-31')!
check('31/01 existe como linha', !!d31)
check('31/01: delta apurado = 0,10', d31.untrackedBankDelta === 0.1, String(d31.untrackedBankDelta))
check(
  '31/01: adjustedDiff = diff + delta',
  d31.adjustedDiff === 0.1,
  `diff ${d31.diff} · adjusted ${d31.adjustedDiff}`,
)

// ---------- 3. Sem âncora → série igual à anterior (regressão) ----------
const janRowsSemAncora = buildDailyBalances({
  transactions: janTxs,
  month: '2026-01',
  openingBalance: 0,
  bankOpeningBalance: 0,
})
for (const r of janRowsSemAncora) {
  check(
    `sem âncora: ${r.day} delta 0 e adjustedDiff = diff`,
    r.untrackedBankDelta === 0 && r.adjustedDiff === r.diff,
  )
}

// ---------- 4. Múltiplas contas / âncora de conta sem movimentações ----------
const multiAnchors: AccountBalanceAnchor[] = [
  { accountId: 'acc_nubank', anchor: { balance: 1484.34, date: '2026-01-31' } },
  { accountId: 'acc_outra', anchor: { balance: 999, date: '2026-01-31' } },
]
const janRowsMulti = buildDailyBalances({
  transactions: janTxs,
  month: '2026-01',
  openingBalance: 0,
  bankOpeningBalance: 0,
  balanceAnchors: multiAnchors,
})
const m31 = janRowsMulti.find((r) => r.day === '2026-01-31')!
// acc_outra não tem movimentações → seu delta seria 999 (saldo cheio); o design
// aceita: âncora de conta sem extrato importado NÃO deve entrar na lista (o
// chamador filtra por contas com saldo gravado).
check(
  'múltiplas âncoras: delta = 0,10 + 999 (âncora de conta sem txs conta tudo)',
  m31.untrackedBankDelta === 999.1,
  String(m31.untrackedBankDelta),
)

if (failures > 0) {
  console.error(`\n${failures} teste(s) falharam`)
} else {
  console.log('\nTodos os testes de untrackedBankDeltaOf + âncoras passaram')
}
