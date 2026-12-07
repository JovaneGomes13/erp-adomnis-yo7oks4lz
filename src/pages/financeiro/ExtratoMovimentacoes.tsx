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
import { isoToBR } from '@/lib/format'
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
import { MonthNavigator, currentMonthValue } from '@/components/financeiro/MonthNavigator'
import { withCompanyFilter } from '@/lib/company'
import { cn } from '@/lib/utils'

/** Valor com sinal de uma movimentação: Entrada soma, Saída subtrai (mesma regra do hook de saldo). */
const signedAmount = (t: any) => {
  const amount = Number(t.amount) || 0
  return t.type === 'Entrada' ? amount : -amount
}

/** Dia (yyyy-MM-dd) de um campo date do PocketBase. */
const dayOf = (value: any) => String(value ?? '').slice(0, 10)

/**
 * Aceita digitação PARCIAL no input de data ("2026", "2026-1", "2026-11-0…")
 * sem quebrar a tela: devolve "" enquanto o valor não é uma data completa e
 * a tela continua com o último período válido (não filtra por data inválida).
 */
function safePartialDate(value: string): string {
  if (!value) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const d = new Date(`${value}T00:00:00`)
  return Number.isNaN(d.getTime()) ? '' : value
}

/**
 * Data do PocketBase ("2026-01-05 12:00:00.000Z") → Date local do dia.
 * Nunca lança: devolve null para valor vazio/inválido (exibição segura).
 */
