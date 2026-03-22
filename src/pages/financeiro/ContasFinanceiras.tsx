import { useState, useMemo } from 'react'
import { Plus, Landmark, PiggyBank, TrendingUp, CreditCard, ArrowRight } from 'lucide-react'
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
  const { financialAccounts, receivables } = useFinancialStore()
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

  // Aggregate Balances to distinguish Immediate Liquidity vs Future Receivables (Cards)
  const liquidezImediata = useMemo(() => {
    return financialAccounts
      .filter((a) => a.type === 'Caixinha' || a.type === 'Bancos')
      .reduce((acc, account) => acc + account.balance, 0)
  }, [financialAccounts])

  const aplicacoes = useMemo(() => {
    return financialAccounts
      .filter((a) => a.type === 'Aplicação')
      .reduce((acc, account) => acc + account.balance, 0)
  }, [financialAccounts])

  const recebiveisCartao = useMemo(() => {
    return receivables
      .filter(
        (r) =>
          r.status === 'Pendente' &&
          (r.description.toLowerCase().includes('cartão') ||
            r.description.toLowerCase().includes('cartao')),
      )
      .reduce((acc, r) => acc + r.value, 0)
  }, [receivables])

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Caixa e Bancos</h1>
          <p className="text-muted-foreground">
            Acompanhe sua liquidez imediata e os recebíveis futuros das vendas de PDV.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#024756] hover:bg-[#024756]/90 text-white shadow-sm">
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
                    <SelectItem value="Caixinha">Caixa Físico (Gaveta)</SelectItem>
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-[#e6e6e6] bg-[#024756] text-white shadow-md relative overflow-hidden">
          <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 rounded-bl-full -mr-10 -mt-10" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium opacity-90 flex items-center gap-2">
              <Landmark className="w-4 h-4" /> Liquidez Imediata (Caixa + Bancos)
            </CardTitle>
            <CardDescription className="text-white/70 text-xs">
              Valores disponíveis para uso hoje
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              R$ {liquidezImediata.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-blue-50/50 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-800 flex items-center gap-2">
              <CreditCard className="w-4 h-4" /> Valores a Receber (Cartões PDV)
            </CardTitle>
            <CardDescription className="text-blue-600/70 text-xs">
              Vendas a prazo pendentes de liquidação
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-700 tracking-tight">
              R$ {recebiveisCartao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/50 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-emerald-800 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Aplicações e Investimentos
            </CardTitle>
            <CardDescription className="text-emerald-600/70 text-xs">
              Reservas financeiras
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-700 tracking-tight">
              R$ {aplicacoes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle className="text-lg">Detalhamento de Contas</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Conta Bancária / Caixa</TableHead>
                <TableHead>Classificação</TableHead>
                <TableHead className="text-right">Saldo Atual Atualizado</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {financialAccounts.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-muted rounded-lg">{getTypeIcon(conta.type)}</div>
                      <span className="text-base text-[#024756]">{conta.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal bg-slate-50 border-[#e6e6e6]">
                      {conta.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-bold text-lg text-foreground">
                    R$ {conta.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-[#024756]"
                    >
                      <ArrowRight className="w-4 h-4" />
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
