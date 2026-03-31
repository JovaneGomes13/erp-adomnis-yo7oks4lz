import { useState, useEffect } from 'react'
import { Plus, Landmark, ArrowRight } from 'lucide-react'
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'

export default function ContasFinanceiras() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [accounts, setAccounts] = useState<any[]>([])

  const loadData = async () => {
    try {
      const data = await pb.collection('bank_accounts').getFullList()
      setAccounts(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('bank_accounts', loadData)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    try {
      await pb.collection('bank_accounts').create({
        user_id: user?.id,
        name: fd.get('name'),
        bank_name: fd.get('bank_name'),
        agency: fd.get('agency'),
        account_number: fd.get('account_number'),
        current_balance: parseFloat(fd.get('balance') as string) || 0,
      })
      toast({ title: 'Sucesso', description: 'Conta financeira adicionada.' })
      setOpen(false)
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const totalBalance = accounts.reduce((acc, account) => acc + account.current_balance, 0)

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas Bancárias</h1>
          <p className="text-muted-foreground">Gerencie o saldo de suas contas e caixa.</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#024756] hover:bg-[#024756]/90 text-white shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> Nova Conta
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Nova Conta</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Nome (Apelido)</Label>
                <Input name="name" required placeholder="Ex: Conta Itaú Principal" />
              </div>
              <div className="space-y-2">
                <Label>Instituição Financeira</Label>
                <Input name="bank_name" placeholder="Ex: Itaú" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Agência</Label>
                  <Input name="agency" placeholder="Ex: 0001" />
                </div>
                <div className="space-y-2">
                  <Label>Número da Conta</Label>
                  <Input name="account_number" placeholder="Ex: 12345-6" />
                </div>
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
                  Salvar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-[#e6e6e6] bg-[#024756] text-white shadow-md relative overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
              <Landmark className="w-4 h-4" /> Saldo Total Consolidado
            </CardTitle>
            <CardDescription className="text-white/70 text-xs">
              Soma de todas as contas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              R$ {totalBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle className="text-lg">Contas Cadastradas</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Nome da Conta</TableHead>
                <TableHead>Instituição</TableHead>
                <TableHead>Agência / Conta</TableHead>
                <TableHead className="text-right">Saldo Atual</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium text-[#024756]">{conta.name}</TableCell>
                  <TableCell className="text-muted-foreground">{conta.bank_name || '-'}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {conta.agency || '-'} / {conta.account_number || '-'}
                  </TableCell>
                  <TableCell className="text-right font-bold text-lg text-foreground">
                    R$ {conta.current_balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="text-muted-foreground">
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {accounts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhuma conta cadastrada.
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
