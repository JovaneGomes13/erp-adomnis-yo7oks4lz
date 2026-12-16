import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Trend = {
  /** Variação % (pode ser negativa). */
  pct: number
  /** true = alta (verde), false = queda (vermelho). */
  up: boolean
  /** false quando não há base anterior para comparar (período anterior zerado/sem dados). */
  hasBase: boolean
}

/**
 * Variação % do período atual versus o anterior equivalente.
 * Sem base (anterior = 0 e atual > 0) devolve hasBase=false — exibir "+∞%"
 * seria enganoso; o badge mostra "sem base anterior".
 */
export function trendOf(current: number, previous: number): Trend {
  const cur = Number(current) || 0
  const prev = Number(previous) || 0
  if (prev === 0) {
    return { pct: 0, up: cur > 0, hasBase: false }
  }
  const pct = ((cur - prev) / Math.abs(prev)) * 100
  return { pct, up: pct >= 0, hasBase: true }
}

type Props = {
  trend: Trend | null
  /** Texto do comparativo, ex.: "vs. 7 dias anteriores". */
  label?: string
  className?: string
}

/**
 * Selo de variação % (seta para cima/baixo, verde/vermelho) do período atual
 * versus o anterior equivalente. Somente leitura/apresentação.
 */
export function TrendBadge({ trend, label, className }: Props) {
  if (!trend || !trend.hasBase) {
    return (
      <span
        className={cn('inline-flex items-center gap-1 text-xs text-muted-foreground', className)}
      >
        <Minus className="h-3 w-3" aria-hidden />
        sem base anterior
        {label ? <span className="sr-only"> ({label})</span> : null}
      </span>
    )
  }
  const Arrow = trend.up ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap',
        trend.up ? 'text-emerald-600' : 'text-red-600',
        className,
      )}
      title={label}
    >
      <Arrow className="h-3 w-3" aria-hidden />
      {trend.up ? '+' : ''}
      {trend.pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
      <span className="sr-only"> {label ?? 'vs. período anterior'}</span>
    </span>
  )
}
