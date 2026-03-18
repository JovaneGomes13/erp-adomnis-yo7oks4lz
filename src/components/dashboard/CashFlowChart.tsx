import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const chartData = [
  { date: '01/Mar', inflow: 4000, outflow: 2400 },
  { date: '05/Mar', inflow: 3000, outflow: 1398 },
  { date: '10/Mar', inflow: 2000, outflow: 9800 },
  { date: '15/Mar', inflow: 2780, outflow: 3908 },
  { date: '20/Mar', inflow: 1890, outflow: 4800 },
  { date: '25/Mar', inflow: 2390, outflow: 3800 },
  { date: '30/Mar', inflow: 3490, outflow: 4300 },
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
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader>
        <CardTitle>Fluxo de Caixa</CardTitle>
        <CardDescription>Histórico de entradas e saídas dos últimos 30 dias</CardDescription>
      </CardHeader>
      <CardContent>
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
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `R$${value}`}
              width={60}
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
