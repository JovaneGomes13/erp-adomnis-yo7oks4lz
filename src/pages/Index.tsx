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
import { TrendBadge, trendOf } from '@/components/dashboard/TrendBadge'
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'
import { getAccountsPayable, getAccountsReceivable, getBankAccounts } from '@/services/financial'
import { getSales } from '@/services/sales'
import {
  getCashFlowBundle,
  getSalesChartBundle,
  type CashFlowBundle,
  type SalesChartBundle,
} from '@/services/dashboard-charts'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/hooks/use-auth'
import MeiTrialBanner from '@/components/dashboard/MeiTrialBanner'
import { DashboardPeriodPicker } from '@/components/dashboard/DashboardPeriodPicker'
import { getTrialStatus } from '@/services/mei'
import {
  type DashboardPeriodState,
  dashboardRangeOf,
  dashboardPreviousLabel,
  previousRangeOf,
  loadDashboardPeriod,
  saveDashboardPeriod,
} from '@/services/dashboard-period'
import { dashboardPeriodLabel } from '@/services/dashboard-period'
import type { DateRange } from '@/services/period-filter'
import { dayInRange } from '@/services/period-filter'

// Converte qualquer formato de data (string 'YYYY-MM-DD HH:mm:ss', ISO com 'T',
// ou Date já convertido pelo SDK) em 'YYYY-MM-DD', sem depender do fuso: datas
// gravadas como '2026-11-30 12:00:00.000Z' e '2026-11-22T00:00:00Z' devem cair
// sempre no MESMO dia. Nunca usa new Date(...).toISOString(), que desloca a
// data no fuso de Fortaleza (UTC-3).
function dayOf(value: unknown): string {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(
      value.getDate(),
    ).padStart(2, '0')}`
  }
  return String(value ?? '').slice(0, 10)
}

// 'Hoje' no fuso local do usuário (não UTC), no formato YYYY-MM-DD.
function todayLocal(): string {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(
    n.getDate(),
  ).padStart(2, '0')}`
}

