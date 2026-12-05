import { useState, useEffect, useMemo } from 'react'
import { Search, Filter, TrendingUp } from 'lucide-react'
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { withCompanyFilter, withCompany } from '@/lib/company'
import { NovaVendaModal } from '@/components/pdv/NovaVendaModal'

export default function VendasVendedor() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [sales, setSales] = useState<any[]>([])
  const [sellers, setSellers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])

  const loadData = async () => {
    try {
      const [sData, selData, pData] = await Promise.all([
        pb.collection('sales').getFullList({
          expand: 'seller_id',
          filter: withCompanyFilter(),
        }),
        pb.collection('sellers').getFullList({ filter: withCompanyFilter() }),
        pb.collection('products').getFullList({ filter: withCompanyFilter() }),
      ])
      setSales(sData)
      setSellers(selData)
      setProducts(pData)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('sales', loadData)
  useRealtime('sellers', loadData)
  useRealtime('products', loadData)

  const handleSaveVenda = async (novaVenda: any) => {
    try {
      const sale = await pb.collection('sales').create(
        withCompany({
          user_id: user?.id,
          total: novaVenda.total,
          payment_method: novaVenda.paymentMethod,
          status: 'Concluída',
          seller_id: novaVenda.sellerId || null,
        }),
      )
      for (const item of novaVenda.items) {
        await pb.collection('sale_items').create(
          withCompany({
            user_id: user?.id,
            sale_id: sale.id,
            product_id: item.productId || null,
            quantity: item.qty,
            unit_price: item.price,
            total_price: item.qty * item.price,
          }),
        )
        if (item.productId) {
          try {
            const p = await pb.collection('products').getOne(item.productId)
            await pb.collection('products').update(item.productId, {
              stock: (Number(p.stock) || 0) - item.qty,
            })
          } catch (e) {
            console.error(e)
          }
        }
      }
      toast({ title: 'Venda registrada', className: 'bg-emerald-50 border-emerald-200' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const vendas = useMemo(() => {
    const groups: Record<string, any> = {}
    sellers.forEach((s) => {
      groups[s.id] = { id: s.id, nome: s.name, qtd: 0, total: 0, ticket: 0 }
    })
    sales.forEach((sale) => {
      if (sale.seller_id && groups[sale.seller_id]) {
        groups[sale.seller_id].qtd += 1
        groups[sale.seller_id].total += sale.total
      }
    })
    return Object.values(groups)
      .map((g) => ({
        ...g,
        ticket: g.qtd > 0 ? g.total / g.qtd : 0,
      }))
      .sort((a, b) => b.total - a.total)
  }, [sales, sellers])

  const totalGeral = vendas.reduce((acc, v) => acc + v.total, 0)
  const totalQtd = vendas.reduce((acc, v) => acc + v.qtd, 0)

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Vendas por Vendedor</h1>
          <p className="text-muted-foreground">Relatório de volume e desempenho da equipe.</p>
        </div>
        <NovaVendaModal onSave={handleSaveVenda} sellers={sellers} products={products} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-[#e6e6e6]">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Vendas
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#024756]">{totalQtd}</div>
            <p className="text-xs text-muted-foreground mt-1">Volume acumulado no período</p>
          </CardContent>
        </Card>

        <Card className="border-[#e6e6e6]">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Receita Total
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#024756]">
              R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Soma de todas as vendas</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Vendedor</TableHead>
                <TableHead className="text-center">Qtd. Vendas</TableHead>
                <TableHead className="text-right">Receita Total</TableHead>
                <TableHead className="text-right">Ticket Médio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendas.map((vendedor) => (
                <TableRow key={vendedor.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-[#e6e6e6] text-[#024756] text-xs font-semibold">
                          {vendedor.nome
                            .split(' ')
                            .map((n: string) => n[0])
                            .join('')
                            .substring(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <p className="font-medium text-[#024756]">{vendedor.nome}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-medium">{vendedor.qtd}</TableCell>
                  <TableCell className="text-right font-semibold text-[#024756]">
                    R$ {vendedor.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground font-medium">
                    R$ {vendedor.ticket.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              ))}
              {vendas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    Nenhum dado encontrado.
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
