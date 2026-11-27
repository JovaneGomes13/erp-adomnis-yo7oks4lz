/**
 * Filtro por período de datas (estilo Conta Azul) usado no seletor de títulos
 * da Conciliação Bancária. Atalhos: Hoje, Esta semana, Este mês, Este ano,
 * Últimos 30 dias, Últimos 12 meses, Todo o período (default).
 *
 * Datas no formato "yyyy-MM-dd" (fuso local, mesmo corte dia-para-dia usado
 * por `dayKey` em daily-balances.ts). "Todo o período" retorna null — nenhum
 * limite.
 */

export type PeriodPreset =
  | 'hoje'
  | 'esta_semana'
  | 'este_mes'
  | 'este_ano'
  | 'ultimos_30'
  | 'ultimos_12_meses'
  | 'todo_periodo'

export interface DateRange {
  /** "yyyy-MM-dd" (inclusive) ou null = sem limite inicial */
  from: string | null
  /** "yyyy-MM-dd" (inclusive) ou null = sem limite final */
  to: string | null
}

export interface PeriodPresetOption {
  value: PeriodPreset
  label: string
}

export const PERIOD_PRESETS: PeriodPresetOption[] = [
  { value: 'hoje', label: 'Hoje' },
  { value: 'esta_semana', label: 'Esta semana' },
  { value: 'este_mes', label: 'Este mês' },
  { value: 'este_ano', label: 'Este ano' },
  { value: 'ultimos_30', label: 'Últimos 30 dias' },
  { value: 'ultimos_12_meses', label: 'Últimos 12 meses' },
  { value: 'todo_periodo', label: 'Todo o período' },
]

/** "yyyy-MM-dd" de hoje (fuso local). */
function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Número do dia da semana (0=domingo) de uma data "yyyy-MM-dd". */
function weekdayOfKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).getDay()
}

function addDaysKey(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const dt = new Date(y, m - 1, d + delta)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

/** Label curto do atalho (para o dropdown, no mesmo texto do Conta Azul). */
export function periodPresetLabel(p: PeriodPreset): string {
  return PERIOD_PRESETS.find((o) => o.value === p)?.label ?? 'Todo o período'
}

/**
 * Intervalo "yyyy-MM-dd" de cada atalho, calculado sobre a data de hoje.
 * "todo_periodo" devolve { from: null, to: null }.
 */
export function presetRange(p: PeriodPreset, reference?: string): DateRange {
  const today = reference ?? todayKey()
  const dow = weekdayOfKey(today)

  switch (p) {
    case 'hoje':
      return { from: today, to: today }
    case 'esta_semana': {
      const from = addDaysKey(today, -dow) // domingo como primeiro dia
      return { from, to: today }
    }
    case 'este_mes':
      return { from: today.slice(0, 8) + '01', to: today }
    case 'este_ano':
      return { from: today.slice(0, 4) + '-01-01', to: today }
    case 'ultimos_30':
      return { from: addDaysKey(today, -29), to: today }
    case 'ultimos_12_meses': {
      const [y, m, d] = today.split('-').map(Number)
      const from = new Date(y, m - 1 - 12, d + 1)
      const f = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`
      return { from: f, to: today }
    }
    case 'todo_periodo':
    default:
      return { from: null, to: null }
  }
}

/** true quando o dia "yyyy-MM-dd" está dentro do intervalo (extremos inclusivos). */
export function dayInRange(day: string, range: DateRange): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  if (range.from && day < range.from) return false
  if (range.to && day > range.to) return false
  return true
}

/** true quando range cobre tudo (nenhum limite ativo) — para a label do seletor. */
export function isAllTime(range: DateRange): boolean {
  return !range.from && !range.to
}

/** Desloca o par from/to um mês para trás/frente, preservando o "dia de" cada ponta. */
export function shiftRangeMonth(range: DateRange, delta: number): DateRange {
  const shift = (key: string | null): string | null => {
    if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return key
    const [y, m, d] = key.split('-').map(Number)
    const dt = new Date(y, m - 1 + delta, d)
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
  }
  return { from: shift(range.from), to: shift(range.to) }
}

/**
 * Label compacta do intervalo (como o Conta Azul mostra no seletor):
 * "16/10/2026 até 22/10/2026", "Todo o período" quando ilimitado.
 */
export function rangeLabel(range: DateRange): string {
  if (isAllTime(range)) return 'Todo o período'
  const fmt = (key: string) => {
    const [y, m, d] = key.split('-')
    return `${d}/${m}/${y}`
  }
  if (range.from && range.to) return `${fmt(range.from)} até ${fmt(range.to)}`
  if (range.from) return `De ${fmt(range.from)}`
  if (range.to) return `Até ${fmt(range.to)}`
  return 'Todo o período'
}

/**
 * Data relevante do TÍTULO para o filtro "Período do vencimento": usa a data
 * de recebimento/pagamento quando existir, senão o vencimento — mesmo critério
 * do Conta Azul (recebido no extrato entra pela data de recebimento).
 */
export function titleDateOf(title: any): string {
  return (
    String(title?.receipt_date ?? title?.payment_date ?? title?.due_date ?? '').slice(0, 10) || ''
  )
}
