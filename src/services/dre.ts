/**
 * Cálculo da DRE — regime de competência.
 *
 * REGRA DE PRODUTO (definida com o usuário): a receita e a despesa entram na
 * DRE pela COMPETÊNCIA do título (competence_date com fallback due_date),
 * independentemente do recebimento/pagamento. O recebimento (baixa do título →
 * bank_transaction) afeta Fluxo de Caixa e saldo bancário, NÃO a DRE.
 * Título Cancelado (ex.: NFS-e cancelada) sai da receita — status Recebido e
 * Pendente continuam contando (regime de competência, não caixa).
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

/** "2026-01-20 10:00:00.000Z" → "2026-01" */
function titlePeriod(t: { competence_date?: string; due_date: string }): string {
  return (t.competence_date || t.due_date).slice(0, 7)
}

/** Custos de mercadoria/matéria-prima (contas de compra do ERP). */
function isCostPayable(p: PayableLike): boolean {
  return p.category === 'Mercadorias para Revenda' || p.category === 'Matéria Prima'
}

/** Soma a receita de um período de títulos (exclui Cancelado/Perda). */
function sumRevenueInPeriod(receivables: ReceivableLike[], period: string): number {
  return receivables
    .filter((t) => t.status !== 'Cancelado' && t.status !== 'Perda' && titlePeriod(t) === period)
    .reduce((a, t) => a + t.amount, 0)
}

/** Soma custos + despesas de um período de contas a pagar (exclui Cancelado). */
function sumPayablesInPeriod(
  payables: PayableLike[],
  period: string,
): { custos: number; despesas: number } {
  return payables.reduce(
    (acc, p) => {
      if (p.status === 'Cancelado' || titlePeriod(p) !== period) return acc
      if (isCostPayable(p)) acc.custos += p.amount
      else acc.despesas += p.amount
      return acc
    },
    { custos: 0, despesas: 0 },
  )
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
): DreTotals {
  const period = month === null ? String(year) : `${year}-${String(month).padStart(2, '0')}`
  const receita = sumRevenueInPeriod(receivables, period)
  const { custos, despesas } = sumPayablesInPeriod(payables, period)
  const bruto = receita - custos
  const liquido = bruto - despesas
  return { receita, custos, despesas, bruto, liquido }
}
