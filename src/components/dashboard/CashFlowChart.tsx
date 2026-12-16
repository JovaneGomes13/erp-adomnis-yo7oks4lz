import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart } from 'lucide-react'
import type { CashFlowBundle } from '@/services/dashboard-charts'
import { TrendBadge, trendOf } from './TrendBadge'

const chartConfig = {
  // Identidade Adomnis: entradas laranja (#D96B27), saídas verde-petróleo (#024756).
  inflow: {
    label: 'Entradas',
    color: '#D96B27',
  },
  outflow: {
    label: 'Saídas',
    color: '#024756',
  },
  prevInflow: {
    label: 'Entradas (período anterior)',
    color: '#D96B27',
  },
  prevOutflow: {
    label: 'Saídas (período anterior)',
    color: '#024756',
  },
} satisfies ChartConfig

type Props = {
  /** Série do período atual + série fantasma do período anterior equivalente. */
  data: CashFlowBundle
  /** Label do comparativo para o badge de variação (ex.: "vs. 7 dias anteriores"). */
  prevLabel?: string
}

export function CashFlowChart({ data, prevLabel }: Props) {
  const { series: chartData, prevSeries } = data
  const prevTotals = prevSeries.reduce(
    (acc, p) => {
      acc.in += p.prevInflow || 0
      acc.out += p.prevOutflow || 0
      return acc
    },
    { in: 0, out: 0 },
  )
  const curTotals = chartData.reduce(
    (acc, p) => {
      acc.in += p.inflow || 0
      acc.out += p.outflow || 0
      return acc
    },
    { in: 0, out: 0 },
  )
  const temComparativo = prevSeries.length > 0 && prevTotals.in + prevTotals.out > 0
  const trend = temComparativo ? trendOf(curTotals.in, prevTotals.in) : null

  return (
    <Card className="border-[#e6e6e6] shadow-sm">
      <CardHeader className="border-b border-[#e6e6e6] pb-4 bg-[#fdfdfd] rounded-t-lg">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <CardTitle className="text-lg font-semibold text-[#024756] flex items-center gap-2">
              <LineChart className="w-5 h-5 text-[#024756]" />
              Fluxo de Caixa
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Entradas e saídas no período, com a sombra do período anterior equivalente para
              comparação visual.
            </p>
          </div>
          {temComparativo && trend && (
            <TrendBadge trend={trend} label={prevLabel ? `Entradas ${prevLabel}` : 'Entradas'} />
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <AreaChart
            accessibilityLayer
            data={chartData}
            margin={{ left: 0, right: 0, top: 0, bottom: 0 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e6e6e6" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `R$${value}`}
              width={80}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <defs>
              <linearGradient id="fillInflow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-inflow)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-inflow)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="fillOutflow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-outflow)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-outflow)" stopOpacity={0} />
              </linearGradient>
            </defs>
            {/* Período anterior: traço pontilhado, sem preenchimento — sombra
                de comparação, não dado corrente. */}
            <Area
              dataKey="prevInflow"
              type="monotone"
              fill="transparent"
              stroke="var(--color-prevInflow)"
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <Area
              dataKey="prevOutflow"
              type="monotone"
              fill="transparent"
              stroke="var(--color-prevOutflow)"
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <Area
              dataKey="outflow"
              type="monotone"
              fill="url(#fillOutflow)"
              fillOpacity={1}
              stroke="var(--color-outflow)"
              strokeWidth={2}
            />
            <Area
              dataKey="inflow"
              type="monotone"
              fill="url(#fillInflow)"
              fillOpacity={1}
              stroke="var(--color-inflow)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
