/**
 * Self-test do serviço da DRE (roda com: pnpm dlx tsx src/services/dre.selftest.ts)
 * Valida o regime de competência, a separação custo × despesa, os ajustes de
 * conciliação e as linhas por categoria. Nenhum acesso a rede ou banco — só
 * funções puras de src/services/dre.ts.
 */
import {
  getDrePeriod,
  getDreCategoryLines,
  getDreGroupLines,
  isCostPayable,
  ReceivableLike,
  PayableLike,
  AdjustmentLike,
  CategoryRecordLike,
} from './dre'

let failures = 0
function check(name: string, cond: boolean, extra?: string) {
  if (cond) {
    console.log(`ok - ${name}`)
  } else {
    failures++
    console.error(`FALHOU - ${name}${extra ? ` (${extra})` : ''}`)
  }
}

const cats: CategoryRecordLike[] = [
  { id: 'c1', name: '1.01 Receita de Serviços' },
  { id: 'c2', name: '2.02 Custos e Produtos' },
  { id: 'c2_1', name: '2.02.01 Custo da Mercadoria Vendida', parent_id: 'c2' },
  { id: 'c3', name: '2.03 Despesas Administrativas' },
]

const r = (over: Partial<ReceivableLike>): ReceivableLike => ({
  amount: 100,
  status: 'Pendente',
  due_date: '2026-01-10',
  ...over,
})
const p = (over: Partial<PayableLike>): PayableLike => ({
  amount: 50,
  status: 'Pendente',
  due_date: '2026-01-10',
  ...over,
})
const a = (over: Partial<AdjustmentLike>): AdjustmentLike => ({
  amount: 10,
  direction: 'favor_empresa',
  date: '2026-01-20 10:00:00.000Z',
  ...over,
})

// 1. Regime de competência: competence_date vence due_date
const t1 = getDrePeriod(
  [r({ amount: 500, competence_date: '2026-02-05', due_date: '2026-01-30' })],
  [],
  2026,
  1,
)
check('competence_date manda (título de fev não entra em jan)', t1.receita === 0)
check(
  'título entra na competência de fev',
  getDrePeriod(
    [r({ amount: 500, competence_date: '2026-02-05', due_date: '2026-01-30' })],
    [],
    2026,
    2,
  ).receita === 500,
)

// 2. Status excluídos
const t2 = getDrePeriod(
  [
    r({ amount: 300 }),
    r({ amount: 200, status: 'Cancelado' }),
    r({ amount: 100, status: 'Perda' }),
  ],
  [],
  2026,
  1,
)
check('Cancelado/Perda fora da receita', t2.receita === 300)

// 3. Custo × despesa pela cadeia de categorias
const pCusto = p({ amount: 80, category_id: 'c2_1' })
const pDespesa = p({ amount: 30, category_id: 'c3' })
const t3 = getDrePeriod([r({ amount: 500 })], [pCusto, pDespesa], 2026, 1, [], cats)
check('custo via 2.02.01 (descendente de 2.02)', t3.custos === 80)
check('despesa via 2.03', t3.despesas === 30)
check('lucro bruto = 500 - 80', t3.bruto === 420)
check('lucro líquido = 420 - 30', t3.liquido === 390)
check('isCostPayable direto no pai 2.02', isCostPayable(p({ category_id: 'c2' }), cats))

// 4. Ajustes de conciliação por sinal e perna
const t4 = getDrePeriod([r({ amount: 500 })], [pDespesa], 2026, 1, [
  a({ amount: 25, receivable_id: 'r1', direction: 'favor_cliente' }), // juros concedido → reduz receita
  a({ amount: 5, receivable_id: 'r1', direction: 'favor_empresa' }), // desconto ganho → soma receita
  a({ amount: 10, payable_id: 'p1', direction: 'favor_cliente' }), // multa paga → aumenta despesa
])
check('ajustes de recebimento: -25 +5 = 480', t4.receita === 480)
check('ajuste de pagamento: 30 + 10 = 40 de despesa', t4.despesas === 40)

// 5. Ajuste fora do período não conta
const t5 = getDrePeriod([r({ amount: 500 })], [], 2026, 1, [a({ date: '2026-03-01' })])
check('ajuste de outro mês ignorado', t5.receita === 500)

// 6. Período anual ("2026") — bug 0.0.15x: "2026-03" nunca era igual a "2026"
// e a visão anual somava ZERO em títulos (só ajustes entravam)
const t6 = getDrePeriod(
  [r({ amount: 100, due_date: '2026-03-01' }), r({ amount: 400, due_date: '2026-09-01' })],
  [],
  2026,
  null,
)
check('anual soma os 12 meses', t6.receita === 500)
const t6b = getDrePeriod([r({ amount: 100, due_date: '2025-03-01' })], [], 2026, null)
check('anual não pega ano anterior', t6b.receita === 0)
const t6c = getDrePeriod(
  [],
  [p({ amount: 90, competence_date: '2026-07-05' })],
  2026,
  null,
  [],
  cats,
)
check('anual: payable por competence_date entra no ano', t6c.despesas === 90)
check(
  'anual por categoria inclui títulos',
  getDreCategoryLines([r({ amount: 100, due_date: '2026-03-01' })], [], [], cats, 2026, null)
    .length === 1,
)
check(
  'anual por grupo inclui títulos',
  getDreGroupLines([r({ amount: 100, due_date: '2026-03-01' })], [], [], cats, 2026, null)
    .length === 1,
)

// 7. Linhas por categoria: agrupamento e ajustes na linha da categoria
const lines = getDreCategoryLines(
  [r({ amount: 500, category_id: 'c1' }), r({ amount: 50, category_id: 'zzz' })],
  [pCusto, pDespesa],
  [a({ amount: 20, receivable_id: 'r1', category_id: 'c1', direction: 'favor_empresa' })],
  cats,
  2026,
  1,
)
const receitaLine = lines.find((l) => l.group === 'receita' && l.id === 'c1')
const semCat = lines.find((l) => l.id === 'zzz')
check('linha c1 = 500 + 20 de ajuste', !!receitaLine && receitaLine.amount === 520)
check('categoria apagada vira linha própria (não some)', !!semCat && semCat.name !== '')
check(
  'grupos só receita/custo/despesa',
  lines.every((l) => ['receita', 'custo', 'despesa'].includes(l.group)),
)

// 8. Linhas por grupo: ajuste vira linha própria identificada
const glines = getDreGroupLines(
  [r({ amount: 500, category_id: 'c1' })],
  [],
  [a({ amount: 20, receivable_id: 'r1', direction: 'favor_empresa' })],
  cats,
  2026,
  1,
)
check(
  'grupo receita: 2 linhas (títulos + ajuste)',
  glines.filter((l) => l.group === 'receita').length === 2 &&
    glines.some((l) => l.name.includes('ajuste de conciliação')),
)

// 9. Ano anterior NÃO entra (o slice não pode "casar" 2025 em 2026)
const tPrev = getDrePeriod([r({ amount: 200, due_date: '2025-06-01' })], [], 2026, 2)
check('mensal não pega ano anterior', tPrev.receita === 0)

// 10. Amount nulo/inválido não quebra (Number(x) || 0)
const t9 = getDrePeriod([r({ amount: undefined as any })], [], 2026, 1)
check('amount undefined tratado como 0', t9.receita === 0)

if (failures > 0) {
  console.error(`\n${failures} teste(s) falharam`)
  process.exit(1)
}
console.log('\nTodos os testes da DRE passaram')
