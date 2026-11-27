/**
 * Self-test de period-filter.ts e do critério de DATA em scoreCandidates
 * (roda com: pnpm dlx tsx src/services/period-filter.selftest.ts)
 * Valida os intervalos dos atalhos, o filtro por dia e o ranking por data.
 * Nenhum acesso a rede ou banco — só funções puras.
 */
import {
  PERIOD_PRESETS,
  presetRange,
  dayInRange,
  isAllTime,
  shiftRangeMonth,
  rangeLabel,
  titleDateOf,
} from './period-filter'
import { scoreCandidates } from './conciliation'

let failures = 0
function check(name: string, cond: boolean, extra?: string) {
  if (cond) {
    console.log(`ok - ${name}`)
  } else {
    failures++
    console.error(`FALHOU - ${name}${extra ? ` (${extra})` : ''}`)
  }
}

// Data de referência fixa: quarta-feira 22/10/2026
const REF = '2026-10-22'

// 1. presets existem e cobrem os 7 atalhos do Conta Azul
check('7 atalhos definidos', PERIOD_PRESETS.length === 7)
check(
  'labels do Conta Azul',
  PERIOD_PRESETS.map((p) => p.label).join('|') ===
    'Hoje|Esta semana|Este mês|Este ano|Últimos 30 dias|Últimos 12 meses|Todo o período',
)

// 2. intervalos
check(
  'hoje = próprio dia',
  JSON.stringify(presetRange('hoje', REF)) === '{"from":"2026-10-22","to":"2026-10-22"}',
)
const week = presetRange('esta_semana', REF)
check(
  'esta semana começa no domingo 18/10',
  week.from === '2026-10-18' && week.to === '2026-10-22',
  JSON.stringify(week),
)
const mes = presetRange('este_mes', REF)
check('este mês = 01/10 até hoje', mes.from === '2026-10-01' && mes.to === '2026-10-22')
const ano = presetRange('este_ano', REF)
check('este ano = 01/01 até hoje', ano.from === '2026-01-01' && ano.to === '2026-10-22')
const d30 = presetRange('ultimos_30', REF)
check('últimos 30 dias = 23/09 até hoje', d30.from === '2026-09-23' && d30.to === '2026-10-22')
const m12 = presetRange('ultimos_12_meses', REF)
check(
  'últimos 12 meses = 23/10/2025 até hoje',
  m12.from === '2025-10-23' && m12.to === '2026-10-22',
  JSON.stringify(m12),
)
check('todo o período = null/null', isAllTime(presetRange('todo_periodo', REF)))

// 3. dayInRange (extremos inclusivos)
const range: any = { from: '2026-10-16', to: '2026-10-22' }
check('dentro do intervalo', dayInRange('2026-10-16', range) && dayInRange('2026-10-22', range))
check('fora do intervalo', !dayInRange('2026-10-15', range) && !dayInRange('2026-10-23', range))
check('data inválida fora', !dayInRange('', range) && !dayInRange('banana', range))
check(
  'range aberto só p/ frente',
  dayInRange('2030-01-01', { from: '2026-10-16', to: null }) === true &&
    dayInRange('2026-01-01', { from: '2026-10-16', to: null }) === false,
)
check(
  'range aberto só p/ trás',
  dayInRange('2026-01-01', { from: null, to: '2026-10-22' }) === true &&
    dayInRange('2030-01-01', { from: null, to: '2026-10-22' }) === false,
)

// 4. shiftRangeMonth — preserva o dia das pontas
const shifted = shiftRangeMonth(range, -1)
check(
  'shift -1 mês: 16/09→22/09',
  shifted.from === '2026-09-16' && shifted.to === '2026-09-22',
  JSON.stringify(shifted),
)
const shiftedFwd = shiftRangeMonth({ from: '2026-01-31', to: '2026-03-31' }, 1)
check(
  'shift +1 mês: 28/02→30/04',
  shiftedFwd.from === '2026-02-28' && shiftedFwd.to === '2026-04-30',
  JSON.stringify(shiftedFwd),
)

// 5. rangeLabel
check('label com as duas pontas', rangeLabel(range) === '16/10/2026 até 22/10/2026')
check('label todo o período', rangeLabel({ from: null, to: null }) === 'Todo o período')

// 6. titleDateOf — receipt_date primeiro, due_date como fallback
check(
  'titleDateOf usa receipt_date',
  titleDateOf({ receipt_date: '2026-10-19 12:00:00.000Z', due_date: '2026-10-01' }) ===
    '2026-10-19',
)
check('titleDateOf cai para due_date', titleDateOf({ due_date: '2026-10-22' }) === '2026-10-22')
check('titleDateOf vazio', titleDateOf({}) === '')

// 7. scoreCandidates — critério de DATA (soma com valor/nome, não substitui)
const tx = {
  amount: 1091.2,
  description: 'Transferência Recebida',
  date: '2026-10-19 12:00:00.000Z',
}
const sameDay = {
  id: 't1',
  amount: 1091.2,
  description: 'Recebimento cliente X',
  status: 'Pendente',
  due_date: '2026-10-10',
  receipt_date: '2026-10-19 12:00:00.000Z',
}
const otherDay = {
  id: 't2',
  amount: 1091.2,
  description: 'Recebimento cliente Y',
  status: 'Pendente',
  due_date: '2026-09-15',
}
const nearDay = {
  id: 't3',
  amount: 1091.2,
  description: 'Recebimento cliente Z',
  status: 'Pendente',
  due_date: '2026-10-22',
}
const scored = scoreCandidates([otherDay, nearDay, sameDay], tx as any)

check('3 títulos sugeridos (valor exato)', scored.length === 3)
check(
  'título com MESMA data ranqueia primeiro',
  scored[0].title.id === 't1' && scored[0].dateMatch === 'mesma_data',
)
check('mesma data → dateDiffDays 0', scored[0].dateDiffDays === 0)
check(
  'data próxima (3 dias) → "proxima"',
  scored[1].title.id === 't3' && scored[1].dateMatch === 'proxima',
)
check(
  'data distante (34 dias) → "nenhuma"',
  scored[2].title.id === 't2' && scored[2].dateMatch === 'nenhuma',
)

// 8. valor/nome continuam sugerindo (data não remove critérios)
const byName = {
  id: 't4',
  amount: 500,
  description: 'Mensalidade',
  status: 'Pendente',
  due_date: '2026-10-25',
}
const scored2 = scoreCandidates([byName], {
  amount: 450,
  description: 'Pix recebido Lar de Crianças Sara e Burton Davis',
  date: '2026-10-19',
} as any)
check(
  'nome ainda sugere mesmo sem casar data',
  scored2.length === 1 && scored2[0].reason === 'nome',
)

if (failures > 0) {
  console.error(`\n${failures} teste(s) falharam`)
  process.exit(1)
}
console.log('\nTodos os testes de period-filter + conciliation passaram')
