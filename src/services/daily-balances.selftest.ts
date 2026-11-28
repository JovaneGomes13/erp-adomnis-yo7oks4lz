// Self-test standalone: série diária da Comparação de saldos. Rodar com:
//   pnpm dlx tsx src/services/daily-balances.selftest.ts
// (caminhos relativos — sem aliases '@/'); também roda DENTRO do bundle do
// Vite (importado por main.tsx apenas sob VITE_SELFTEST=1; veja main.tsx).
//
// CENÁRIO REAL out/2026 (conta Nubank egf0u0nm7hi1z6c):
// - 06/10: Pix saído de R$ 38,99 (ofx_id) — deve fechar diff R$ 0,00 (não −500)
// - 13/10: Pix recebido de R$ 500 (ofx_id, par sqrxnxbk4kbwgps) + a perna
//   espelho de SAÍDA de R$ 500 na conta "Empréstimo - Sócio" (transfer_pair_id
//   apontando para o Pix, SEM ofx_id, criada pelo hook). A espelho NÃO existe
//   no OFX da conta: com a regra correta ela fica "só no sistema" e o Pix
//   aparece UMA vez no lado banco, com diff R$ 0,00 na visão da conta Nubank.

import {
  buildDailyBalances,
  impliedBankOpeningBalance,
  impliedOpeningBalance,
  isBankSide,
  ofxSideIds,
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

// ---------- 1. Regra do lado BANCO (isBankSide) ----------

// Espelho de transferência criada pelo hook: transfer_pair_id, SEM ofx_id —
// não existe no extrato OFX da conta.
const espelho = {
  id: 'sqrxnxbk4kbwgps',
  amount: 500,
  type: 'Saída',
  transfer_pair_id: 'sc0fqaqwnc5g1mt',
  ofx_id: '',
}
// Perna real do OFX (o Pix recebido na conta com extrato importado).
const pixOfx = {
  id: 'sc0fqaqwnc5g1mt',
  amount: 500,
  type: 'Entrada',
  ofx_id: '6acec239-387b-4f9d-b444-c6a87779f2be',
  transfer_pair_id: 'sqrxnxbk4kbwgps',
}
// Movimentação livre legítima (critério seguro: tem ofx_id OU transfer_pair_id).
const movimentacaoLivre = {
  id: 'r292mxbwx9vromx',
  amount: 101.59,
  type: 'Saída',
  ofx_id: '6ad60e74-7b78-4ea9-9dc2-8b7d32da2907',
}
// Transferência manual do usuário sem vínculo com extrato: legítima "só sistema".
const transferenciaManual = {
  id: 'tmanual',
  amount: 250,
  type: 'Entrada',
  transfer_pair_id: 'outra_perna',
}

const ALL = [pixOfx, espelho, movimentacaoLivre, transferenciaManual]
const ofxIds = ofxSideIds(ALL)

check('perna com ofx_id é lado banco', isBankSide(pixOfx, ofxIds))
check('espelho de transferência (sem ofx_id) NÃO é lado banco', !isBankSide(espelho, ofxIds))
check('movimentação livre com ofx_id é lado banco', isBankSide(movimentacaoLivre, ofxIds))
check('transferência manual sem ofx_id não é lado banco', !isBankSide(transferenciaManual, ofxIds))
check('sem transações, ofxSideIds vazio', ofxSideIds([]).size === 0)
check('null/undefined seguros', !isBankSide(null as any) && !isBankSide(undefined as any))

// ---------- 2. Abertura implícita do BANCO (fonte real do −500 em 06/10) ----------
//
// Nubank: 2.000 + 500 (Pix) = 2.500. Empréstimo - Sócio: 0 − 500 = −500.
// Com a regra antiga a espelho entrava no bankNet → abertura do banco 500
// abaixo → TODOS os dias antes de 13/10 mostravam diferença fantasma de −500.

const allLegs = [
  { ...pixOfx, bank_account_id: 'egf0u0nm7hi1z6c', date: '2026-10-13 12:00:00.000Z' },
  { ...espelho, bank_account_id: 'rowi2auwcqsw7a3', date: '2026-10-13 12:00:00.000Z' },
]
check(
  'abertura do banco ignora a espelho (2.500 + −500 − 500 = 1.500)',
  impliedBankOpeningBalance(allLegs, [2500, -500]) === 1500,
  String(impliedBankOpeningBalance(allLegs, [2500, -500])),
)
check(
  'abertura do sistema soma as duas pernas (2.500 + −500 − 0 = 2.000)',
  impliedOpeningBalance(allLegs, [2500, -500]) === 2000,
  String(impliedOpeningBalance(allLegs, [2500, -500])),
)

// ---------- 3. Visão da conta NUBANK (caso do usuário) ----------
//
// Só as movimentações da Nubank entram no dataset (a espelho é da outra conta).
// Sistema e banco acumulam exatamente os mesmos lançamentos → diff 0 em todos
// os dias, e o Pix de R$ 500 aparece UMA vez no lado banco.

const outTxsNubank = [
  {
    id: 'lt4ry9jc1kgawz1',
    bank_account_id: 'egf0u0nm7hi1z6c',
    date: '2026-10-06 12:00:00.000Z',
    amount: 38.99,
    type: 'Saída',
    ofx_id: '6ac4fa50-ece7-43e2-85ea-b6611a2e338e',
    description: 'Pix enviado - Rebeca',
  },
  { ...pixOfx, bank_account_id: 'egf0u0nm7hi1z6c', date: '2026-10-13 12:00:00.000Z' },
]

const rowsNubank = buildDailyBalances({
  transactions: outTxsNubank,
  month: '2026-10',
  openingBalance: 2000,
  bankOpeningBalance: 2000,
})

const d06 = rowsNubank.find((r) => r.day === '2026-10-06')!
const d13 = rowsNubank.find((r) => r.day === '2026-10-13')!

check('dia 06/10 existe na série', !!d06, 'linha ausente')
check(
  '06/10: diff R$ 0,00 (sem o fantasma de 500)',
  d06.diff === 0 && d06.systemBalance === 1961.01 && d06.bankBalance === 1961.01,
  `sys ${d06.systemBalance} · banco ${d06.bankBalance} · diff ${d06.diff}`,
)
check('dia 13/10 existe na série', !!d13, 'linha ausente')
check('13/10: diff R$ 0,00', d13.diff === 0, `diff ${d13.diff}`)
check(
  '13/10: Pix entra UMA vez no lado banco (sem a espelho)',
  d13.bankTxs.filter((t: any) => t.amount === 500).length === 1,
  `bankTxs com 500: ${d13.bankTxs.filter((t: any) => t.amount === 500).length}`,
)
check(
  '13/10: nenhum "só no sistema" no dia (a espelho é da outra conta)',
  d13.systemOnlyTxs.length === 0,
  String(d13.systemOnlyTxs.length),
)

// ---------- 4. Visão "Todas as contas" ----------
//
// As DUAS pernas entram no dataset. O banco (OFX Nubank) não tem a espelho;
// o sistema tem as duas. O diff do dia 13/10 é −500 — exatamente o empréstimo
// do sócio lançado só no sistema, exibido UMA vez e classificado corretamente.

const rowsAll = buildDailyBalances({
  transactions: allLegs,
  month: '2026-10',
  openingBalance: 2000,
  bankOpeningBalance: 2000,
})
const all13 = rowsAll.find((r) => r.day === '2026-10-13')!
check(
  '"Todas as contas" 13/10: uma só linha de R$ 500 no banco (Pix real)',
  all13.bankTxs.filter((t: any) => t.amount === 500).length === 1,
  `${all13.bankTxs.filter((t: any) => t.amount === 500).length}`,
)
check(
  '"Todas as contas" 13/10: diff = −500 (empréstimo só no sistema, esperado)',
  all13.diff === -500,
  String(all13.diff),
)
check(
  '"Todas as contas" 13/10: espelho em systemOnlyTxs, fora de ofxOnlyTxs',
  all13.systemOnlyTxs.some((t: any) => t.id === 'sqrxnxbk4kbwgps') &&
    !all13.ofxOnlyTxs.some((t: any) => t.id === 'sqrxnxbk4kbwgps'),
)
// 06/10 não tem lançamento no dataset de duas pernas — a regra da abertura
// implícita (seção 2) é a que prova que o dia NÃO fabrica −500 na conta única.
const all06 = rowsAll.find((r) => r.day === '2026-10-06')
check(
  '06/10 não vira linha quando não há lançamento nele (dataset de duas pernas)',
  all06 === undefined,
)
check(
  '13/10: dayDiffDelta = +500 (convenção existente: Δ(banco−sistema); a variação do dia é o empréstimo, não duplicação)',
  all13.dayDiffDelta === 500,
  String(all13.dayDiffDelta),
)

// ---------- 5. Regressão: âncora de extrato (R$ 0,10 de jan/2026) ----------

// Caso do usuário: extrato 1.484,34, movimentações do banco até a âncora somam 1.484,24
const txsAte31 = [
  { id: 't1', amount: 1000, type: 'Entrada', ofx_id: 'f1' },
  { id: 't2', amount: 500, type: 'Entrada', ofx_id: 'f2' },
  { id: 't3', amount: 15.76, type: 'Saída', ofx_id: 'f3' },
]
check(
  'delta = 0,10 (rendimento só no banco, jan/2026: 1.484,34 − 1.484,24)',
  untrackedBankDeltaOf({ balance: 1484.34, date: '2026-01-31' }, txsAte31) === 0.1,
)

// Bateu exatamente → 0 (não inventa causa)
check(
  'delta = 0 quando extrato == movimentações',
  untrackedBankDeltaOf({ balance: 1484.24, date: '2026-01-31' }, txsAte31) === 0,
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

// ---------- 6. Série jan/2026 com âncora (regressão completa) ----------

const janTxs = [
  {
    id: 'a1',
    date: '2026-01-05 12:00:00.000Z',
    amount: 1000,
    type: 'Entrada',
    ofx_id: 'f1',
    bank_account_id: 'acc_nubank',
  },
  {
    id: 'a2',
    date: '2026-01-10 12:00:00.000Z',
    amount: 500,
    type: 'Entrada',
    ofx_id: 'f2',
    bank_account_id: 'acc_nubank',
  },
  {
    id: 'a3',
    date: '2026-01-30 12:00:00.000Z',
    amount: 15.76,
    type: 'Saída',
    ofx_id: 'f3',
    bank_account_id: 'acc_nubank',
  },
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
check('30/01: âncora ainda não venceu → delta 0', d30.untrackedBankDelta === 0)

// Com movimentação no próprio dia da âncora: delta = extrato − líquido do banco
const janRows31 = buildDailyBalances({
  transactions: [
    ...janTxs,
    {
      id: 'a4',
      date: '2026-01-31 12:00:00.000Z',
      amount: 200,
      type: 'Saída',
      ofx_id: 'f4',
      bank_account_id: 'acc_nubank',
    },
  ],
  month: '2026-01',
  openingBalance: 0,
  bankOpeningBalance: 0,
  balanceAnchors: anchors,
})
const d31 = janRows31.find((r) => r.day === '2026-01-31')!
check('31/01 existe como linha', !!d31)
check(
  '31/01: delta apurado = 200,10 (1.484,34 − 1.284,24)',
  d31.untrackedBankDelta === 200.1,
  String(d31.untrackedBankDelta),
)
check('31/01: adjustedDiff = diff + delta', d31.adjustedDiff === 200.1)

// Sem âncora → adjustedDiff = diff (regressão)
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

if (failures > 0) {
  console.error(`\n${failures} teste(s) falharam`)
} else {
  console.log('\nTodos os testes da série diária passaram')
}
