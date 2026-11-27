// Self-test: matching por valor próximo, nome e DATA na conciliação bancária.
// Cenário do usuário: crédito no banco de R$ 922,33 deve sugerir o título
// de R$ 1.073,13 (Lar de Crianças Sara e Burton Davis) — diferença de
// R$ 153,80 (desconto). Rodar com: pnpm dlx tsx src/lib/conciliation.selftest.ts
//
// O código de matching foi replicado aqui de forma independente para permitir
// a comparação (o original vive em src/services/conciliation.ts, que usa
// aliases de caminho que o tsx não resolve). Qualquer divergência de regra
// deve ser corrigida nos dois lugares.
import { brl } from './format'

interface SuggestionScore {
  title: { id: string; description: string; amount: number | string; due_date?: string }
  diff: number
  reason: 'exata' | 'nome' | 'valor'
  dateMatch: 'mesma_data' | 'proxima' | 'nenhuma'
  dateDiffDays: number | null
}

const MAX_VALUE_DIFF_RATIO = 0.3

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'ltda', 'me', 'eireli', 's', 'a'])

function nameTokens(name: string): string[] {
  return normalizeName(name)
    .split(' ')
    .filter((t) => t.length >= 3 && !STOP.has(t))
}

function descriptionMatchesName(description: string, name: string): boolean {
  const normDesc = normalizeName(description)
  const tokens = nameTokens(name)
  if (tokens.length === 0) return false
  const required = Math.min(tokens.length, Math.max(2, Math.ceil(tokens.length * 0.6)))
  const found = tokens.filter((t) => normDesc.includes(t)).length
  return found >= required
}

