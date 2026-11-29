/**
 * DRE — agregação por competência (serviço puro, sem acesso ao PocketBase).
 *
 * REGRA DE PRODUTO: receita/despesa entram pela COMPETÊNCIA do título
 * (competence_date com fallback due_date), independente do recebimento.
 * Títulos Cancelado/Perda ficam fora. Títulos sem categoria (ou com
 * categoria apagada) entram em "Sem categoria" — nunca somem da DRE.
 *
 * Ajustes de conciliação (coleção conciliation_adjustments, migração 0047)
 * entram somados por categoria:
 *  - ajuste de recebimento (receivable_id) → altera a RECEITA;
 *  - ajuste de pagamento (payable_id) → altera a DESPESA;
 *  - favor_empresa a favor da empresa: desconto obtido/ganho → aumenta
 *    receita (ou reduz despesa); favor_cliente → desconto concedido/juros →
 *    reduz receita (ou aumenta despesa).
 *  A competência do ajuste é a data dele (data do banco na conciliação).
 *
 * Custos × despesas: o título antigo tinha campo texto "category" (hoje vazio);
 * a categoria real é a RELAÇÃO category_id → resolve na árvore de
 * financial_categories (migração 0046): qualquer descendente de "2.02 Custos
 * e Produtos" (ou com "custo"/"mercadoria"/"matéria prima" no caminho do
 * nome) é CUSTO; o resto é DESPESA.
 */

export interface DreTotals {
  receita: number
  custos: number
  despesas: number
  bruto: number
  liquido: number
}

export interface ReceivableLike {
  amount: number
  status: string
  category_id?: string
  competence_date?: string
  due_date: string
}

export interface PayableLike {
  amount: number
  status: string
  /** legado: campo texto antigo (hoje vazio); a categoria real vem de category_id */
  category?: string
  category_id?: string
  competence_date?: string
  due_date: string
}

export interface AdjustmentLike {
  amount: number
  direction: 'favor_empresa' | 'favor_cliente'
  date: string
  category_id?: string
  payable_id?: string | null
  receivable_id?: string | null
}

export interface CategoryRecordLike {
  id: string
  name: string
  type?: string
  parent_id?: string
}

export interface CategoryLine {
  id: string
  name: string
  /** grupo contábil da linha: receita, custo ou despesa */
  group: 'receita' | 'custo' | 'despesa'
  amount: number
}

/** "2026-01-20 10:00:00.000Z" → "2026-01" */
function titlePeriod(t: { competence_date?: string; due_date: string }): string {
  return (t.competence_date || t.due_date || '').slice(0, 7)
}

/**
 * Título no período: mensal ("2026-01" casa com o mês) ou anual ("2026"
 * casa com qualquer mês do ano). Comparar titlePeriod(t) === period direto
 * quebrava a visão anual — "2026-03" nunca é igual a "2026".
 */
function inPeriod(t: { competence_date?: string; due_date: string }, period: string): boolean {
  return titlePeriod(t).slice(0, period.length) === period
}

/**
 * Caminho de nomes da categoria (categoria + ancestrais), para classificar
 * custo × despesa pela estrutura real do plano de contas (ex.: "2.02 Custos
 * e Produtos" → "2.02.01 Custo da Mercadoria Vendida").
 */
function categoryPath(id: string | undefined, categories: CategoryRecordLike[]): string {
  let path = ''
  let cur = categories.find((c) => c.id === id)
  let guard = 0
  while (cur && guard < 10) {
    path = `${cur.name} ${path}`
    cur = cur.parent_id ? categories.find((c) => c.id === cur!.parent_id) : undefined
    guard++
  }
  return path.toLowerCase()
}

const COST_NAME_HINTS = ['custo', 'mercadoria', 'matéria prima', 'materia prima']

/**
 * Custos de mercadoria/matéria-prima. Resolve pela cadeia de categorias
 * (category_id é relação; o campo texto legado "category" continua aceito).
 */
export function isCostPayable(p: PayableLike, categories: CategoryRecordLike[] = []): boolean {
  const legacy = String(p.category ?? '').toLowerCase()
  if (COST_NAME_HINTS.some((h) => legacy.includes(h))) return true
  if (!p.category_id) return false
  const path = categoryPath(p.category_id, categories)
  return COST_NAME_HINTS.some((h) => path.includes(h))
}

/** Contribuição de um ajuste de recebimento na receita. */
function receivableAdjustmentValue(a: AdjustmentLike): number {
  return (a.direction === 'favor_empresa' ? 1 : -1) * (Number(a.amount) || 0)
}

/** Contribuição de um ajuste de pagamento na despesa (sinal invertido). */
function payableAdjustmentValue(a: AdjustmentLike): number {
  return (a.direction === 'favor_cliente' ? 1 : -1) * (Number(a.amount) || 0)
}

function adjustmentsInPeriod(adjustments: AdjustmentLike[], period: string): AdjustmentLike[] {
  return adjustments.filter((a) => a.date && String(a.date).startsWith(period))
}

/**
 * Totais da DRE de um período: "2026-01" (mensal) ou "2026" (anual).
 * Regime de competência pela data do título (competence_date → due_date).
 * Ajustes somados no grupo certo (recebimento → receita; pagamento → despesa).
 */
