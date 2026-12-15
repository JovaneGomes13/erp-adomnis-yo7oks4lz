import { useEffect, useState } from 'react'
import { CalendarDays, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import {
  DASHBOARD_PRESETS,
  type DashboardPreset,
  type DashboardPeriodState,
  dashboardPeriodLabel,
  dashboardRangeOf,
  ymdLocal,
} from '@/services/dashboard-period'

type Props = {
  value: DashboardPeriodState
  onChange: (next: DashboardPeriodState) => void
}

/**
 * Seletor de período do Dashboard: atalhos (Hoje, Últimos 7 dias, Este mês,
 * Mês anterior, Este ano) + Personalizado com data inicial e final. Mesmo
 * padrão visual do filtro de período da Conciliação/Contas a Receber
 * (Popover + Command). Somente leitura: nenhuma escrita em dados.
 */
export function DashboardPeriodPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [customFrom, setCustomFrom] = useState(value.from ?? '')
  const [customTo, setCustomTo] = useState(value.to ?? '')

  // Ao abrir, os campos mostram o intervalo atual (atalho vira data real).
  useEffect(() => {
    if (open) {
      const r = dashboardRangeOf(value)
      setCustomFrom(r.from ?? '')
      setCustomTo(r.to ?? '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const pick = (p: DashboardPreset) => {
    onChange({ preset: p, from: null, to: null })
    if (p !== 'personalizado') setOpen(false)
  }

  const applyCustom = () => {
    if (!customFrom && !customTo) return
    onChange({
      preset: 'personalizado',
      from: customFrom || null,
      to: customTo || null,
    })
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 border-[#e6e6e6] bg-white text-[#024756] shadow-sm hover:bg-[#fdfdfd]"
          aria-label="Selecionar período do dashboard"
        >
          <CalendarDays className="h-4 w-4" />
          {dashboardPeriodLabel(value)}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[300px] p-0">
        <Command>
          <CommandList>
            <CommandGroup heading="Período">
              {DASHBOARD_PRESETS.map((o) => (
                <CommandItem
                  key={o.value}
                  value={o.label}
                  onSelect={() => pick(o.value)}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      value.preset === o.value ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  {o.label}
                </CommandItem>
              ))}
            </CommandGroup>
            {value.preset === 'personalizado' && (
              <CommandGroup heading="Intervalo atual">
                <div className="px-2 py-1 text-xs text-muted-foreground">
                  {dashboardPeriodLabel(value)}
                </div>
              </CommandGroup>
            )}
          </CommandList>
          <div className="border-t border-[#e6e6e6] p-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="dashboard-periodo-de" className="text-xs text-muted-foreground">
                  De
                </Label>
                <Input
                  id="dashboard-periodo-de"
                  type="date"
                  value={customFrom}
                  onChange={(e) => {
                    setCustomFrom(e.target.value)
                    if (customTo && e.target.value && e.target.value > customTo) {
                      setCustomTo(e.target.value)
                    }
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dashboard-periodo-ate" className="text-xs text-muted-foreground">
                  Até
                </Label>
                <Input
                  id="dashboard-periodo-ate"
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                />
              </div>
            </div>
            <Button
              size="sm"
              className="w-full bg-[#C4510A] text-white hover:bg-[#A84507]"
              onClick={applyCustom}
              disabled={!customFrom && !customTo}
            >
              Aplicar período
            </Button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default DashboardPeriodPicker
