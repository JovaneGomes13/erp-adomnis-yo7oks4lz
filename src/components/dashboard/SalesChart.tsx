import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp } from 'lucide-react'
import type { SalesPoint } from '@/services/dashboard-charts'

const chartConfig = {
  // Identidade Adomnis: laranja #D96B27 (venda no sistema) e verde-petróleo
  // #024756 (NFS-e importada). Nenhum azul.
  sales: {
    label: 'Vendas no sistema',
    color: '#D96B27',
  },
  imported: {
    label: 'NFS-e importadas',
    color: '#024756',
  },
} satisfies ChartConfig

type Props = { data: SalesPoint[] }

export function SalesChart({ data: chartData }: Props) {
  return (
    <Card className="border-[#e6e6e6] shadow-sm">
      <CardHeader className="border-b border-[#e6e6e6] pb-4 bg-[#fdfdfd] rounded-t-lg">
        <CardTitle className="text-lg font-semibold text-[#024756] flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#024756]" />
          Gráfico de Vendas
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Faturamento por mês — inclui vendas registradas no sistema e NFS-e importadas (emitidas
          fora do sistema).
        </p>
      </CardHeader>
      <CardContent className="pt-6">
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart
            accessibilityLayer
            data={chartData}
            margin={{
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
            }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e6e6e6" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `R$${value}`}
              width={80}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {/* Empilhado: cada mês mostra quanto veio de venda no sistema e
                quanto veio de NFS-e importada — a origem fica visível. */}
            <Bar
              dataKey="sales"
              stackId="faturamento"
              fill="var(--color-sales)"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey="imported"
              stackId="faturamento"
              fill="var(--color-imported)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
