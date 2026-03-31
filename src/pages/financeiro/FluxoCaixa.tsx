import { useState, useEffect } from 'react'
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
import {
  getAccountsPayable,
  getAccountsReceivable,
  getBankTransactions,
} from '@/services/financial'
import { cn } from '@/lib/utils'

export default function FluxoCaixa() {
  const [data, setData] = useState({
    realizedIn: 0,
    realizedOut: 0,
    projectedIn: 0,
    projectedOut: 0,
    recent: [] as any[],
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        const [payables, receivables, bankTxs] = await Promise.all([
          getAccountsPayable(),
          getAccountsReceivable(),
          getBankTransactions(),
        ])

        let rIn = 0,
          rOut = 0,
          pIn = 0,
          pOut = 0

        // Realized based on Bank Transactions directly (truth)
        bankTxs.forEach((t) => {
          if (t.type === 'Entrada') rIn += t.amount
          else rOut += t.amount
        })

        // Projected based on pending accounts
        payables.forEach((p) => {
          if (p.status === 'Pendente') pOut += p.amount
        })
        receivables.forEach((r) => {
          if (r.status === 'Pendente') pIn += r.amount
        })

        setData({
          realizedIn: rIn,
          realizedOut: rOut,
          projectedIn: pIn,
          projectedOut: pOut,
          recent: bankTxs.slice(0, 10),
        })
      } catch (e) {
        console.error(e)
      }
    }
    loadData()
  }, [])

  const realizedBalance = data.realizedIn - data.realizedOut
  const projectedBalance = data.projectedIn - data.projectedOut

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <Activity className="w-6 h-6" /> Fluxo de Caixa Profissional
          </h1>
          <p className="text-muted-foreground">Visão analítica de saldo realizado e projetado.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card
          className={cn(
            'border-[#e6e6e6] shadow-sm',
            realizedBalance < 0 ? 'bg-rose-50/20' : 'bg-[#fdfdfd]',
          )}
        >
          <CardHeader className="pb-2 border-b border-[#e6e6e6]">
            <CardTitle className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" /> Realizado (Contas Bancárias)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="text-3xl font-bold mb-4 flex items-center gap-2">
              <span className={realizedBalance < 0 ? 'text-rose-600' : 'text-[#024756]'}>
                R$ {realizedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="flex items-center text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                <ArrowUpRight className="h-4 w-4 mr-1" /> R${' '}
                {data.realizedIn.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              <span className="flex items-center text-rose-600 bg-rose-50 px-2 py-1 rounded-md">
                <ArrowDownRight className="h-4 w-4 mr-1" /> R${' '}
                {data.realizedOut.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#e6e6e6] shadow-sm bg-[#fdfdfd]">
          <CardHeader className="pb-2 border-b border-[#e6e6e6]">
            <CardTitle className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" /> Projetado (Títulos Pendentes)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="text-3xl font-bold mb-4 flex items-center gap-2 text-muted-foreground">
              R$ {projectedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="flex items-center text-emerald-600/70 bg-emerald-50/50 px-2 py-1 rounded-md">
                <ArrowUpRight className="h-4 w-4 mr-1" /> R${' '}
                {data.projectedIn.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
              <span className="flex items-center text-rose-600/70 bg-rose-50/50 px-2 py-1 rounded-md">
                <ArrowDownRight className="h-4 w-4 mr-1" /> R${' '}
                {data.projectedOut.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6] shadow-sm">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle className="text-lg font-semibold text-[#024756]">
            Últimas Movimentações Reais
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Conta</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.recent.map((mov) => (
                <TableRow key={mov.id}>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(mov.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {mov.expand?.bank_account_id?.name}
                  </TableCell>
                  <TableCell className="font-medium text-sm">{mov.description}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-1.5 font-medium">
                      {mov.type === 'Entrada' ? (
                        <>
                          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-600">
                            R$ {mov.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      ) : (
                        <>
                          <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
                          <span className="text-rose-600">
                            - R$ {mov.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.recent.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    Nenhuma movimentação bancária registrada.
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