export default function Index() {
  const { company, loading: companyLoading } = useAuth()
  const [cashFlowData, setCashFlowData] = useState<CashFlowBundle | null>(null)
  const [salesData, setSalesChartData] = useState<SalesChartBundle | null>(null)
  // Filtro de período (somente leitura): muda a janela de datas do KPI de
  // vendas e dos gráficos. Persistido em localStorage pelo serviço.
  const [period, setPeriod] = useState<DashboardPeriodState>(() => loadDashboardPeriod())
  const changePeriod = (next: DashboardPeriodState) => {
    setPeriod(next)
    saveDashboardPeriod(next)
  }
  const [salesPrevKpi, setSalesPrevKpi] = useState(0)
  const [data, setData] = useState({
    payablesToday: 0,
    payablesOverdue: 0,
    payablesUpcoming: 0,
    receivablesToday: 0,
    receivablesOverdue: 0,
    receivablesUpcoming: 0,
    banks: [] as any[],
    salesToday: 0,
    lowStock: [] as any[],
  })

  const loadData = async () => {
    try {
      const range = dashboardRangeOf(period)
      const [ap, ar, banks, sales, products, quotesConverted] = await Promise.all([
        getAccountsPayable(),
        getAccountsReceivable(),
        getBankAccounts(),
        getSales(),
        pb.collection('products').getFullList({ filter: withCompanyFilter() }),
        // Vendas nascidas de orçamento aparecem em "A Receber" (título), não no KPI de vendas.
        pb.collection('quotes').getFullList({
          filter: withCompanyFilter('converted_sale_id != ""'),
          fields: 'converted_sale_id',
        }),
      ])
      const saleIdsDeOrcamento = new Set(
        (quotesConverted || []).map((q: any) => String(q.converted_sale_id || '')),
      )

      const todayStr = todayLocal()
      let pT = 0,
        pO = 0,
        pU = 0,
        rT = 0,
        rO = 0,
        rU = 0,
        sT = 0

      // Agregação por registro: um título com data malformada não pode
      // derrubar o dashboard inteiro (antes, um único .split() em null/Date
      // lançava TypeError e o catch silencioso zerava TODOS os cards).
      ap.forEach((p) => {
        try {
          if (p.status !== 'Pago') {
            const d = dayOf(p.due_date)
            if (d === todayStr) pT += Number(p.amount) || 0
            if (d < todayStr) pO += Number(p.amount) || 0
            if (d > todayStr) pU += Number(p.amount) || 0
          }
        } catch (e) {
          console.error('Conta a pagar com dados inválidos', p?.id, e)
        }
      })

      ar.forEach((r) => {
        try {
          if (r.status !== 'Recebido') {
            const d = dayOf(r.due_date)
            if (d === todayStr) rT += Number(r.amount) || 0
            if (d < todayStr) rO += Number(r.amount) || 0
            if (d > todayStr) rU += Number(r.amount) || 0
          }
        } catch (e) {
          console.error('Conta a receber com dados inválidos', r?.id, e)
        }
      })

      // Comparativo do KPI de vendas: MESMAS regras do KPI atual (canceladas e
      // vendas de orçamento fora), sobre o período anterior equivalente — assim
      // a variação % compara igual com igual (e não igual com gráfico).
      const prevRange = previousRangeOf(range)
      let sPrev = 0
      sales.forEach((s) => {
        try {
          // KPI "Vendas de hoje": vendas canceladas e vendas geradas por orçamento
          // não entram (o recebível delas aparece em "A Receber", não aqui).
          if (/cancel/i.test(String(s.status ?? ''))) return
          if (saleIdsDeOrcamento.has(s.id)) return
          const dia = dayOf(s.created)
          if (dia && dayInRange(dia, range)) sT += Number(s.total) || 0
          else if (dia && dayInRange(dia, prevRange)) sPrev += Number(s.total) || 0
        } catch (e) {
          console.error('Venda com dados inválidos', s?.id, e)
        }
      })
      setSalesPrevKpi(sPrev)

      const lowStock = products.filter((p) => Number(p.stock) <= 5)

      // current_balance é number NULLABLE no schema (bank_accounts): um saldo
      // null/undefined aqui derrubava "/" no ErrorBoundary na 1ª renderização
      // (b.current_balance.toLocaleString não existe em null). Normaliza ANTES
      // de chegar ao render — nenhum valor não-numérico sai deste ponto.
      const safeBanks = (Array.isArray(banks) ? banks : []).map((b) => ({
        ...b,
        current_balance: Number(b?.current_balance ?? 0) || 0,
      }))

      setData({
        payablesToday: pT,
        payablesOverdue: pO,
        payablesUpcoming: pU,
        receivablesToday: rT,
        receivablesOverdue: rO,
        receivablesUpcoming: rU,
        banks: safeBanks,
        salesToday: sT,
        lowStock,
      })
    } catch (e) {
      console.error(e)
    }
  }

  const loadCharts = async () => {
    try {
      const range = dashboardRangeOf(period)
      const [cashFlow, salesChart] = await Promise.all([
        getCashFlowBundle(range),
        getSalesChartBundle(range),
      ])
      setCashFlowData(cashFlow)
      setSalesChartData(salesChart)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
    loadCharts()
    // Recarrega quando o período muda (muda a janela de vendas/gráficos).
  }, [period])
  useRealtime('accounts_payable', loadData)
  useRealtime('accounts_receivable', loadData)
  useRealtime('bank_accounts', loadData)
  useRealtime('bank_transactions', () => {
    loadData()
    loadCharts()
  })
  useRealtime('sales', loadCharts)
  // NFS-e importada entra no Gráfico de Vendas: atualiza o gráfico quando uma
  // nota é importada/alterada (somente leitura — nenhum dado é gravado aqui).
  useRealtime('nfse_notes', loadCharts)

  // Defensive duplo: mesmo se um dia um bank escapar da normalização (ex.:
  // realtime chegando entre load e render), o render nunca lança.
  const bankTotal = data.banks.reduce((acc, b) => acc + (Number(b?.current_balance) || 0), 0)
  const bankNameOf = (b: any) => String(b?.name ?? 'Conta')
  const bankBalanceOf = (b: any) =>
    (Number(b?.current_balance) || 0).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
    })

  return (
    <div className="space-y-6 animate-fade-in-up">
      <MeiTrialBanner status={company ? getTrialStatus(company) : null} loading={companyLoading} />
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-6 rounded-xl border border-[#e6e6e6] shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[#024756] tracking-tight">Visão Geral</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Acompanhe a saúde financeira da sua empresa hoje.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <div className="flex-1 sm:flex-none flex items-center bg-[#D96B27]/10 text-[#024756] px-4 py-2 rounded-lg font-medium shadow-sm border border-[#D96B27]/30">
            <Store className="w-4 h-4 mr-2" /> Vendas ({dashboardPeriodLabel(period)}): R${' '}
            {data.salesToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            <TrendBadge
              className="ml-2"
              trend={trendOf(data.salesToday, data.salesPrevKpi)}
              label={`vs. ${dashboardPreviousLabel(period)}`}
            />
          </div>
          <DashboardPeriodPicker value={period} onChange={changePeriod} />
          <Button
            asChild
            className="flex-1 sm:flex-none bg-[#C4510A] text-white hover:bg-[#A84507] shadow-sm"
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
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">A vencer</span>
              <span className="text-foreground font-bold text-lg">
                R$ {data.payablesUpcoming.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
                  <span className="font-medium text-sm text-muted-foreground">{bankNameOf(b)}</span>
                  <span className="font-semibold text-foreground">R$ {bankBalanceOf(b)}</span>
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
          {cashFlowData && (
            <CashFlowChart
              data={cashFlowData}
              prevLabel={`vs. ${dashboardPreviousLabel(period)}`}
            />
          )}
          {salesData && (
            <SalesChart data={salesData} prevLabel={`vs. ${dashboardPreviousLabel(period)}`} />
          )}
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
