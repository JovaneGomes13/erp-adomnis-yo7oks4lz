import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

/** Mês atual no formato "yyyy-MM" (fuso local). */
export function currentMonthValue(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** "2026-11" → "Novembro de 2026" (seguro para valor inválido). */
export function formatMonthLabel(value: string): string {
  const [y, m] = String(value ?? '')
    .split('-')
    .map(Number)
  if (!y || !m || m < 1 || m > 12) return '—'
  return `${MONTHS_PT[m - 1]} de ${y}`
}

interface MonthNavigatorProps {
  /** Mês em foco, no formato "yyyy-MM". */
  value: string
  onChange: (next: string) => void
  ariaLabel?: string
}

/**
 * Navegador de período POR MÊS: setas ‹ › correm para o mês anterior/próximo
 * sem digitar nada. O avanço é bloqueado no mês corrente (não há lançamentos
 * futuros para conferir).
 */
export function MonthNavigator({
  value,
  onChange,
  ariaLabel = 'Período por mês',
}: MonthNavigatorProps) {
  const valid = /^\d{4}-\d{2}$/.test(String(value))
  const [y, m] = valid ? String(value).split('-').map(Number) : [0, 0]
  const isCurrent = valid && value === currentMonthValue()

  const shift = (delta: number) => {
    if (!valid) return
    const d = new Date(y, m - 1 + delta, 1)
    onChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  return (
    <div
      className="inline-flex h-10 items-center gap-1 rounded-md border bg-white px-1"
      role="group"
      aria-label={ariaLabel}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => shift(-1)}
        disabled={!valid}
        aria-label="Mês anterior"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </Button>
      <span className="min-w-[130px] text-center text-sm font-medium" aria-live="polite">
        {formatMonthLabel(valid ? value : '')}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => shift(1)}
        disabled={isCurrent || !valid}
        aria-label="Próximo mês"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  )
}
