import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getSaleItems } from '@/services/sales'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ShoppingBag } from 'lucide-react'

export default function Movimentacao() {
  const [items, setItems] = useState<any[]>([])
  const [filter, setFilter] = useState('all')

  const loadData = async () => {
    try {
      const data = await getSaleItems()
      setItems(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filtered =
    filter === 'all' ? items : items.filter((i) => i.expand?.sale_id?.status === filter)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Relatório de Vendas (PDV)
          </h1>
          <p className="text-muted-foreground">
            Analise as operações e saídas por produto do terminal de vendas.
          </p>
        </div>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] flex flex-row items-center justify-between py-4">
          <div className="flex items-center gap-2 font-medium text-[#024756]">
            <ShoppingBag className="w-5 h-5" /> Itens Vendidos
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Status da Venda" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas Operações</SelectItem>
              <SelectItem value="Finalizada">Vendas Padrão</SelectItem>
              <SelectItem value="Cancelada">Cancelamentos/Devoluções</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead className="text-center">Quantidade</TableHead>
                <TableHead className="text-right">Preço Unit.</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Pgto / Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>{new Date(i.created).toLocaleString('pt-BR')}</TableCell>
                  <TableCell className="font-medium">
                    {i.expand?.product_id?.name || 'Desconhecido'}
                  </TableCell>
                  <TableCell className="text-center">{i.quantity}</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    R$ {i.unit_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    R$ {i.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {i.expand?.sale_id?.payment_method} - {i.expand?.sale_id?.status}
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                    Nenhum registro de venda encontrado.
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
