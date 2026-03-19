import { useMemo } from 'react'
import { BarChart3 } from 'lucide-react'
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
import useInventoryStore from '@/stores/useInventoryStore'

export default function CurvaABC() {
  const { products } = useInventoryStore()

  // Generate ABC data based on mock sales (sellPrice * mock_qty)
  const abcData = useMemo(() => {
    // Adicionando um fator de venda simulado aos produtos do inventário para o relatório
    const rawData = products
      .map((p) => {
        // Mock qty sold based on ID to have varied data
        const mockQtySold = p.id === '1' ? 45 : p.id === '2' ? 120 : p.id === '3' ? 12 : 250
        const revenue = p.sellPrice * mockQtySold
        return {
          id: p.id,
          name: p.name,
          qty: mockQtySold,
          revenue,
        }
      })
      .sort((a, b) => b.revenue - a.revenue) // Sort descending by revenue

    const totalRevenue = rawData.reduce((acc, curr) => acc + curr.revenue, 0)
    let cumulativeRevenue = 0

    return rawData.map((item) => {
      cumulativeRevenue += item.revenue
      const perc = (item.revenue / totalRevenue) * 100
      const cumulativePerc = (cumulativeRevenue / totalRevenue) * 100

      let curve = 'C'
      if (cumulativePerc <= 80) curve = 'A'
      else if (cumulativePerc <= 95) curve = 'B'

      return {
        ...item,
        perc,
        cumulativePerc,
        curve,
      }
    })
  }, [products])

  const getCurveBadge = (curve: string) => {
    switch (curve) {
      case 'A':
        return <Badge className="bg-emerald-500 font-bold px-3">Curva A</Badge>
      case 'B':
        return <Badge className="bg-blue-500 font-bold px-3">Curva B</Badge>
      default:
        return (
          <Badge variant="secondary" className="font-bold px-3">
            Curva C
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Relatório Curva ABC</h1>
          <p className="text-muted-foreground">
            Classificação estratégica de produtos por faturamento.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardHeader className="py-3">
            <CardTitle className="text-sm text-emerald-800">Classe A (80% Faturamento)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-700">
              {abcData.filter((d) => d.curve === 'A').length} Produtos
            </p>
          </CardContent>
        </Card>
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader className="py-3">
            <CardTitle className="text-sm text-blue-800">Classe B (15% Faturamento)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-700">
              {abcData.filter((d) => d.curve === 'B').length} Produtos
            </p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-slate-50/50">
          <CardHeader className="py-3">
            <CardTitle className="text-sm text-slate-800">Classe C (5% Faturamento)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-700">
              {abcData.filter((d) => d.curve === 'C').length} Produtos
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
          <h3 className="font-semibold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-muted-foreground" /> Detalhamento de Produtos
          </h3>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent bg-muted/30">
                <TableHead>Produto</TableHead>
                <TableHead className="text-center">Qtd. Vendida</TableHead>
                <TableHead className="text-right">Faturamento (R$)</TableHead>
                <TableHead className="text-right">Partic. (%)</TableHead>
                <TableHead className="text-right">Acumulado (%)</TableHead>
                <TableHead className="text-center">Classificação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {abcData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-center">{item.qty}</TableCell>
                  <TableCell className="text-right font-medium text-[#024756]">
                    R$ {item.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right">{item.perc.toFixed(2)}%</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {item.cumulativePerc.toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-center">{getCurveBadge(item.curve)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
