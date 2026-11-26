/**
 * DRE — agregação por competência (serviço puro, sem acesso ao PocketBase).
 *
 * REGRA DE PRODUTO: receita/despesa entram pela COMPETÊNCIA do título
 * (competence_date com fallback due_date), independente do recebimento.
 * Títulos Cancelado/Perda ficam fora. Títulos sem categoria (ou com
 * categoria apagada) entram em "Sem categoria" — nunca somem da DRE.
 *
 * Ajustes de conciliação (coleção conciliation_adjustments) entram SOMADOS
 * por categoria: desconto/juros/multa/tarifa conciliados aparecem na DRE
 * pela competência da data do ajuste (data do banco na conciliação).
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
  competence_date?: string
  due_date: string
}

export interface PayableLike {
  amount: number
  status: string
  category?: string
  competence_date?: string
  due_date: string
}

export interface AdjustmentLike {
  amount: number
  direction: 'favor_empresa' | 'favor_cliente'
  date: string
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
  return (t.competence_date || t.due_date).slice(0, 7)
}

/** Custos de mercadoria/matéria-prima (contas de compra do ERP). */
function isCostPayable(p: PayableLike): boolean {
  return p.category === 'Mercadorias para Revenda' || p.category === 'Matéria Prima'
}

function sumAdjustmentsInPeriod(adjustments: AdjustmentLike[], period: string): number {
  return adjustments.reduce((acc, a) => {
    if (!a.date || !String(a.date).startsWith(period)) return acc
    // favor_empresa aumenta o resultado; favor_cliente reduz (desconto concedido)
    return acc + (a.direction === 'favor_empresa' ? 1 : -1) * (Number(a.amount) || 0)
  }, 0)
}

/**
 * Totais da DRE de um período: "2026-01" (mensal) ou "2026" (anual).
 * Regime de competência pela data do título (competence_date → due_date).
 */
export function getDrePeriod(
  receivables: ReceivableLike[],
  payables: PayableLike[],
  year: number,
  month: number | null,
  adjustments: AdjustmentLike[] = [],
): DreTotals {
  const period = month === null ? String(year) : `${year}-${String(month).padStart(2, '0')}`
  const receita =
    receivables
      .filter((t) => t.status !== 'Cancelado' && t.status !== 'Perda' && titlePeriod(t) === period)
      .reduce((a, t) => a + (Number(t.amount) || 0), 0) +
    sumAdjustmentsInPeriod(adjustments, period)
  const { custos, despesas } = (() => {
    return payables.reduce(
      (acc, p) => {
        if (p.status === 'Cancelado' || titlePeriod(p) !== period) return acc
        if (isCostPayable(p)) acc.custos += Number(p.amount) || 0
        else acc.despesas += Number(p.amount) || 0
        return acc
      },
      { custos: 0, despesas: 0 },
    )
  })()
  const bruto = receita - custos
  const liquido = bruto - despesas
  return { receita, custos, despesas, bruto, liquido }
}

/**
 * Linhas por categoria de um período ("2026-01" mensal ou "2026" anual).
 * Cada linha traz o grupo contábil (receita/custo/despesa) e o total lançado.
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
    if (titlePeriod(r) !== period) continue
    const id = r.category_id || 'sem'
    bump(id, nameOf(r.category_id) || 'Sem categoria', 'receita', Number(r.amount) || 0)
  }

  for (const p of payables) {
    if (p.status === 'Cancelado') continue
    if (titlePeriod(p) !== period) continue
    const id = p.category_id || 'sem'
    const group = isCostPayable(p) ? 'custo' : 'despesa'
    bump(id, nameOf(p.category_id) || 'Sem categoria', group, Number(p.amount) || 0)
  }

  // Ajustes de conciliação entram na linha da categoria do ajuste, com sinal:
  // favor_empresa reforça o resultado daquele grupo; favor_cliente reduz.
  for (const a of adjustments) {
    if (!a.date || !String(a.date).startsWith(period)) continue
    const value = (Number(a.amount) || 0) * (a.direction === 'favor_empresa' ? 1 : -1)
    if (!value) continue
    const isPayable = !!a.payable_id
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

  for (const r of receivables) {
    if (r.status === 'Cancelado' || r.status === 'Perda') continue
    if (titlePeriod(r) !== period) continue
    const id = r.category_id || 'sem'
    const existing = lines.find((l) => l.group === 'receita' && l.id === id)
    if (existing) existing.amount += Number(r.amount) || 0
    else
      lines.push({
        id,
        name: nameOf(r.category_id) || 'Sem categoria',
        group: 'receita',
        amount: Number(r.amount) || 0,
      })
  }
  for (const a of adjustments) {
    if (!a.date || !String(a.date).startsWith(period)) continue
    const value = (Number(a.amount) || 0) * (a.direction === 'favor_empresa' ? 1 : -1)
    if (!value) continue
    const id = a.category_id || 'sem'
    const existing = lines.find((l) => l.group === 'receita' && l.id === id)
    if (existing) existing.amount += value
    else
      lines.push({
        id,
        name: `${nameOf(a.category_id) || 'Sem categoria'} (ajuste de conciliação)`,
        group: 'receita',
        amount: value,
      })
  }
  for (const p of payables) {
    if (p.status === 'Cancelado') continue
    if (titlePeriod(p) !== period) continue
    const group: CategoryLine['group'] = isCostPayable(p) ? 'custo' : 'despesa'
    const id = p.category_id || 'sem'
    const existing = lines.find((l) => l.group === group && l.id === id)
    if (existing) existing.amount += Number(p.amount) || 0
    else
      lines.push({
        id,
        name: nameOf(p.category_id) || 'Sem categoria',
        group,
        amount: Number(p.amount) || 0,
      })
  }
  for (const a of adjustments) {
    if (!a.date || !String(a.date).startsWith(period)) continue
    if (!a.payable_id) continue
    const value = (Number(a.amount) || 0) * (a.direction === 'favor_empresa' ? 1 : -1)
    if (!value) continue
    const id = a.category_id || 'sem'
    const existing = lines.find((l) => l.group === 'despesa' && l.id === id)
    if (existing) existing.amount += value
    else
      lines.push({
        id,
        name: `${nameOf(a.category_id) || 'Sem categoria'} (ajuste de conciliação)`,
        group: 'despesa',
        amount: value,
      })
  }
  return lines
}