function safeDay(value: any): Date | null {
  const day = dayOf(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const d = new Date(`${day}T00:00:00`)
  return Number.isNaN(d.getTime()) ? null : d
}

const fmtDay = (value: any) => {
  const d = safeDay(value)
  return d ? format(d, 'dd/MM/yyyy') : '—'
}

export default function ExtratoMovimentacoes() {
  const [periodType, setPeriodType] = useState('este_mes')
  const [customStart, setCustomStart] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [customEnd, setCustomEnd] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'))
  // Alternador "Por mês": navegação ‹ › entre meses, sem digitar nada.
  const [selectedMonth, setSelectedMonth] = useState(currentMonthValue())

  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState('all')

  const [transactions, setTransactions] = useState<any[]>([])
  const [openPayables, setOpenPayables] = useState<any[]>([])
  const [openReceivables, setOpenReceivables] = useState<any[]>([])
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
      case 'por_mes': {
        // "2026-11" → primeiro/último dia do mês escolhido pelas setas ‹ ›.
        const [y, m] = selectedMonth.split('-').map(Number)
        if (!y || !m || m < 1 || m > 12) {
          return {
            start: format(startOfMonth(today), 'yyyy-MM-dd 00:00:00'),
            end: format(endOfMonth(today), 'yyyy-MM-dd 23:59:59'),
          }
        }
        return {
          start: format(new Date(y, m - 1, 1), 'yyyy-MM-dd 00:00:00'),
          end: format(new Date(y, m, 0), 'yyyy-MM-dd 23:59:59'),
        }
      }
      case 'personalizado': {
        // Digitação parcial: mantém o último intervalo válido (não filtra com
        // datas vazias — um intervalo vazio esvaziaria o extrato na tela).
        // Sentinelas sempre VÁLIDAS para new Date() (0000-01-01 é Invalid Date
        // e format() do date-fns lança "Invalid time value" → tela branca).
        const s = safePartialDate(customStart) || '1900-01-01'
        const e = safePartialDate(customEnd) || '2999-12-31'
        return { start: `${s} 00:00:00`, end: `${e} 23:59:59` }
      }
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
      const accountFilter =
        selectedAccount !== 'all' ? ` && bank_account_id = '${selectedAccount}'` : ''

      const accounts = await pb.collection('bank_accounts').getFullList({
        filter: withCompanyFilter(),
      })
      setBankAccounts(accounts)

      // Saldo real vem das movimentações bancárias (o mesmo dado que o hook de saldo usa).
      // Todo o histórico é lido para calcular o saldo inicial do período.
      const [txs, p, r] = await Promise.all([
        pb.collection('bank_transactions').getFullList({
          sort: 'date,created',
          expand: 'bank_account_id,receivable_id,payable_id',
          filter: withCompanyFilter(),
        }),
        // Títulos Pendentes são apenas indicadores "em aberto"; não entram no saldo.
        pb.collection('accounts_payable').getFullList({
          filter: withCompanyFilter(
            `status = 'Pendente' && due_date >= '${start}' && due_date <= '${end}'${accountFilter}`,
          ),
        }),
        pb.collection('accounts_receivable').getFullList({
          filter: withCompanyFilter(
            `status = 'Pendente' && due_date >= '${start}' && due_date <= '${end}'${accountFilter}`,
          ),
        }),
      ])
      setTransactions(txs)
      setOpenPayables(p)
      setOpenReceivables(r)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [periodType, customStart, customEnd, selectedAccount, selectedMonth])
  useRealtime('bank_transactions', loadData)
  useRealtime('accounts_payable', loadData)
  useRealtime('accounts_receivable', loadData)
  useRealtime('bank_accounts', loadData)

  const range = getDateRange()
  const startDay = dayOf(range.start)
  const endDay = dayOf(range.end)

  const statement = useMemo(() => {
    const scopeIds: string[] =
      selectedAccount === 'all' ? bankAccounts.map((a) => a.id) : [selectedAccount]
    const scoped = transactions
      .filter((t) => scopeIds.includes(t.bank_account_id))
      .sort(
        (a, b) =>
          dayOf(a.date).localeCompare(dayOf(b.date)) ||
          String(a.created).localeCompare(String(b.created)),
      )

    // Saldo inicial = saldo atual − soma de todas as movimentações (saldo antes da primeira movimentação).
    let running = 0
    for (const acc of bankAccounts) {
      if (!scopeIds.includes(acc.id)) continue
      const accTotal = scoped
        .filter((t) => t.bank_account_id === acc.id)
        .reduce((sum, t) => sum + signedAmount(t), 0)
      running += (Number(acc.current_balance) || 0) - accTotal
    }

    // Movimentações anteriores ao período acumulam o saldo de abertura do período.
    for (const t of scoped) {
      if (dayOf(t.date) < startDay) running += signedAmount(t)
    }
    const startBalance = running

    const rows: any[] = []
    for (const t of scoped) {
      const day = dayOf(t.date)
      if (day < startDay) continue
      if (day > endDay) break
      running += signedAmount(t)
      rows.push({ ...t, runningBalance: running })
    }

    return { startBalance, rows, finalBalance: running }
  }, [transactions, bankAccounts, selectedAccount, startDay, endDay])

  const visibleRows = useMemo(() => {
    const term = searchTerm.toLowerCase()
    return statement.rows.filter((t) => {
      const linked = t.expand?.receivable_id?.description || t.expand?.payable_id?.description || ''
      return (
        String(t.description ?? '')
          .toLowerCase()
          .includes(term) ||
        linked.toLowerCase().includes(term) ||
        String(t.expand?.bank_account_id?.name ?? '')
          .toLowerCase()
          .includes(term)
      )
    })
  }, [statement, searchTerm])

  const kpis = useMemo(() => {
    let recReal = 0,
      despReal = 0
    statement.rows.forEach((t) => {
      if (t.type === 'Entrada') recReal += Number(t.amount) || 0
      else despReal += Number(t.amount) || 0
    })
    const recAberto = openReceivables.reduce((s, r) => s + (Number(r.amount) || 0), 0)
    const despAberto = openPayables.reduce((s, p) => s + (Number(p.amount) || 0), 0)
    return { recAberto, recReal, despAberto, despReal, finalBalance: statement.finalBalance }
  }, [statement, openPayables, openReceivables])

  const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })

  return (
    <div className="space-y-2 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#024756]">
            Extrato de movimentações
          </h1>
          <p className="text-xs text-muted-foreground">
            Acompanhe as entradas e saídas realizadas das contas bancárias no período.
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3 items-end bg-white px-3 py-2 border rounded-lg shadow-sm">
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
              <SelectItem value="por_mes">Por mês</SelectItem>
              <SelectItem value="personalizado">Personalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {periodType === 'por_mes' && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Mês de referência</span>
            <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
          </div>
        )}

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
          <CardContent className="px-3 py-1.5 text-center">
            <p className="text-xs text-muted-foreground">Receitas em aberto (R$)</p>
            <p className="text-base font-bold leading-tight text-emerald-600">
              {fmt(kpis.recAberto)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 border-r shadow-none">
          <CardContent className="px-3 py-1.5 text-center">
            <p className="text-xs text-muted-foreground">Receitas realizadas (R$)</p>
            <p className="text-base font-bold leading-tight text-emerald-600">
              {fmt(kpis.recReal)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 border-r shadow-none">
          <CardContent className="px-3 py-1.5 text-center">
            <p className="text-xs text-muted-foreground">Despesas em aberto (R$)</p>
            <p className="text-base font-bold leading-tight text-rose-600">
              {fmt(kpis.despAberto)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 border-r shadow-none hidden md:block">
          <CardContent className="px-3 py-1.5 text-center">
            <p className="text-xs text-muted-foreground">Despesas realizadas (R$)</p>
            <p className="text-base font-bold leading-tight text-rose-600">{fmt(kpis.despReal)}</p>
          </CardContent>
        </Card>
        <Card className="rounded-none border-0 shadow-none bg-[#024756]/5 hidden md:block">
          <CardContent className="px-3 py-1.5 text-center">
            <p className="text-xs font-semibold text-[#024756]">Saldo final do período (R$)</p>
            <p className="text-lg font-bold leading-tight text-[#024756]">
              {fmt(kpis.finalBalance)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border rounded-lg shadow-sm overflow-hidden [&_th]:py-1 [&_th]:text-xs [&_td]:py-1 [&_td]:text-xs">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="w-12">
                <Input type="checkbox" className="w-4 h-4 shadow-none" />
              </TableHead>
              <TableHead className="w-[120px]">Data</TableHead>
              <TableHead>Resumo do lançamento</TableHead>
              <TableHead className="w-[120px]">Tipo</TableHead>
              <TableHead className="text-right w-[140px]">Valor (R$)</TableHead>
              <TableHead className="text-right w-[140px]">Saldo (R$)</TableHead>
              <TableHead className="w-[100px] text-center">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow className="bg-muted/10">
              <TableCell />
              <TableCell className="text-sm text-muted-foreground">{fmtDay(startDay)}</TableCell>
              <TableCell className="text-sm italic text-muted-foreground" colSpan={3}>
                Saldo anterior ao período
              </TableCell>
              <TableCell className="text-right font-medium">
                {fmt(statement.startBalance)}
              </TableCell>
              <TableCell />
            </TableRow>
            {visibleRows.map((item) => {
              const isEntrada = item.type === 'Entrada'
              const accountName = item.expand?.bank_account_id?.name || 'Conta'
              const linkedLabel = item.expand?.receivable_id
                ? 'Contas a receber'
                : item.expand?.payable_id
                  ? 'Contas a pagar'
                  : 'Movimentação'
              return (
                <TableRow key={item.id}>
                  <TableCell>
                    <Input type="checkbox" className="w-4 h-4 shadow-none" />
                  </TableCell>
                  <TableCell className="text-sm">{fmtDay(item.date)}</TableCell>
                  <TableCell>
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'self-center flex items-center justify-center w-5 h-5 rounded-full bg-opacity-20',
                          isEntrada
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-rose-100 text-rose-600',
                        )}
                      >
                        {isEntrada ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="leading-tight">
                        <p className="font-medium text-[13px] text-foreground">
                          {item.description}
                        </p>
                        <p className="text-[10px] text-muted-foreground leading-tight">
                          {accountName} • {linkedLabel}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        'font-medium',
                        isEntrada
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200',
                      )}
                    >
                      {isEntrada ? 'Entrada' : 'Saída'}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={cn('text-right font-medium', !isEntrada && 'text-rose-600')}
                  >
                    {isEntrada ? '' : '-'}
                    {fmt(Number(item.amount) || 0)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground font-medium">
                    {fmt(item.runningBalance)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs text-[#024756] font-medium"
                    >
                      Ações ▾
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
            {visibleRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  Nenhuma movimentação encontrada para o período.
                </TableCell>
              </TableRow>
            )}
            {visibleRows.length > 0 && (
              <TableRow className="bg-muted/10 font-semibold">
                <TableCell />
                <TableCell />
                <TableCell colSpan={3}>Saldo final do período</TableCell>
                <TableCell className="text-right">{fmt(statement.finalBalance)}</TableCell>
                <TableCell />
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
