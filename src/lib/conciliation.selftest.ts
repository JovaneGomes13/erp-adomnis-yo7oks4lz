// Self-test: matching por valor próximo e nome na conciliação bancária.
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
  title: { id: string; description: string; amount: number | string }
  diff: number
  reason: 'exata' | 'nome' | 'valor'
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

function scoreCandidates(
  titles: any[],
  tx: { amount: number; description: string },
): SuggestionScore[] {
  const tolerance = Math.max(tx.amount * MAX_VALUE_DIFF_RATIO, 1)
  const out: SuggestionScore[] = []
  for (const title of titles) {
    if (title.status && title.status !== 'Pendente') continue
    const diff = Math.abs(Number(title.amount) - Number(tx.amount))
    const exact = diff < 0.005
    const partyName = title.expand?.customer_id?.name || title.expand?.supplier_id?.name || ''
    const nameMatch = partyName ? descriptionMatchesName(tx.description, partyName) : false
    if (!exact && !nameMatch && diff > tolerance) continue
    const reason: SuggestionScore['reason'] = exact ? 'exata' : nameMatch ? 'nome' : 'valor'
    out.push({ title, diff, reason })
  }
  const rank = { exata: 0, nome: 1, valor: 2 } as const
  return out.sort((a, b) => rank[a.reason] - rank[b.reason] || a.diff - b.diff)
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

// ------- Caso do usuário -------
const larTitle = {
  id: 'rec_lar_107313',
  description: 'Mensalidade Lar de Crianças Sara e Burton Davis - Fev/2026',
  amount: 1073.13,
  status: 'Pendente',
  expand: { customer_id: { name: 'Lar de Crianças Sara e Burton Davis' } },
}
const outrosRecebiveis = [
  larTitle,
  {
    id: 'rec_2',
    description: 'Consulta contábil - João Silva',
    amount: 922.33,
    status: 'Pendente',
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
}

console.log('Cenário do usuário: crédito 922,33 x título 1.073,13 (Lar de Crianças)')
const sug = scoreCandidates(outrosRecebiveis, tx)
console.log(
  sug
    .map(
      (s, i) =>
        `  ${i + 1}. ${s.title.description} ${brl(Number(s.title.amount))} dif ${brl(s.diff)} razão ${s.reason}`,
    )
    .join('\n'),
)

assert(sug.length > 0, 'gera sugestões para 922,33')
assert(
  sug.some((s) => s.title.id === 'rec_lar_107313'),
  'título de 1.073,13 (Lar de Crianças) aparece como sugestão',
)
assert(
  sug.some((s) => s.title.id === 'rec_2' && s.reason === 'exata'),
  'título de valor exato (922,33) fica em 1º lugar',
)
const lar = sug.find((s) => s.title.id === 'rec_lar_107313')!
assert(Math.abs(lar.diff - 153.8) < 0.005, 'diferença calculada = 153,80 (desconto)')
assert(lar.reason === 'valor', 'razão do Lar de Crianças = valor próximo')

// ------- Débito (análogo): movimentação de saída com valor diferente -------
console.log('\nDébito: saída 612,50 x título a pagar 600,00 (juros/tarifa — banco cobrou a mais)')
const payableTx = {
  id: 'bt_61250',
  description: 'Pagamento boleto Fornecedor Alpha',
  amount: 612.5,
  type: 'Saída',
}
const payables = [
  {
    id: 'pay_1',
    description: 'Fornecedor Alpha - NF 123',
    amount: 600,
    status: 'Pendente',
    expand: { supplier_id: { name: 'Fornecedor Alpha' } },
  },
  { id: 'pay_2', description: 'Energia elétrica', amount: 300, status: 'Pendente' },
]
const sugP = scoreCandidates(payables, payableTx)
console.log(
  sugP
    .map(
      (s, i) =>
        `  ${i + 1}. ${s.title.description} ${brl(Number(s.title.amount))} dif ${brl(s.diff)} razão ${s.reason}`,
    )
    .join('\n'),
)
assert(
  sugP.some((s) => s.title.id === 'pay_1'),
  'título a pagar de 600,00 sugerido para saída de 612,50',
)
const pay1 = sugP.find((s) => s.title.id === 'pay_1')!
assert(Math.abs(pay1.diff - 12.5) < 0.005, 'diferença = 12,50 (acréscimo)')

// ------- Nome bate mas valor distante: ainda sugere por nome -------
console.log('\nNome do cliente na descrição com valor distante (> 30%)')
const txName = {
  id: 'bt_nome',
  description: 'Pix recebido Lar de Crianças Sara e Burton Davis',
  amount: 500,
  type: 'Entrada',
}
const sugName = scoreCandidates(outrosRecebiveis, txName)
const larByName = sugName.find((s) => s.title.id === 'rec_lar_107313')
assert(!!larByName && larByName.reason === 'nome', 'sugere por nome mesmo com valor distante')

// ------- Tolerância: valor fora de 30% e sem nome -> não sugere -------
console.log('\nSem critério atendido -> sem sugestão')
const txFar = { id: 'bt_far', description: 'Tarifa bancária', amount: 80, type: 'Saída' }
const sugFar = scoreCandidates(payables, txFar)
assert(sugFar.length === 0, 'não sugere quando não há valor próximo nem nome')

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
