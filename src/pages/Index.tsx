import { Link } from 'react-router-dom'
import {
  Plus,
  ArrowUpCircle,
  ArrowDownCircle,
  Wallet,
  ArrowRight,
  Store,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CashFlowChart } from '@/components/dashboard/CashFlowChart'
import { SalesChart } from '@/components/dashboard/SalesChart'
import useInventoryStore from '@/stores/useInventoryStore'

const FinancialStatusCard = ({
  title,
  type,
  overdue,
  today,
}: {
  title: string
  type: 'receber' | 'pagar'
  overdue: string
  today: string
}) => (
  <Card className="flex flex-col border-[#e6e6e6] shadow-sm overflow-hidden">
    <CardHeader className="pb-3 border-b border-[#e6e6e6] bg-[#fdfdfd]">
      <CardTitle className="text-lg font-semibold text-[#024756] flex items-center justify-between">
        <div className="flex items-center gap-2">
          {type === 'receber' ? (
            <ArrowUpCircle className="text-emerald-500 w-5 h-5" />
          ) : (
            <ArrowDownCircle className="text-rose-500 w-5 h-5" />
          )}
          {title}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-[#024756]"
        >
          <ArrowRight className="w-4 h-4" />
        </Button>
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-5 flex-1 flex flex-col justify-center gap-5">
      <div className="flex justify-between items-center group cursor-pointer">
        <span className="text-muted-foreground font-medium group-hover:text-[#024756] transition-colors">
          Vencidos
        </span>
        <span className="text-rose-600 font-bold text-lg">R$ {overdue}</span>
      </div>
      <div className="flex justify-between items-center group cursor-pointer">
        <span className="text-muted-foreground font-medium group-hover:text-[#024756] transition-colors">
          Vencem hoje
        </span>
        <span className="text-foreground font-bold text-lg">R$ {today}</span>
      </div>
    </CardContent>
  </Card>
)

const BankAccountsCard = () => (
  <Card className="flex flex-col h-full border-[#e6e6e6] shadow-sm overflow-hidden">
    <CardHeader className="pb-3 border-b border-[#e6e6e6] bg-[#fdfdfd]">
      <CardTitle className="text-lg font-semibold text-[#024756] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-[#024756]" />
          Contas
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-[#024756]"
        >
          <ArrowRight className="w-4 h-4" />
        </Button>
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-5 flex-1 flex flex-col">
      <div className="space-y-4 flex-1">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#fceea7] flex items-center justify-center text-xs font-bold text-[#937107]">
              BB
            </div>
            <span className="font-medium text-sm text-muted-foreground">Banco do Brasil</span>
          </div>
          <span className="font-semibold text-foreground">R$ 45.200,00</span>
        </div>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#fed7aa] flex items-center justify-center text-xs font-bold text-[#c2410c]">
              IT
            </div>
            <span className="font-medium text-sm text-muted-foreground">Itaú</span>
          </div>
          <span className="font-semibold text-foreground">R$ 62.150,00</span>
        </div>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#e9d5ff] flex items-center justify-center text-xs font-bold text-[#6b21a8]">
              NU
            </div>
            <span className="font-medium text-sm text-muted-foreground">Nubank PJ</span>
          </div>
          <span className="font-semibold text-foreground">R$ 17.150,00</span>
        </div>
      </div>
      <div className="mt-5 pt-4 border-t border-[#e6e6e6] flex justify-between items-center bg-[#fdfdfd] -mx-6 px-6 -mb-6 pb-6 rounded-b-lg">
        <span className="font-medium text-muted-foreground">Saldo Total</span>
        <span className="font-bold text-xl text-[#024756]">R$ 124.500,00</span>
      </div>
    </CardContent>
  </Card>
)

const StockAlertsCard = () => {
  const { products } = useInventoryStore()
  const lowStockProducts = products.filter((p) => p.currentStock <= p.minStock)

  return (
    <Card className="flex flex-col h-full border-[#e6e6e6] shadow-sm overflow-hidden">
      <CardHeader className="pb-3 border-b border-[#e6e6e6] bg-rose-50/30">
        <CardTitle className="text-lg font-semibold text-rose-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Alertas de Estoque
          </div>
          {lowStockProducts.length > 0 && (
            <Badge variant="destructive" className="font-bold">
              {lowStockProducts.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 flex-1 overflow-auto max-h-[300px]">
        {lowStockProducts.length > 0 ? (
          <Table>
            <TableHeader className="bg-muted/30 sticky top-0">
              <TableRow>
                <TableHead className="text-xs font-semibold">Produto</TableHead>
                <TableHead className="text-right text-xs font-semibold">Atual</TableHead>
                <TableHead className="text-right text-xs font-semibold">Mínimo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lowStockProducts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium text-sm py-2">
                    <span className="line-clamp-1" title={p.name}>
                      {p.name}
                    </span>
                  </TableCell>
                  <TableCell className="text-right py-2">
                    <span className="text-rose-600 font-bold px-1.5 py-0.5 bg-rose-50 rounded-md">
                      {p.currentStock}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-sm py-2">
                    {p.minStock}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-8 text-center text-muted-foreground flex flex-col items-center gap-3 h-full justify-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-500/50" />
            <div>
              <p className="font-medium text-emerald-700">Estoque regularizado</p>
              <p className="text-xs mt-1">Nenhum item operando abaixo do nível mínimo.</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function Index() {
  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-6 rounded-xl border border-[#e6e6e6] shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[#024756] tracking-tight">Visão Geral</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Acompanhe a saúde financeira da sua empresa hoje.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <Button
            variant="outline"
            className="flex-1 sm:flex-none border-[#024756] text-[#024756] hover:bg-[#024756]/5 transition-all"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Despesa
          </Button>
          <Button
            asChild
            className="flex-1 sm:flex-none bg-accent text-white hover:bg-accent/90 shadow-sm transition-all"
          >
            <Link to="/pdv">
              <Plus className="w-4 h-4 mr-2" />
              Nova Venda
            </Link>
          </Button>
          <Button
            asChild
            className="flex-1 sm:flex-none bg-[#024756] text-white hover:bg-[#024756]/90 shadow-sm transition-all"
          >
            <Link to="/pdv">
              <Store className="w-4 h-4 mr-2" />
              Abrir PDV
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <FinancialStatusCard title="A Receber" type="receber" overdue="4.500,00" today="1.200,00" />
        <FinancialStatusCard title="A Pagar" type="pagar" overdue="850,00" today="3.450,00" />
        <BankAccountsCard />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CashFlowChart />
          <SalesChart />
        </div>
        <div className="xl:col-span-1 h-full">
          <StockAlertsCard />
        </div>
      </div>
    </div>
  )
}
