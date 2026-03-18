import { useState } from 'react'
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
import { NovaVendaModal } from '@/components/pdv/NovaVendaModal'
import { registerSaleInInventory } from '@/stores/useInventoryStore'
import { addMovement } from '@/stores/useFinancialStore'
import { formatDate } from '@/stores/main'

const MOCK_VENDAS = [
  { id: 1, nome: 'João Silva', qtd: 45, total: 4520.5, ticket: 100.45 },
  { id: 2, nome: 'Maria Santos', qtd: 38, total: 3890.0, ticket: 102.36 },
  { id: 3, nome: 'Pedro Costa', qtd: 12, total: 1150.0, ticket: 95.83 },
  { id: 4, nome: 'Ana Oliveira', qtd: 64, total: 7200.0, ticket: 112.5 },
]

export default function VendasVendedor() {
  const [vendas, setVendas] = useState(MOCK_VENDAS)
  const { toast } = useToast()

  const handleSaveVenda = (novaVenda: any) => {
    const updatedVendas = vendas.map((v) => {
      if (v.id === 1) {
        return {
          ...v,
          qtd: v.qtd + novaVenda.qtd,
          total: v.total + novaVenda.total,
          ticket: (v.total + novaVenda.total) / (v.qtd + novaVenda.qtd),
        }
      }
      return v
    })

    setVendas(updatedVendas)

    const itemsForKardex = novaVenda.items.map((i: any) => ({
      productId: i.productId,
      qty: i.qty,
      document: `Venda Vendedor`,
    }))
    registerSaleInInventory(itemsForKardex)

    addMovement({
      id: Date.now(),
      date: formatDate(new Date()),
      desc: 'Venda por Vendedor',
      accountName: 'Vendas de Produtos',
      method: 'Múltiplos',
      val: novaVenda.total,
      type: 'in',
      status: 'Confirmado',
    })

    toast({
      title: 'Venda Lançada e Computada',
      description: 'A venda foi registrada e o estoque deduzido.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const totalGeral = vendas.reduce((acc, v) => acc + v.total, 0)
  const totalQtd = vendas.reduce((acc, v) => acc + v.qtd, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Vendas por Vendedor</h1>
          <p className="text-muted-foreground">
            Relatório de volume e desempenho da equipe comercial.
          </p>
        </div>
        <NovaVendaModal onSave={handleSaveVenda} />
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
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar vendedor..." className="pl-9 border-[#e6e6e6]" />
            </div>
            <div className="flex gap-2">
              <Select defaultValue="semanal">
                <SelectTrigger className="w-[180px] border-[#e6e6e6]">
                  <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="Período" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="diario">Hoje</SelectItem>
                  <SelectItem value="semanal">Últimos 7 dias</SelectItem>
                  <SelectItem value="mensal">Este mês</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-[#fdfdfd]">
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
                            .map((n) => n[0])
                            .join('')}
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
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
