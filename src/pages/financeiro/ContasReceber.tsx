import { useState } from 'react'
import { Filter, Plus, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'

const MOCK_DATA = [
  {
    id: '1',
    cliente: 'Tech Solutions S/A',
    ref: 'NFe-00123',
    recebimento: '20/03/2026',
    valor: 15500.0,
    status: 'Pendente',
  },
  {
    id: '2',
    cliente: 'Consultoria Alpha',
    ref: 'NFSe-0089',
    recebimento: '12/03/2026',
    valor: 4200.0,
    status: 'Recebido',
  },
  {
    id: '3',
    cliente: 'Varejo Brasil',
    ref: 'Contrato Anual',
    recebimento: '10/03/2026',
    valor: 8900.0,
    status: 'Atrasado',
  },
]

export default function ContasReceber() {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setOpen(false)
    toast({
      title: 'Recebimento Registrado',
      description: 'O lançamento foi adicionado com sucesso.',
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Recebido':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Recebido</Badge>
      case 'Atrasado':
        return <Badge variant="destructive">Atrasado</Badge>
      default:
        return <Badge className="bg-amber-500 hover:bg-amber-600">Aguardando</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contas a Receber</h1>
          <p className="text-muted-foreground">Acompanhe as entradas previstas no caixa.</p>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Plus className="mr-2 h-4 w-4" /> Novo Recebimento
            </Button>
          </SheetTrigger>
          <SheetContent className="sm:max-w-[425px]">
            <SheetHeader>
              <SheetTitle>Novo Lançamento (Receita)</SheetTitle>
              <SheetDescription>Registre uma nova previsão de entrada.</SheetDescription>
            </SheetHeader>
            <form onSubmit={handleSave} className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label>Cliente / Origem</Label>
                <Input placeholder="Nome do cliente" required />
              </div>
              <div className="space-y-2">
                <Label>Referência</Label>
                <Input placeholder="Ex: Fatura #123" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor (R$)</Label>
                  <Input type="number" step="0.01" placeholder="0,00" required />
                </div>
                <div className="space-y-2">
                  <Label>Data Prevista</Label>
                  <Input type="date" required />
                </div>
              </div>
              <Button type="submit" className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700">
                Salvar Lançamento
              </Button>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="flex items-center gap-4 p-4 border-b">
            <div className="relative flex-1 max-w-sm">
              <Input placeholder="Buscar por cliente ou referência..." className="pl-8" />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Referência</TableHead>
                <TableHead>Previsão</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_DATA.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">{conta.cliente}</TableCell>
                  <TableCell className="text-muted-foreground">{conta.ref}</TableCell>
                  <TableCell>{conta.recebimento}</TableCell>
                  <TableCell className="text-right font-medium text-emerald-600">
                    R$ {conta.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>{getStatusBadge(conta.status)}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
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
