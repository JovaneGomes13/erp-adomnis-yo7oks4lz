/**
 * Período do Dashboard (página "/"): atalhos + intervalo personalizado,
 * persistido em localStorage para sobreviver a recarregamentos.
 *
 * Somente leitura sobre os dados: o filtro troca APENAS a janela de datas —
 * "hoje" passa a ser o período escolhido. Nenhuma escrita, nenhuma migration,
 * nenhum efeito em saldos, conciliação, títulos, DRE ou estoque.
 */
import type { DateRange } from '@/services/period-filter'

export type DashboardPreset =
  | 'hoje'
  | 'ultimos_7'
  | 'este_mes'
  | 'mes_anterior'
  | 'este_ano'
  | 'personalizado'

export interface DashboardPeriodState {
  preset: DashboardPreset
  /** "yyyy-MM-dd" — usado apenas quando preset === 'personalizado' */
  from: string | null
  /** "yyyy-MM-dd" — usado apenas quando preset === 'personalizado' */
  to: string | null
}

export const DASHBOARD_PERIOD_KEY = 'adomnis:dashboard-periodo'

export const DASHBOARD_PRESETS: { value: DashboardPreset; label: string }[] = [
  { value: 'hoje', label: 'Hoje' },
  { value: 'ultimos_7', label: 'Últimos 7 dias' },
  { value: 'este_mes', label: 'Este mês' },
  { value: 'mes_anterior', label: 'Mês anterior' },
  { value: 'este_ano', label: 'Este ano' },
  { value: 'personalizado', label: 'Personalizado' },
]

const pad = (n: number) => String(n).padStart(2, '0')

/** "yyyy-MM-dd" no fuso local (nunca toISOString, que desloca em UTC-3). */
export const ymdLocal = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function todayKey(): string {
  return ymdLocal(new Date())
}

export function defaultDashboardPeriod(): DashboardPeriodState {
  return { preset: 'hoje', from: null, to: null }
}

/** Lê o período salvo; valor inválido/ausente cai no default ("Hoje"). */
export function loadDashboardPeriod(): DashboardPeriodState {
  try {
    const raw = localStorage.getItem(DASHBOARD_PERIOD_KEY)
    if (!raw) return defaultDashboardPeriod()
    const p = JSON.parse(raw) as DashboardPeriodState
    if (p && DASHBOARD_PRESETS.some((o) => o.value === p.preset)) {
      return {
        preset: p.preset,
        from: /^\d{4}-\d{2}-\d{2}$/.test(String(p.from ?? '')) ? String(p.from) : null,
        to: /^\d{4}-\d{2}-\d{2}$/.test(String(p.to ?? '')) ? String(p.to) : null,
      }
    }
  } catch {
    // localStorage indisponível: usa o default
  }
  return defaultDashboardPeriod()
}

export function saveDashboardPeriod(state: DashboardPeriodState): void {
  try {
    localStorage.setItem(DASHBOARD_PERIOD_KEY, JSON.stringify(state))
  } catch {
    // sem persistência disponível: o filtro segue funcionando na sessão
  }
}

/** Intervalo real do estado: atalhos são calculados sobre a data de hoje. */
export function dashboardRangeOf(state: DashboardPeriodState): DateRange {
  const today = todayKey()
  switch (state.preset) {
    case 'hoje':
      return { from: today, to: today }
    case 'ultimos_7': {
      const [y, m, d] = today.split('-').map(Number)
      return { from: ymdLocal(new Date(y, m - 1, d - 6)), to: today }
    }
    case 'este_mes':
      return { from: today.slice(0, 8) + '01', to: today }
    case 'mes_anterior': {
      const [y, m] = today.split('-').map(Number)
      return { from: ymdLocal(new Date(y, m - 2, 1)), to: ymdLocal(new Date(y, m - 1, 0)) }
    }
    case 'este_ano':
      return { from: today.slice(0, 4) + '-01-01', to: today }
    case 'personalizado':
    default:
      return { from: state.from, to: state.to }
  }
}

/** Label do seletor: nome do atalho ou o intervalo digitado. */
export function dashboardPeriodLabel(state: DashboardPeriodState): string {
  if (state.preset === 'personalizado') {
    const fmt = (k: string | null): string | null => {
      if (!k || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return null
      const [y, m, d] = k.split('-')
      return `${d}/${m}/${y}`
    }
    const f = fmt(state.from)
    const t = fmt(state.to)
    if (f && t) return `${f} até ${t}`
    if (f) return `De ${f}`
    if (t) return `Até ${t}`
    return 'Personalizado'
  }
  return DASHBOARD_PRESETS.find((o) => o.value === state.preset)?.label ?? 'Hoje'
}
