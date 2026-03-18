import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart } from 'lucide-react'

const chartData = [
  { date: '01/Mar', inflow: 14000, outflow: 8400 },
  { date: '05/Mar', inflow: 13000, outflow: 11398 },
  { date: '10/Mar', inflow: 12000, outflow: 9800 },
  { date: '15/Mar', inflow: 12780, outflow: 13908 },
  { date: '20/Mar', inflow: 11890, outflow: 8800 },
  { date: '25/Mar', inflow: 12390, outflow: 13800 },
  { date: '30/Mar', inflow: 13490, outflow: 4300 },
]

const chartConfig = {
  inflow: {
    label: 'Entradas',
    color: 'hsl(var(--success))',
  },
  outflow: {
    label: 'Saídas',
    color: 'hsl(var(--destructive))',
  },
} satisfies ChartConfig

export function CashFlowChart() {
  return (
    <Card className="border-[#e6e6e6] shadow-sm">
      <CardHeader className="border-b border-[#e6e6e6] pb-4 bg-[#fdfdfd] rounded-t-lg">
        <CardTitle className="text-lg font-semibold text-[#024756] flex items-center gap-2">
          <LineChart className="w-5 h-5 text-[#024756]" />
          Fluxo de Caixa
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <AreaChart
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
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `R$${value}`}
              width={80}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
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
