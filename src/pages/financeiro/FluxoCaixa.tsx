import { Calendar as CalendarIcon, ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const WEEKS_MOCK = [
  {
    period: 'Semana 1 (01 - 07 Mar)',
    entradas: 15000,
    saidas: 8500,
    saldo: 6500,
  },
  {
    period: 'Semana 2 (08 - 14 Mar)',
    entradas: 22000,
    saidas: 12000,
    saldo: 10000,
  },
  {
    period: 'Semana 3 (15 - 21 Mar)',
    entradas: 5000,
    saidas: 18000,
    saldo: -13000,
  },
  {
    period: 'Semana 4 (22 - 31 Mar)',
    entradas: 35000,
    saidas: 9000,
    saldo: 26000,
  },
]

export default function FluxoCaixa() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fluxo de Caixa Projetado</h1>
          <p className="text-muted-foreground">
            Visão consolidada de Entradas x Saídas por período.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <CalendarIcon className="mr-2 h-4 w-4" /> Março 2026
          </Button>
          <Button className="bg-accent text-white">Exportar Relatório</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {WEEKS_MOCK.map((week, idx) => (
          <Card key={idx} className={week.saldo < 0 ? 'border-rose-200 bg-rose-50/30' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-medium">
                {week.period}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-4">
                <span className={week.saldo < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                  R$ {week.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
                <p className="text-xs text-muted-foreground font-normal mt-1">Saldo do Período</p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center text-emerald-600">
                  <span className="flex items-center">
                    <ArrowUpRight className="h-3 w-3 mr-1" /> Entradas
                  </span>
                  <span>R$ {week.entradas.toLocaleString('pt-BR')}</span>
                </div>
                <div className="flex justify-between items-center text-rose-600">
                  <span className="flex items-center">
                    <ArrowDownRight className="h-3 w-3 mr-1" /> Saídas
                  </span>
                  <span>R$ {week.saidas.toLocaleString('pt-BR')}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resumo Acumulado do Mês</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-32 flex items-center justify-center border-2 border-dashed rounded-lg text-muted-foreground">
            Gráfico de evolução do saldo diário (Requer expansão do componente)
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
