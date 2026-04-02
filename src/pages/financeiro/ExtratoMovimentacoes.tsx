import { useState, useEffect, useMemo } from 'react'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  startOfYear,
  endOfYear,
  subDays,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Search, ArrowUpRight, ArrowDownRight, Filter, CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'

export default function ExtratoMovimentacoes() {
  const [periodType, setPeriodType] = useState('este_mes')
  const [customStart, setCustomStart] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [customEnd, setCustomEnd] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'))

  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState('all')

  const [payables, setPayables] = useState<any[]>([])
  const [receivables, setReceivables] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')

  const getDateRange = () => {
    const today = new Date()
    switch (periodType) {
      case 'hoje':
        return {
          start: format(today, 'yyyy-MM-dd 00:00:00'),
          end: format(today, 'yyyy-MM-dd 23:59:59'),
        }
      case 'esta_semana':
        return {
          start: format(startOfWeek(today), 'yyyy-MM-dd 00:00:00'),
          end: format(endOfWeek(today), 'yyyy-MM-dd 23:59:59'),
        }
      case 'este_mes':
        return {
          start: format(startOfMonth(today), 'yyyy-MM-dd 00:00:00'),
          end: format(endOfMonth(today), 'yyyy-MM-dd 23:59:59'),
        }
      case 'este_ano':
        return {
          start: format(startOfYear(today), 'yyyy-MM-dd 00:00:00'),
          end: format(endOfYear(today), 'yyyy-MM-dd 23:59:59'),
        }
      case 'ultimos_30_dias':
        return {
          start: format(subDays(today, 30), 'yyyy-MM-dd 00:00:00'),
          end: format(today, 'yyyy-MM-dd 23:59:59'),
        }
      case 'personalizado':
        return { start: `${customStart} 00:00:00`, end: `${customEnd} 23:59:59` }
      default:
        return {
          start: format(startOfMonth(today), 'yyyy-MM-dd 00:00:00'),
          end: format(endOfMonth(today), 'yyyy-MM-dd 23:59:59'),
        }
    }
  }

  const loadData = async () => {
    try {
      const { start, end } = getDateRange()

      const accounts = await pb.collection('bank_accounts').getFullList()
      setBankAccounts(accounts)

      const [p, r] = await Promise.all([
        pb.collection('accounts_payable').getFullList({
          filter: `due_date >= '${start}' && due_date <= '${end}'`,
          expand: 'supplier_id',
        }),
        pb.collection('accounts_receivable').getFullList({
          filter: `due_date >= '${start}' && due_date <= '${end}'`,
          expand: 'customer_id',
        }),
      ])
      setPayables(p)
      setReceivables(r)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [periodType, customStart, customEnd])
  useRealtime('accounts_payable', loadData)
  useRealtime('accounts_receivable', loadData)
  useRealtime('bank_accounts', loadData)

  const unified = useMemo(() => {
    const items = [
      ...payables.map((p) => ({
        id: p.id,
        date: new Date(p.due_date),
        desc: p.description,
        category: p.category || 'Geral',
        entity: p.expand?.supplier_id?.name || 'Não informado',
        status: p.status,
        val: p.amount,
        type: 'expense',
      })),
      ...receivables.map((r) => ({
        id: r.id,
        date: new Date(r.due_date),
        desc: r.description,
        category: 'Vendas',
        entity: r.expand?.customer_id?.name || 'Não informado',
        status: r.status,
        val: r.amount,
        type: 'revenue',
      })),
    ]
    return (
      items
        .filter(
          (i) =>
            i.desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
            i.entity.toLowerCase().includes(searchTerm.toLowerCase()),
        )
        // If we had bank account relationships in payables/receivables, we would filter here.
        // Currently, the mock architecture doesn't strongly bind accounts to payables in the same way,
        // but conceptually this is where `selectedAccount` would filter.
        .sort((a, b) => a.date.getTime() - b.date.getTime())
    )
  }, [payables, receivables, searchTerm, selectedAccount])

  const kpis = useMemo(() => {
    let recAberto = 0,
      recReal = 0,
      despAberto = 0,
      despReal = 0
    unified.forEach((item) => {
      if (item.type === 'revenue') {
        if (item.status === 'Pendente') recAberto += item.val
        if (item.status === 'Recebido') recReal += item.val
      } else {
        if (item.status === 'Pendente') despAberto += item.val
        if (item.status === 'Pago') despReal += item.val
      }
    })
    const total = recAberto + recReal - (despAberto + despReal)
    return { recAberto, recReal, despAberto, despReal, total }
  }, [unified])

  let runningBalance = 0

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Extrato de movimentações
          </h1>
          <p className="text-muted-foreground">Acompanhe todas as entradas e saídas do período.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-end bg-white p-4 border rounded-lg shadow-sm">
        <div className="flex flex-col gap-1.5 w-full md:w-[200px]">
          <span className="text-xs font-medium text-muted-foreground">Período</span>
          <Select value={periodType} onValueChange={setPeriodType}>
            <SelectTrigger className="h-10">
              <CalendarDays className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hoje">Hoje</SelectItem>
              <SelectItem value="esta_semana">Esta semana</SelectItem>
              <SelectItem value="este_mes">Este mês</SelectItem>
              <SelectItem value="este_ano">Este ano</SelectItem>
              <SelectItem value="ultimos_30_dias">Últimos 30 dias</SelectItem>
              <SelectItem value="personalizado">Personalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {periodType === 'personalizado' && (
          <div className="flex items-end gap-2 w-full md:w-auto">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Início</span>
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-10 w-[140px]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Fim</span>
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-10 w-[140px]"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5 flex-1 min-w-[200px]">
          <span className="text-xs font-medium text-muted-foreground">Pesquisar no período</span>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Pesquisar..."
              className="pl-8 h-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5 w-full md:w-[200px]">
          <span className="text-xs font-medium text-muted-foreground">Conta</span>
          <Select value={selectedAccount} onValueChange={setSelectedAccount}>
            <SelectTrigger className="h-10">
              <SelectValue placeholder="Selecionar todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              {bankAccounts.map((acc) => (
                <SelectItem key={acc.id} value={acc.id}>
                  {acc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" className="h-10 whitespace-nowrap">
          Mais filtros <Filter className="ml-2 h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-0 border rounded-lg bg-white overflow-hidden shadow-sm">
        <Card className="rounded-none border-0 border-r shadow-none">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Receitas em aberto (R$)</p>
            <p className="text-lg font-bold text-emerald-600">
              {kpis.recAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 border-r shadow-none">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Receitas realizadas (R$)</p>
            <p className="text-lg font-bold text-emerald-600">
              {kpis.recReal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 border-r shadow-none">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Despesas em aberto (R$)</p>
            <p className="text-lg font-bold text-rose-600">
              {kpis.despAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 border-r shadow-none hidden md:block">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Despesas realizadas (R$)</p>
            <p className="text-lg font-bold text-rose-600">
              {kpis.despReal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 shadow-none bg-blue-50/50 hidden md:block">
          <CardContent className="p-4 text-center">
            <p className="text-xs font-semibold text-blue-900 mb-1">Total do período (R$)</p>
            <p className="text-xl font-bold text-blue-700">
              {kpis.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="w-12">
                <Input type="checkbox" className="w-4 h-4 shadow-none" />
              </TableHead>
              <TableHead className="w-[120px]">Data</TableHead>
              <TableHead>Resumo do lançamento</TableHead>
              <TableHead className="w-[140px]">Situação</TableHead>
              <TableHead className="text-right w-[140px]">Valor (R$)</TableHead>
              <TableHead className="text-right w-[140px]">Saldo (R$)</TableHead>
              <TableHead className="w-[100px] text-center">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {unified.map((item, idx) => {
              runningBalance += item.type === 'revenue' ? item.val : -item.val
              return (
                <TableRow key={`${item.type}-${item.id}`}>
                  <TableCell>
                    <Input type="checkbox" className="w-4 h-4 shadow-none" />
                  </TableCell>
                  <TableCell className="text-sm">{format(item.date, 'dd/MM/yyyy')}</TableCell>
                  <TableCell>
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'mt-1 flex items-center justify-center w-6 h-6 rounded-full bg-opacity-20',
                          item.type === 'revenue'
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-rose-100 text-rose-600',
                        )}
                      >
                        {item.type === 'revenue' ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm text-foreground">{item.desc}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.category} • {item.entity}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        'font-medium',
                        item.status === 'Pendente' || item.status === 'Em Aberto'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200',
                      )}
                    >
                      {item.status === 'Pendente' ? 'Em Aberto' : item.status}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right font-medium',
                      item.type === 'expense' && 'text-rose-600',
                    )}
                  >
                    {item.type === 'expense' ? '-' : ''}
                    {item.val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground font-medium">
                    {runningBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs text-blue-600 font-medium"
                    >
                      Ações ▾
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
            {unified.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  Nenhuma movimentação encontrada para o período.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