/** "2026-10-19 12:00:00.000Z" → "2026-10-19"; nunca lança. */
function dayKey(value: any): string {
  const day = String(value ?? '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''
}

/** Data relevante do título: recebimento/pagamento → vencimento. */
function titleDateOf(title: any): string {
  return String(title?.receipt_date ?? title?.payment_date ?? title?.due_date ?? '').slice(0, 10)
}

function daysBetween(a: string, b: string): number | null {
  if (!a || !b) return null
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  const da = new Date(ay, am - 1, ad).getTime()
  const db = new Date(by, bm - 1, bd).getTime()
  return Math.round(Math.abs(da - db) / 86_400_000)
}

function classifyDateMatch(titleDate: string, txDate: string) {
  if (!titleDate || !txDate) return { dateMatch: 'nenhuma' as const, dateDiffDays: null }
  const delta = daysBetween(titleDate, txDate)
  if (delta === 0) return { dateMatch: 'mesma_data' as const, dateDiffDays: 0 }
  if (delta !== null && delta <= 7) return { dateMatch: 'proxima' as const, dateDiffDays: delta }
  if (delta !== null && titleDate.slice(0, 7) === txDate.slice(0, 7))
    return { dateMatch: 'proxima' as const, dateDiffDays: delta }
  return { dateMatch: 'nenhuma' as const, dateDiffDays: delta }
}

function scoreCandidates(
  titles: any[],
  tx: { amount: number; description: string; date?: string },
): SuggestionScore[] {
  const tolerance = Math.max(tx.amount * MAX_VALUE_DIFF_RATIO, 1)
  const txDate = dayKey(tx.date)
  const out: SuggestionScore[] = []
  for (const title of titles) {
    if (title.status && title.status !== 'Pendente') continue
    const diff = Math.abs(Number(title.amount) - Number(tx.amount))
    const exact = diff < 0.005
    const partyName = title.expand?.customer_id?.name || title.expand?.supplier_id?.name || ''
    const nameMatch = partyName ? descriptionMatchesName(tx.description, partyName) : false
    if (!exact && !nameMatch && diff > tolerance) continue
    const reason: SuggestionScore['reason'] = exact ? 'exata' : nameMatch ? 'nome' : 'valor'
    const { dateMatch, dateDiffDays } = classifyDateMatch(titleDateOf(title), txDate)
    out.push({ title, diff, reason, dateMatch, dateDiffDays })
  }
  const rank = { exata: 0, nome: 1, valor: 2 } as const
  const dateRank = { mesma_data: 0, proxima: 1, nenhuma: 2 } as const
  return out.sort(
    (a, b) =>
      dateRank[a.dateMatch] - dateRank[b.dateMatch] ||
      rank[a.reason] - rank[b.reason] ||
      a.diff - b.diff,
  )
}

let failures = 0
function assert(cond: boolean, label: string) {
  if (cond) {
    console.log('  OK  ' + label)
  } else {
    failures++
    console.error('  FAIL ' + label)
  }
}

// ------- Caso do usuário (agora COM data na movimentação e nos títulos) -------
const larTitle = {
  id: 'rec_lar_107313',
  description: 'Mensalidade Lar de Crianças Sara e Burton Davis - Fev/2026',
  amount: 1073.13,
  status: 'Pendente',
  due_date: '2026-01-19',
  expand: { customer_id: { name: 'Lar de Crianças Sara e Burton Davis' } },
}
const outrosRecebiveis = [
  larTitle,
  {
    id: 'rec_2',
    description: 'Consulta contábil - João Silva',
    amount: 922.33,
    status: 'Pendente',
    due_date: '2026-01-19',
    expand: { customer_id: { name: 'João Silva' } },
  },
  { id: 'rec_3', description: 'Aluguel galpão', amount: 4500, status: 'Pendente' },
  {
    id: 'rec_4',
    description: 'Mensalidade Cliente X',
    amount: 1200,
    status: 'Pendente',
    expand: { customer_id: { name: 'Cliente X' } },
  },
]

const tx = {
  id: 'bt_92233',
  description: 'Pix recebido Lar de Crianças Sara e Burton Davis',
  amount: 922.33,
  type: 'Entrada',
  date: '2026-01-19 12:00:00.000Z',
}

console.log('Cenário do usuário: crédito 922,33 x título 1.073,13 (Lar de Crianças), 19/01/2026')
const sug = scoreCandidates(outrosRecebiveis, tx)
console.log(
  sug
    .map(
      (s, i) =>
        `  ${i + 1}. ${s.title.description} ${brl(Number(s.title.amount))} dif ${brl(s.diff)} razão ${s.reason} data ${s.dateMatch}`,
    )
    .join('\n'),
)

assert(sug.length > 0, 'gera sugestões para 922,33')
assert(
  sug.some((s) => s.title.id === 'rec_lar_107313'),
  'título de 1.073,13 (Lar de Crianças) aparece como sugestão',
)
assert(
  sug[0]?.title.id === 'rec_lar_107313' && sug[0]?.dateMatch === 'mesma_data',
  'título com MESMA data fica em 1º lugar (sugestão forte) mesmo sem valor exato',
)
assert(
  sug.some((s) => s.title.id === 'rec_2' && s.reason === 'exata' && s.dateMatch === 'mesma_data'),
  'título de valor exato (922,33) também com mesma data',
)
const lar = sug.find((s) => s.title.id === 'rec_lar_107313')!
assert(Math.abs(lar.diff - 153.8) < 0.005, 'diferença calculada = 153,80 (desconto)')
assert(lar.reason === 'valor', 'razão do Lar de Crianças = valor próximo')

// ------- Mesma data SEM valor próximo e SEM nome: ainda sugere forte -------
console.log('\nMesma data com valor distante (> 30%) e sem nome na descrição')
const txName = {
  id: 'bt_nome',
  description: 'Pix recebido Lar de Crianças Sara e Burton Davis',
  amount: 500,
  type: 'Entrada',
  date: '2026-01-19 12:00:00.000Z',
}
const sugName = scoreCandidates(outrosRecebiveis, txName)
const larByName = sugName.find((s) => s.title.id === 'rec_lar_107313')
assert(!!larByName && larByName.reason === 'nome', 'sugere por nome mesmo com valor distante')
const larSameDate = sugName.find((s) => s.title.id === 'rec_2')
assert(
  !!larSameDate && larSameDate.dateMatch === 'mesma_data',
  'critério de data aditivo: mesma data marcada mesmo com valor distante',
)

// ------- Data próxima (até 7 dias / mesmo mês) = sugestão fraca -------
console.log('\nData próxima (5 dias depois) = sugestão fraca, não forte')
const txNext = {
  id: 'bt_next',
  description: 'Aluguel galpão janeiro',
  amount: 4500,
  type: 'Saída',
  date: '2026-01-24 12:00:00.000Z',
}
const sugNext = scoreCandidates(
  [
    {
      id: 'rec_3b',
      description: 'Aluguel galpão',
      amount: 4500,
      status: 'Pendente',
      due_date: '2026-01-19',
    },
  ],
  txNext,
)
assert(
  sugNext[0]?.dateMatch === 'proxima' && sugNext[0]?.dateDiffDays === 5,
  '5 dias de diferença = dateMatch "proxima" com dateDiffDays 5',
)

// ------- Data muito distante = nenhuma -------
console.log('\nData muito distante (meses) = nenhuma')
const txFar = {
  id: 'bt_far',
  description: 'Tarifa bancária',
  amount: 80,
  type: 'Saída',
  date: '2026-03-10 12:00:00.000Z',
}
const sugFar = scoreCandidates(
  [
    {
      id: 'pay_9',
      description: 'Tarifa bancária',
      amount: 80,
      status: 'Pendente',
      due_date: '2026-01-15',
    },
  ],
  txFar,
)
assert(sugFar.length === 0 || sugFar[0]?.dateMatch === 'nenhuma', 'data de meses atrás = nenhuma')

// ------- Sem data na movimentação: não lança, dateMatch nenhuma -------
console.log('\nSem data na movimentação (legado) — não deve lançar exceção')
const noDate = scoreCandidates(outrosRecebiveis, {
  id: 'bt_nodate',
  description: 'Pix recebido Lar de Crianças Sara e Burton Davis',
  amount: 922.33,
  type: 'Entrada',
})
assert(noDate.length > 0, 'sem data na movimentação ainda gera sugestões')
assert(
  noDate.every((s) => s.dateMatch === 'nenhuma' && s.dateDiffDays === null),
  'sem data → dateMatch "nenhuma" para todos',
)

// ------- Débito (análogo): movimentação de saída com valor diferente -------
console.log('\nDébito: saída 612,50 x título a pagar 600,00 (juros/tarifa — banco cobrou a mais)')
const payableTx = {
  id: 'bt_61250',
  description: 'Pagamento boleto Fornecedor Alpha',
  amount: 612.5,
  type: 'Saída',
  date: '2026-01-20 12:00:00.000Z',
}
const payables = [
  {
    id: 'pay_1',
    description: 'Fornecedor Alpha - NF 123',
    amount: 600,
    status: 'Pendente',
    due_date: '2026-01-19',
    expand: { supplier_id: { name: 'Fornecedor Alpha' } },
  },
  { id: 'pay_2', description: 'Energia elétrica', amount: 300, status: 'Pendente' },
]
const sugP = scoreCandidates(payables, payableTx)
console.log(
  sugP
    .map(
      (s, i) =>
        `  ${i + 1}. ${s.title.description} ${brl(Number(s.title.amount))} dif ${brl(s.diff)} razão ${s.reason} data ${s.dateMatch}`,
    )
    .join('\n'),
)
assert(
  sugP.some((s) => s.title.id === 'pay_1'),
  'título a pagar de 600,00 sugerido para saída de 612,50',
)
const pay1 = sugP.find((s) => s.title.id === 'pay_1')!
assert(Math.abs(pay1.diff - 12.5) < 0.005, 'diferença = 12,50 (acréscimo)')
assert(pay1.dateMatch === 'proxima', 'vencimento 1 dia antes = data próxima (fraca)')

// ------- Tolerância: valor fora de 30% e sem nome -> não sugere -------
console.log('\nSem critério atendido -> sem sugestão')
const txFarVal = {
  id: 'bt_far2',
  description: 'Tarifa bancária',
  amount: 80,
  type: 'Saída',
  date: '2026-01-19 12:00:00.000Z',
}
const sugFarVal = scoreCandidates(payables, txFarVal)
assert(sugFarVal.length === 0, 'não sugere quando não há valor próximo nem nome')

// ------- Direction do ajuste: desconto quando banco < título (receita) -------
console.log('\nDireção do ajuste')
type Dir = 'desconto' | 'acrescimo'
function ajusteDirection(txAmount: number, titleAmount: number, isPayable: boolean): Dir {
  const bancoMenor = txAmount < titleAmount
  if (isPayable) return bancoMenor ? 'acrescimo' : 'desconto'
  return bancoMenor ? 'desconto' : 'acrescimo'
}
assert(ajusteDirection(922.33, 1073.13, false) === 'desconto', 'receita com banco menor = desconto')
assert(
  ajusteDirection(612.5, 600, true) === 'acrescimo',
  'despesa com banco maior = acréscimo (juros/tarifa)',
)

console.log(failures === 0 ? '\nSELF-TEST OK' : `\nSELF-TEST FALHOU (${failures})`)
process.exit(failures === 0 ? 0 : 1)
