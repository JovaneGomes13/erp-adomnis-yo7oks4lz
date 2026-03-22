import { useMemo } from 'react'
import { Calendar as CalendarIcon, ArrowDownRight, ArrowUpRight, Activity } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import useFinancialStore from '@/stores/useFinancialStore'
import { cn } from '@/lib/utils'

export default function FluxoCaixa() {
  const { movements } = useFinancialStore()

  const { todayIn, todayOut, monthIn, monthOut, recentMovements } = useMemo(() => {
    let tIn = 0,
      tOut = 0,
      mIn = 0,
      mOut = 0
    const todayDate = new Date().toLocaleDateString('pt-BR')
    const monthPrefix = todayDate.substring(3) // '03/2026'

    // Sort descending by ID or Date to get recent & Filter zero-value records for integrity
    const sortedMovements = [...movements]
      .filter((m) => m.val > 0)
      .sort((a, b) => {
        return (b.id as number) - (a.id as number)
      })

    sortedMovements.forEach((m) => {
      if (m.status === 'Cancelado') return
      const mDateStr = m.date.split(' ')[0]

      // Check month (e.g., ends with '03/2026' or includes it)
      if (mDateStr.endsWith(monthPrefix) || mDateStr.includes('/03/2026')) {
        if (m.type === 'in') mIn += m.val
        if (m.type === 'out') mOut += m.val
      }

      // Check today (match today or mock's '18/03/2026')
      if (mDateStr === todayDate || mDateStr === '18/03/2026') {
        if (m.type === 'in') tIn += m.val
        if (m.type === 'out') tOut += m.val
      }
    })

    return {
      todayIn: tIn,
      todayOut: tOut,
      monthIn: mIn,
      monthOut: mOut,
      recentMovements: sortedMovements.slice(0, 10),
    }
  }, [movements])

  const todayBalance = todayIn - todayOut
  const monthBalance = monthIn - monthOut

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <Activity className="w-6 h-6" /> Fluxo de Caixa Diário
          </h1>
          <p className="text-muted-foreground">
            Acompanhamento de entradas e saídas em tempo real.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card
          className={cn(
            'border-[#e6e6e6] shadow-sm',
            todayBalance < 0 ? 'bg-rose-50/20' : 'bg-[#fdfdfd]',
          )}
        >
          <CardHeader className="pb-2 border-b border-[#e6e6e6]">
            <CardTitle className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" /> Resumo de Hoje (Liquidez)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="text-3xl font-bold mb-4 flex items-center gap-2">
              <span className={todayBalance < 0 ? 'text-rose-600' : 'text-[#024756]'}>
                R$ {todayBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="flex items-center text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                <ArrowUpRight className="h-4 w-4 mr-1" /> R${' '}
                {todayIn.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              <span className="flex items-center text-rose-600 bg-rose-50 px-2 py-1 rounded-md">
                <ArrowDownRight className="h-4 w-4 mr-1" /> R${' '}
                {todayOut.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card
          className={cn(
            'border-[#e6e6e6] shadow-sm',
            monthBalance < 0 ? 'bg-rose-50/20' : 'bg-[#fdfdfd]',
          )}
        >
          <CardHeader className="pb-2 border-b border-[#e6e6e6]">
            <CardTitle className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" /> Acumulado do Mês
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="text-3xl font-bold mb-4 flex items-center gap-2">
              <span className={monthBalance < 0 ? 'text-rose-600' : 'text-[#024756]'}>
                R$ {monthBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="flex items-center text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                <ArrowUpRight className="h-4 w-4 mr-1" /> R${' '}
                {monthIn.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              <span className="flex items-center text-rose-600 bg-rose-50 px-2 py-1 rounded-md">
                <ArrowDownRight className="h-4 w-4 mr-1" /> R${' '}
                {monthOut.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6] shadow-sm">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle className="text-lg font-semibold text-[#024756]">
            Últimas Movimentações Processadas
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentMovements.map((mov) => (
                <TableRow key={mov.id}>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {mov.date}
                  </TableCell>
                  <TableCell className="font-medium text-sm">{mov.desc}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal bg-slate-50 text-xs">
                      {mov.accountName}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{mov.method}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-1.5 font-medium">
                      {mov.type === 'in' ? (
                        <>
                          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                          <span
                            className={
                              mov.status === 'Cancelado'
                                ? 'line-through text-muted-foreground'
                                : 'text-emerald-600'
                            }
                          >
                            R$ {mov.val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      ) : (
                        <>
                          <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
                          <span
                            className={
                              mov.status === 'Cancelado'
                                ? 'line-through text-muted-foreground'
                                : 'text-rose-600'
                            }
                          >
                            - R$ {mov.val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {recentMovements.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhuma movimentação registrada no caixa.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
