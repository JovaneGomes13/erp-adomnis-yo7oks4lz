import { useState, useMemo } from 'react'
import { Percent, Calendar as CalendarIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import useFinancialStore from '@/stores/useFinancialStore'

export default function Comissoes() {
  const { receivables } = useFinancialStore()
  const [rate, setRate] = useState<number>(5)
  const [period, setPeriod] = useState('mensal')

  const commissionData = useMemo(() => {
    // Apenas títulos recebidos contam para comissão (regime de caixa)
    const receivedSales = receivables.filter((r) => r.status === 'Recebido' && r.vendedor)

    const groups: Record<string, { vendas: number; valorTotal: number }> = {}

    receivedSales.forEach((sale) => {
      if (!sale.vendedor) return
      if (!groups[sale.vendedor]) {
        groups[sale.vendedor] = { vendas: 0, valorTotal: 0 }
      }
      groups[sale.vendedor].vendas += 1
      groups[sale.vendedor].valorTotal += sale.value
    })

    return Object.entries(groups)
      .map(([vendedor, data]) => ({
        vendedor,
        vendas: data.vendas,
        valorTotal: data.valorTotal,
        comissao: data.valorTotal * (rate / 100),
      }))
      .sort((a, b) => b.valorTotal - a.valorTotal)
  }, [receivables, rate, period])

  const totalComissions = commissionData.reduce((acc, curr) => acc + curr.comissao, 0)
  const totalSalesVal = commissionData.reduce((acc, curr) => acc + curr.valorTotal, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Comissões de Vendas</h1>
          <p className="text-muted-foreground">
            Apuração de comissionamento sobre vendas recebidas.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white p-2 rounded-lg border shadow-sm">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground px-1">Período</Label>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="h-8 w-[140px] text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="diario">Hoje</SelectItem>
                <SelectItem value="semanal">Últimos 7 dias</SelectItem>
                <SelectItem value="mensal">Mês Atual</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground px-1">Taxa Padrão (%)</Label>
            <Input
              type="number"
              className="h-8 w-24 text-sm"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-[#e6e6e6]">
          <CardHeader className="py-4 border-b border-[#e6e6e6]">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
              <Percent className="w-4 h-4 mr-2" /> Comissões a Pagar (Total)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-3xl font-bold text-rose-600">
              R$ {totalComissions.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="border-[#e6e6e6]">
          <CardHeader className="py-4 border-b border-[#e6e6e6]">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Base de Cálculo (Recebimentos)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-3xl font-bold text-[#024756]">
              R$ {totalSalesVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Vendedor</TableHead>
                <TableHead className="text-center">Títulos Recebidos</TableHead>
                <TableHead className="text-right">Total Vendido e Recebido</TableHead>
                <TableHead className="text-right">Comissão Calculada</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {commissionData.map((data, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-medium text-[#024756]">{data.vendedor}</TableCell>
                  <TableCell className="text-center">{data.vendas}</TableCell>
                  <TableCell className="text-right">
                    R$ {data.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-bold text-rose-600">
                    R$ {data.comissao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm">
                      Lançar Pgto
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {commissionData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhuma venda comissionável recebida neste período.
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
