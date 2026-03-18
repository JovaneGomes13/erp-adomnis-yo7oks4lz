import { ArrowUpRight, ArrowDownRight, DollarSign, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CashFlowChart } from '@/components/dashboard/CashFlowChart'
import { InvoiceStatusChart } from '@/components/dashboard/InvoiceStatusChart'
import { Button } from '@/components/ui/button'

const SummaryCard = ({ title, value, subtext, icon: Icon, trend }: any) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon
        className={`h-4 w-4 ${trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-rose-500' : 'text-blue-500'}`}
      />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{subtext}</p>
    </CardContent>
  </Card>
)

export default function Index() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Saldo Total"
          value="R$ 124.500,00"
          subtext="+2.5% em relação ao mês anterior"
          icon={DollarSign}
        />
        <SummaryCard
          title="Receitas do Mês"
          value="R$ 45.231,89"
          subtext="+12% em relação ao mês anterior"
          icon={ArrowUpRight}
          trend="up"
        />
        <SummaryCard
          title="Despesas do Mês"
          value="R$ 28.120,40"
          subtext="-4% em relação ao mês anterior"
          icon={ArrowDownRight}
          trend="down"
        />
        <SummaryCard
          title="Previsão de Lucro"
          value="R$ 17.111,49"
          subtext="Baseado nas contas a receber"
          icon={TrendingUp}
          trend="up"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-3">
        <CashFlowChart />
        <InvoiceStatusChart />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Próximos Pagamentos</CardTitle>
            <Button variant="link" size="sm" className="text-accent">
              Ver todos
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium">Fornecedor Serviços Tech Ltda</p>
                    <p className="text-sm text-muted-foreground">Vence em {i} dia(s)</p>
                  </div>
                  <div className="font-semibold text-rose-600">- R$ {1500 * i},00</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Próximos Recebimentos</CardTitle>
            <Button variant="link" size="sm" className="text-accent">
              Ver todos
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium">Cliente Corporativo {i} S/A</p>
                    <p className="text-sm text-muted-foreground">Recebimento em {i + 2} dia(s)</p>
                  </div>
                  <div className="font-semibold text-emerald-600">+ R$ {4500 * i},00</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
