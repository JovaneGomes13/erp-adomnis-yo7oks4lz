import { useState } from 'react'
import { Plus, Search, Filter, TrendingUp } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'

const MOCK_VENDAS = [
  { id: 1, nome: 'João Silva', qtd: 45, total: 4520.5, ticket: 100.45 },
  { id: 2, nome: 'Maria Santos', qtd: 38, total: 3890.0, ticket: 102.36 },
  { id: 3, nome: 'Pedro Costa', qtd: 12, total: 1150.0, ticket: 95.83 },
  { id: 4, nome: 'Ana Oliveira', qtd: 64, total: 7200.0, ticket: 112.5 },
]

export default function VendasVendedor() {
  const [open, setOpen] = useState(false)
  const { toast } = useToast()

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setOpen(false)
    toast({
      title: 'Venda Lançada',
      description: 'O registro de venda foi atribuído ao vendedor com sucesso.',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Vendas por Vendedor</h1>
          <p className="text-muted-foreground">
            Relatório de volume e desempenho da equipe comercial.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-accent text-white hover:bg-accent/90">
              <Plus className="mr-2 h-4 w-4" /> Nova Venda
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-[#024756]">Lançamento de Venda</DialogTitle>
              <DialogDescription>Atribua uma venda manual a um vendedor.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Vendedor</Label>
                <Select required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o vendedor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">João Silva</SelectItem>
                    <SelectItem value="2">Maria Santos</SelectItem>
                    <SelectItem value="3">Pedro Costa</SelectItem>
                    <SelectItem value="4">Ana Oliveira</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Cliente</Label>
                <Input placeholder="Nome ou Documento do Cliente" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor Total (R$)</Label>
                  <Input type="number" step="0.01" placeholder="0,00" required />
                </div>
                <div className="space-y-2">
                  <Label>Status Pagamento</Label>
                  <Select required defaultValue="confirmado">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="confirmado">Confirmado</SelectItem>
                      <SelectItem value="pendente">Pendente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-accent text-white">
                  Salvar Venda
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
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
            <div className="text-2xl font-bold text-[#024756]">159</div>
            <p className="text-xs text-muted-foreground mt-1">+12% em relação ao mês anterior</p>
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
              {MOCK_VENDAS.map((vendedor) => (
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
