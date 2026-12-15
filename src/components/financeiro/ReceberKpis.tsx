import { Card } from '@/components/ui/card'
import { brl } from '@/lib/format'

/**
 * Faixa de KPIs do Contas a Receber (estilo Conta Azul): valores calculados
 * sobre o período/filtros selecionados. Cores: vencidos vermelho, vencem hoje
 * laranja, a vencer azul, recebidos verde, total teal.
 */
export interface ReceberKpiValues {
  vencidos: number
  vencemHoje: number
  aVencer: number
  recebidos: number
  total: number
}

const items = [
  { key: 'vencidos', label: 'Vencidos (R$)', cls: 'text-rose-600' },
  { key: 'vencemHoje', label: 'Vencem hoje (R$)', cls: 'text-orange-600' },
  { key: 'aVencer', label: 'A vencer (R$)', cls: 'text-blue-600' },
  { key: 'recebidos', label: 'Recebidos (R$)', cls: 'text-emerald-600' },
  { key: 'total', label: 'Total do período (R$)', cls: 'text-[#024756]' },
] as const

export function ReceberKpis({ values }: { values: ReceberKpiValues }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#e6e6e6] border border-[#e6e6e6] rounded-lg overflow-hidden bg-white">
      {items.map((it) => (
        <Card key={it.key} className="rounded-none border-0 shadow-none py-4 px-3 text-center">
          <p className="text-xs text-muted-foreground font-medium">{it.label}</p>
          <p className={`text-lg font-bold mt-1 ${it.cls}`}>{brl(Number(values[it.key] ?? 0))}</p>
        </Card>
      ))}
    </div>
  )
}
