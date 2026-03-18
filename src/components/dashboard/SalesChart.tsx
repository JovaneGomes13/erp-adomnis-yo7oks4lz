import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp } from 'lucide-react'

const chartData = [
  { month: 'Out', sales: 42000 },
  { month: 'Nov', sales: 38000 },
  { month: 'Dez', sales: 55000 },
  { month: 'Jan', sales: 31000 },
  { month: 'Fev', sales: 28000 },
  { month: 'Mar', sales: 45000 },
]

const chartConfig = {
  sales: {
    label: 'Vendas',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig

export function SalesChart() {
  return (
    <Card className="border-[#e6e6e6] shadow-sm">
      <CardHeader className="border-b border-[#e6e6e6] pb-4 bg-[#fdfdfd] rounded-t-lg">
        <CardTitle className="text-lg font-semibold text-[#024756] flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#024756]" />
          Gráfico de Vendas
        </CardTitle>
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
            <Bar dataKey="sales" fill="var(--color-sales)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
