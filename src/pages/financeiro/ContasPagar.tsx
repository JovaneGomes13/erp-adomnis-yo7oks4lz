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
    desc: 'Aluguel Escritório',
    cat: 'Infraestrutura',
    vencimento: '15/03/2026',
    valor: 3500.0,
    status: 'Atrasado',
  },
  {
    id: '2',
    desc: 'AWS Cloud',
    cat: 'Tecnologia',
    vencimento: '18/03/2026',
    valor: 1250.4,
    status: 'Pendente',
  },
  {
    id: '3',
    desc: 'Internet Corporativa',
    cat: 'Infraestrutura',
    vencimento: '10/03/2026',
    valor: 350.0,
    status: 'Pago',
  },
]

export default function ContasPagar() {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setOpen(false)
    toast({
      title: 'Conta Registrada',
      description: 'A conta a pagar foi adicionada com sucesso.',
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Pago':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Pago</Badge>
      case 'Atrasado':
        return <Badge variant="destructive">Atrasado</Badge>
      default:
        return <Badge className="bg-amber-500 hover:bg-amber-600">Pendente</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contas a Pagar</h1>
          <p className="text-muted-foreground">Gerencie suas obrigações financeiras.</p>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button className="bg-accent hover:bg-accent/90">
              <Plus className="mr-2 h-4 w-4" /> Novo Lançamento
            </Button>
          </SheetTrigger>
          <SheetContent className="sm:max-w-[425px]">
            <SheetHeader>
              <SheetTitle>Nova Conta a Pagar</SheetTitle>
              <SheetDescription>
                Preencha os dados do documento para inclusão no fluxo.
              </SheetDescription>
            </SheetHeader>
            <form onSubmit={handleSave} className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input placeholder="Ex: Compra de Equipamentos" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor (R$)</Label>
                  <Input type="number" step="0.01" placeholder="0,00" required />
                </div>
                <div className="space-y-2">
                  <Label>Vencimento</Label>
                  <Input type="date" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="infra">Infraestrutura</SelectItem>
                    <SelectItem value="tech">Tecnologia</SelectItem>
                    <SelectItem value="impostos">Impostos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full mt-4 bg-accent">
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
              <Input placeholder="Filtrar por descrição..." className="pl-8" />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_DATA.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">{conta.desc}</TableCell>
                  <TableCell className="text-muted-foreground">{conta.cat}</TableCell>
                  <TableCell>{conta.vencimento}</TableCell>
                  <TableCell className="text-right font-medium">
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
