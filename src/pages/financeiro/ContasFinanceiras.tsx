import { useState } from 'react'
import { Plus, Landmark, PiggyBank, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import useFinancialStore, {
  addFinancialAccount,
  FinancialAccountType,
} from '@/stores/useFinancialStore'

export default function ContasFinanceiras() {
  const { financialAccounts } = useFinancialStore()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    addFinancialAccount({
      id: `acc_${Date.now()}`,
      name: fd.get('name') as string,
      type: fd.get('type') as FinancialAccountType,
      balance: parseFloat(fd.get('balance') as string) || 0,
    })

    toast({
      title: 'Conta Criada',
      description: 'A nova conta financeira foi adicionada com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
    setOpen(false)
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Caixinha':
        return <PiggyBank className="w-4 h-4 text-amber-500" />
      case 'Bancos':
        return <Landmark className="w-4 h-4 text-blue-500" />
      case 'Aplicação':
        return <TrendingUp className="w-4 h-4 text-emerald-500" />
      default:
        return <Landmark className="w-4 h-4" />
    }
  }

  const totalBalance = financialAccounts.reduce((acc, account) => acc + account.balance, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas Financeiras</h1>
          <p className="text-muted-foreground">
            Gerencie seus saldos em bancos, caixinha e aplicações.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#024756] hover:bg-[#024756]/90 text-white">
              <Plus className="mr-2 h-4 w-4" /> Nova Conta
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Nova Conta Financeira</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Nome da Conta</Label>
                <Input name="name" required placeholder="Ex: Banco Bradesco PJ" />
              </div>
              <div className="space-y-2">
                <Label>Tipo de Conta</Label>
                <Select name="type" required defaultValue="Bancos">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Caixinha">Caixinha (Físico)</SelectItem>
                    <SelectItem value="Bancos">Conta Bancária</SelectItem>
                    <SelectItem value="Aplicação">Aplicação / Investimento</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Saldo Inicial (R$)</Label>
                <Input name="balance" type="number" step="0.01" required defaultValue="0.00" />
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-[#024756] hover:bg-[#024756]/90 text-white">
                  Salvar Conta
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-[#e6e6e6] bg-[#024756] text-white">
          <CardHeader className="py-4 border-b border-white/10">
            <CardTitle className="text-sm font-medium opacity-80">
              Saldo Total Consolidado
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-3xl font-bold">
              R$ {totalBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Conta</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Saldo Atual</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {financialAccounts.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(conta.type)}
                      {conta.name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal bg-slate-50 border-[#e6e6e6]">
                      {conta.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium text-[#024756]">
                    R$ {conta.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm">
                      Editar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {financialAccounts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    Nenhuma conta financeira cadastrada.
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
