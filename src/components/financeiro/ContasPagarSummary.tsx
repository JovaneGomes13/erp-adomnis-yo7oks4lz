import { Card, CardContent } from '@/components/ui/card'
import { isBefore, isToday, isAfter, startOfDay, parseISO } from 'date-fns'

export function ContasPagarSummary({ payables }: { payables: any[] }) {
  const today = startOfDay(new Date())
  let vencidos = 0,
    vencemHoje = 0,
    aVencer = 0,
    pagos = 0,
    total = 0

  payables.forEach((p) => {
    total += p.amount
    if (p.status === 'Pago') {
      pagos += p.amount
    } else if (p.status === 'Pendente') {
      const dueDate = startOfDay(parseISO(p.due_date))
      if (isBefore(dueDate, today)) vencidos += p.amount
      else if (isToday(dueDate)) vencemHoje += p.amount
      else if (isAfter(dueDate, today)) aVencer += p.amount
    }
  })

  const format = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <Card className="border-[#e6e6e6] bg-[#fdfdfd]">
        <CardContent className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-sm text-muted-foreground font-medium mb-1">Vencidos (R$)</span>
          <span className="text-xl font-bold text-rose-600">{format(vencidos)}</span>
        </CardContent>
      </Card>
      <Card className="border-[#e6e6e6] bg-[#fdfdfd]">
        <CardContent className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-sm text-muted-foreground font-medium mb-1">Vencem hoje (R$)</span>
          <span className="text-xl font-bold text-rose-500">{format(vencemHoje)}</span>
        </CardContent>
      </Card>
      <Card className="border-[#e6e6e6] bg-[#fdfdfd]">
        <CardContent className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-sm text-muted-foreground font-medium mb-1">A vencer (R$)</span>
          <span className="text-xl font-bold text-[#024756]">{format(aVencer)}</span>
        </CardContent>
      </Card>
      <Card className="border-[#e6e6e6] bg-[#fdfdfd]">
        <CardContent className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-sm text-muted-foreground font-medium mb-1">Pagos (R$)</span>
          <span className="text-xl font-bold text-emerald-600">{format(pagos)}</span>
        </CardContent>
      </Card>
      <Card className="border-[#e6e6e6] bg-slate-50">
        <CardContent className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-sm text-muted-foreground font-medium mb-1">
            Total do período (R$)
          </span>
          <span className="text-xl font-bold text-slate-700">{format(total)}</span>
        </CardContent>
      </Card>
    </div>
  )
}
