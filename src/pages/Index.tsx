import { useState, useEffect } from 'react'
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
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'
import { getAccountsPayable, getAccountsReceivable, getBankAccounts } from '@/services/financial'
import { getSales } from '@/services/sales'
import { getCashFlowData, getSalesChartData } from '@/services/dashboard-charts'
import type { CashFlowPoint, SalesPoint } from '@/services/dashboard-charts'
import { useRealtime } from '@/hooks/use-realtime'

export default function Index() {
  const [cashFlowData, setCashFlowData] = useState<CashFlowPoint[]>([])
  const [salesData, setSalesChartData] = useState<SalesPoint[]>([])
  const [data, setData] = useState({
    payablesToday: 0,
    payablesOverdue: 0,
    receivablesToday: 0,
    receivablesOverdue: 0,
    receivablesUpcoming: 0,
    banks: [] as any[],
    salesToday: 0,
    lowStock: [] as any[],
  })

  const loadData = async () => {
    try {
      const [ap, ar, banks, sales, products] = await Promise.all([
        getAccountsPayable(),
        getAccountsReceivable(),
        getBankAccounts(),
        getSales(),
        pb.collection('products').getFullList({ filter: withCompanyFilter() }),
      ])

      const todayStr = new Date().toISOString().split('T')[0]
      let pT = 0,
        pO = 0,
        rT = 0,
        rO = 0,
        rU = 0,
        sT = 0

      ap.forEach((p) => {
        if (p.status !== 'Pago') {
          const d = p.due_date.split(' ')[0]
          if (d === todayStr) pT += p.amount
          if (d < todayStr) pO += p.amount
        }
      })

      ar.forEach((r) => {
        if (r.status !== 'Recebido') {
          const d = r.due_date.split(' ')[0]
          if (d === todayStr) rT += r.amount
          if (d < todayStr) rO += r.amount
          if (d > todayStr) rU += r.amount
        }
      })

      sales.forEach((s) => {
        if (s.created.split(' ')[0] === todayStr) sT += s.total
      })

      const lowStock = products.filter((p) => p.stock <= 5)

      setData({
        payablesToday: pT,
        payablesOverdue: pO,
        receivablesToday: rT,
        receivablesOverdue: rO,
        receivablesUpcoming: rU,
        banks,
        salesToday: sT,
        lowStock,
      })
    } catch (e) {
      console.error(e)
    }
  }

  const loadCharts = async () => {
    try {
      const [cashFlow, salesChart] = await Promise.all([getCashFlowData(), getSalesChartData()])
      setCashFlowData(cashFlow)
      setSalesChartData(salesChart)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
    loadCharts()
  }, [])
  useRealtime('accounts_payable', loadData)
  useRealtime('accounts_receivable', loadData)
  useRealtime('bank_accounts', loadData)
  useRealtime('bank_transactions', () => {
    loadData()
    loadCharts()
  })
  useRealtime('sales', loadCharts)

  const bankTotal = data.banks.reduce((acc, b) => acc + b.current_balance, 0)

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
          <div className="flex-1 sm:flex-none flex items-center bg-emerald-50 text-emerald-700 px-4 py-2 rounded-lg font-medium shadow-sm border border-emerald-100">
            <Store className="w-4 h-4 mr-2" /> Vendas PDV Hoje: R${' '}
            {data.salesToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <Button
            asChild
            className="flex-1 sm:flex-none bg-accent text-white hover:bg-accent/90 shadow-sm"
          >
            <Link to="/pdv">
              <Plus className="w-4 h-4 mr-2" /> Nova Venda
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="flex flex-col border-[#e6e6e6] shadow-sm">
          <CardHeader className="pb-3 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <CardTitle className="text-lg font-semibold text-[#024756] flex items-center gap-2">
              <ArrowUpCircle className="text-emerald-500 w-5 h-5" /> A Receber
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 flex-1 flex flex-col justify-center gap-5">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Vencidos</span>
              <span className="text-rose-600 font-bold text-lg">
                R$ {data.receivablesOverdue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Vencem hoje</span>
              <span className="text-foreground font-bold text-lg">
                R$ {data.receivablesToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">A vencer</span>
              <span className="text-foreground font-bold text-lg">
                R$ {data.receivablesUpcoming.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card className="flex flex-col border-[#e6e6e6] shadow-sm">
          <CardHeader className="pb-3 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <CardTitle className="text-lg font-semibold text-[#024756] flex items-center gap-2">
              <ArrowDownCircle className="text-rose-500 w-5 h-5" /> A Pagar
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 flex-1 flex flex-col justify-center gap-5">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Vencidos</span>
              <span className="text-rose-600 font-bold text-lg">
                R$ {data.payablesOverdue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Vencem hoje</span>
              <span className="text-foreground font-bold text-lg">
                R$ {data.payablesToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card className="flex flex-col h-full border-[#e6e6e6] shadow-sm overflow-hidden">
          <CardHeader className="pb-3 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <CardTitle className="text-lg font-semibold text-[#024756] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#024756]" /> Contas Reais
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 flex-1 flex flex-col">
            <div className="space-y-4 flex-1">
              {data.banks.slice(0, 3).map((b) => (
                <div key={b.id} className="flex justify-between items-center">
                  <span className="font-medium text-sm text-muted-foreground">{b.name}</span>
                  <span className="font-semibold text-foreground">
                    R$ {b.current_balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-[#e6e6e6] flex justify-between items-center bg-[#fdfdfd] -mx-6 px-6 -mb-6 pb-6 rounded-b-lg">
              <span className="font-medium text-muted-foreground">Saldo Total</span>
              <span className="font-bold text-xl text-[#024756]">
                R$ {bankTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CashFlowChart data={cashFlowData} />
          <SalesChart data={salesData} />
        </div>
        <div className="xl:col-span-1 h-full">
          <Card className="flex flex-col h-full border-[#e6e6e6] shadow-sm overflow-hidden">
            <CardHeader className="pb-3 border-b border-[#e6e6e6] bg-rose-50/30">
              <CardTitle className="text-lg font-semibold text-rose-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" /> Alertas de Estoque
                </div>
                {data.lowStock.length > 0 && (
                  <Badge variant="destructive" className="font-bold">
                    {data.lowStock.length}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-auto max-h-[300px]">
              {data.lowStock.length > 0 ? (
                <Table>
                  <TableHeader className="bg-muted/30 sticky top-0">
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead className="text-right">Estoque</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.lowStock.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium text-sm">{p.name}</TableCell>
                        <TableCell className="text-right">
                          <span className="text-rose-600 font-bold px-1.5 py-0.5 bg-rose-50 rounded-md">
                            {p.stock}
                          </span>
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
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