export function getDrePeriod(
  receivables: ReceivableLike[],
  payables: PayableLike[],
  year: number,
  month: number | null,
  adjustments: AdjustmentLike[] = [],
  categories: CategoryRecordLike[] = [],
): DreTotals {
  const period = month === null ? String(year) : `${year}-${String(month).padStart(2, '0')}`
  const periodAdjustments = adjustmentsInPeriod(adjustments, period)

  const receita =
    receivables
      .filter((t) => t.status !== 'Cancelado' && t.status !== 'Perda' && inPeriod(t, period))
      .reduce((a, t) => a + (Number(t.amount) || 0), 0) +
    periodAdjustments
      .filter((a) => !a.payable_id)
      .reduce((a, adj) => a + receivableAdjustmentValue(adj), 0)

  // Ajustes de pagamento alteram a despesa (desconto obtido reduz; juros/multa aumentam).
  const payableAdj = periodAdjustments
    .filter((a) => !!a.payable_id)
    .reduce((a, adj) => a + payableAdjustmentValue(adj), 0)

  const { custos, despesas } = payables.reduce(
    (acc, p) => {
      if (p.status === 'Cancelado' || !inPeriod(p, period)) return acc
      if (isCostPayable(p, categories)) acc.custos += Number(p.amount) || 0
      else acc.despesas += Number(p.amount) || 0
      return acc
    },
    { custos: 0, despesas: 0 },
  )

  const bruto = receita - custos
  const liquido = bruto - (despesas + payableAdj)
  return { receita, custos, despesas: despesas + payableAdj, bruto, liquido }
}

/**
 * Linhas por categoria de um período ("2026-01" mensal ou "2026" anual).
 * Cada linha traz o grupo contábil (receita/custo/despesa) e o total lançado.
 * Ajustes de conciliação entram na linha da categoria do ajuste.
 */
export function getDreCategoryLines(
  receivables: any[],
  payables: any[],
  adjustments: any[],
  categories: CategoryRecordLike[],
  year: number,
  month: number | null,
): CategoryLine[] {
  const period = month === null ? String(year) : `${year}-${String(month).padStart(2, '0')}`
  const nameOf = (id?: string) => categories.find((c) => c.id === id)?.name

  const lines = new Map<string, CategoryLine>()

  const bump = (id: string, name: string, group: CategoryLine['group'], amount: number) => {
    const key = `${group}:${id}`
    const prev = lines.get(key) ?? { id, name, group, amount: 0 }
    prev.amount += amount
    lines.set(key, prev)
  }

  for (const r of receivables) {
    if (r.status === 'Cancelado' || r.status === 'Perda') continue
    if (!inPeriod(r, period)) continue
    const id = r.category_id || 'sem'
    bump(id, nameOf(r.category_id) || 'Sem categoria', 'receita', Number(r.amount) || 0)
  }

  for (const p of payables) {
    if (p.status === 'Cancelado') continue
    if (!inPeriod(p, period)) continue
    const id = p.category_id || 'sem'
    const group = isCostPayable(p, categories) ? 'custo' : 'despesa'
    bump(id, nameOf(p.category_id) || 'Sem categoria', group, Number(p.amount) || 0)
  }

  // Ajustes de conciliação entram na linha da categoria do ajuste:
  // recebimento → receita; pagamento → despesa (sinal por direction).
  for (const a of adjustments) {
    if (!a.date || !String(a.date).startsWith(period)) continue
    const isPayable = !!a.payable_id
    const value = isPayable ? payableAdjustmentValue(a) : receivableAdjustmentValue(a)
    if (!value) continue
    const id = a.category_id || 'sem'
    const group: CategoryLine['group'] = isPayable ? 'despesa' : 'receita'
    bump(id, nameOf(a.category_id) || 'Sem categoria', group, value)
  }

  return [...lines.values()].sort(
    (a, b) => a.group.localeCompare(b.group) || b.amount - a.amount || a.name.localeCompare(b.name),
  )
}

/**
 * Totais por GRUPO (Receita Bruta / Custos Variáveis / Despesas Fixas) para a
 * visão agrupada da DRE. Ajustes de conciliação entram como linhas próprias.
 */
export function getDreGroupLines(
  receivables: any[],
  payables: any[],
  adjustments: any[],
  categories: CategoryRecordLike[],
  year: number,
  month: number | null,
): CategoryLine[] {
  const period = month === null ? String(year) : `${year}-${String(month).padStart(2, '0')}`
  const nameOf = (id?: string) => categories.find((c) => c.id === id)?.name

  const lines: CategoryLine[] = []

  const bump = (group: CategoryLine['group'], id: string, name: string, amount: number) => {
    const existing = lines.find((l) => l.group === group && l.id === id)
    if (existing) existing.amount += amount
    else lines.push({ id, name, group, amount })
  }

  for (const r of receivables) {
    if (r.status === 'Cancelado' || r.status === 'Perda') continue
    if (!inPeriod(r, period)) continue
    bump(
      'receita',
      r.category_id || 'sem',
      nameOf(r.category_id) || 'Sem categoria',
      Number(r.amount) || 0,
    )
  }
  for (const a of adjustments) {
    if (!a.date || !String(a.date).startsWith(period)) continue
    if (a.payable_id) continue
    const value = receivableAdjustmentValue(a)
    if (!value) continue
    bump(
      'receita',
      a.category_id || 'sem',
      `${nameOf(a.category_id) || 'Sem categoria'} (ajuste de conciliação)`,
      value,
    )
  }
  for (const p of payables) {
    if (p.status === 'Cancelado') continue
    if (!inPeriod(p, period)) continue
    const group: CategoryLine['group'] = isCostPayable(p, categories) ? 'custo' : 'despesa'
    bump(
      group,
      p.category_id || 'sem',
      nameOf(p.category_id) || 'Sem categoria',
      Number(p.amount) || 0,
    )
  }
  for (const a of adjustments) {
    if (!a.date || !String(a.date).startsWith(period)) continue
    if (!a.payable_id) continue
    const value = payableAdjustmentValue(a)
    if (!value) continue
    bump(
      'despesa',
      a.category_id || 'sem',
      `${nameOf(a.category_id) || 'Sem categoria'} (ajuste de conciliação)`,
      value,
    )
  }
  return lines
}
