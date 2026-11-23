import { useState, useEffect, useMemo } from 'react'
import { Percent } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { withCompanyFilter } from '@/lib/company'

export default function Comissoes() {
  const [sales, setSales] = useState<any[]>([])

  const loadData = async () => {
    try {
      const data = await pb.collection('sales').getFullList({
        expand: 'seller_id',
        filter: withCompanyFilter(),
      })
      setSales(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('sales', loadData)
  useRealtime('sellers', loadData)

  const commissionData = useMemo(() => {
    const groups: Record<string, any> = {}

    sales.forEach((sale) => {
      if (sale.seller_id && sale.expand?.seller_id) {
        const seller = sale.expand.seller_id
        if (!groups[seller.id]) {
          groups[seller.id] = {
            id: seller.id,
            vendedor: seller.name,
            vendas: 0,
            valorTotal: 0,
            comissao: 0,
            rate: seller.commission_percentage || 0,
          }
        }
        groups[seller.id].vendas += 1
        groups[seller.id].valorTotal += sale.total
        groups[seller.id].comissao += sale.total * ((seller.commission_percentage || 0) / 100)
      }
    })

    return Object.values(groups).sort((a, b) => b.valorTotal - a.valorTotal)
  }, [sales])

  const totalComissions = commissionData.reduce((acc, curr) => acc + curr.comissao, 0)
  const totalSalesVal = commissionData.reduce((acc, curr) => acc + curr.valorTotal, 0)

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Comissões de Vendas</h1>
          <p className="text-muted-foreground">
            Apuração de comissionamento sobre vendas reais do sistema.
          </p>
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
              Base de Cálculo (Faturamento)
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
                <TableHead className="text-center">Vendas Concluídas</TableHead>
                <TableHead className="text-right">Faturamento</TableHead>
                <TableHead className="text-right">Taxa</TableHead>
                <TableHead className="text-right">Comissão Calculada</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {commissionData.map((data) => (
                <TableRow key={data.id}>
                  <TableCell className="font-medium text-[#024756]">{data.vendedor}</TableCell>
                  <TableCell className="text-center">{data.vendas}</TableCell>
                  <TableCell className="text-right">
                    R$ {data.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{data.rate}%</TableCell>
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
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Nenhuma venda comissionável localizada.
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
