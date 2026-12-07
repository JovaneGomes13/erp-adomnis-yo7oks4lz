import { useState, useEffect } from 'react'
import {
  Plus,
  Landmark,
  Archive,
  Edit,
  Trash,
  CreditCard,
  TrendingUp,
  PiggyBank,
  DollarSign,
  Database,
  Briefcase,
} from 'lucide-react'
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
import { pb } from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'

// Rótulos em português para os erros campo a campo do PocketBase
// (ClientResponseError.response.data = { campo: { message } }).
const FIELD_LABELS: Record<string, string> = {
  name: 'Nome (Apelido)',
  bank_name: 'Instituição Financeira',
  agency: 'Agência',
  account_number: 'Número da Conta',
  current_balance: 'Saldo Inicial',
  opening_balance_date: 'Data Inicial do Saldo',
  type: 'Tipo de conta',
  user_id: 'Usuário',
  company: 'Empresa',
}

/** "Failed to create record" → motivo específico campo a campo, em português. */
function describeAccountError(error: unknown): string {
  const data = (error as any)?.response?.data
  if (data && typeof data === 'object') {
    const parts: string[] = []
    for (const [field, detail] of Object.entries(data)) {
      const msg =
        detail && typeof detail === 'object' && 'message' in (detail as any)
          ? String((detail as any).message)
          : String(detail)
      if (msg) parts.push(`${FIELD_LABELS[field] || field}: ${msg}`)
    }
    if (parts.length > 0) return parts.join(' · ')
  }
  return (
    (error as any)?.response?.message ||
    ((error as any)?.message ?? 'Erro inesperado ao salvar a conta.')
  )
}

const ACCOUNT_TYPES = [
  {
    id: 'conta_corrente',
    title: 'Conta corrente',
    desc: 'Conecte sua conta bancária para manter o fluxo de caixa.',
    icon: Landmark,
  },
  {
    id: 'caixinha',
    title: 'Conta Caixinha',
    desc: 'Registre entradas e saídas em dinheiro físico.',
    icon: Archive,
  },
  {
    id: 'cartao_credito',
    title: 'Cartão de crédito',
    desc: 'Centralize faturas e despesas do cartão.',
    icon: CreditCard,
  },
  {
    id: 'investimento',
    title: 'Investimento',
    desc: 'Acompanhe aplicações e rendimentos.',
    icon: TrendingUp,
  },
  {
    id: 'poupanca',
    title: 'Conta poupança',
    desc: 'Controle depósitos e resgates separados.',
    icon: PiggyBank,
  },
  {
    id: 'recebimento',
    title: 'Conta recebimento',
    desc: 'Controle recebíveis de PagBank, Stone, etc.',
    icon: DollarSign,
  },
  {
    id: 'aplicacao',
    title: 'Aplicação automática',
    desc: 'Aplicações automáticas entre contas.',
    icon: Database,
  },
  {
    id: 'outros',
    title: 'Outras contas',
    desc: 'Movimentos específicos como empréstimos.',
    icon: Briefcase,
  },
]

export default function ContasFinanceiras() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [selectedType, setSelectedType] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<any[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)

  const loadData = async () => {
    try {
      const data = await pb.collection('bank_accounts').getFullList({
        sort: '-created',
        filter: withCompanyFilter(),
      })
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
      // O campo "balance" do formulário é o SALDO INICIAL da conta. Na criação
      // define o current_balance; na edição ele corrige o saldo (caso relatado:
      // 0,00 → R$ 100,00 não gravava porque o update nunca enviava o campo).
      // O saldo corrente do dia a dia continua sendo mantido pelo hook
      // on_bank_transaction_balance no backend.
      const data: Record<string, any> = {
        user_id: user?.id,
        name: fd.get('name'),
        type: selectedType,
        bank_name: fd.get('bank_name') || '',
        agency: fd.get('agency') || '',
        account_number: fd.get('account_number') || '',
        opening_balance_date: fd.get('opening_balance_date') || new Date().toISOString(),
        current_balance: parseFloat(fd.get('balance') as string) || 0,
      }

      if (editingId) {
        await pb.collection('bank_accounts').update(editingId, data)
        toast({ title: 'Sucesso', description: 'Conta financeira atualizada.' })
      } else {
        await pb.collection('bank_accounts').create(withCompany(data))
        toast({ title: 'Sucesso', description: 'Conta financeira adicionada.' })
      }

      setOpen(false)
      setTimeout(() => {
        setStep(1)
        setSelectedType(null)
        setEditingId(null)
      }, 300)
    } catch (e: any) {
      toast({
        title: 'Erro ao salvar conta',
        description: describeAccountError(e),
        variant: 'destructive',
      })
    }
  }

  const handleEdit = (account: any) => {
    setEditingId(account.id)
    setSelectedType(account.type)
    setStep(2)
    setOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja excluir esta conta?')) return
    try {
      await pb.collection('bank_accounts').delete(id)
      toast({ title: 'Sucesso', description: 'Conta financeira excluída.' })
    } catch (e: any) {
      // O hook on_bank_account_protect bloqueia a exclusão de contas com
      // movimentações (400 do servidor) — mostra o motivo real, não falha genérica.
      toast({
        title: 'Exclusão não permitida',
        description: describeAccountError(e),
        variant: 'destructive',
      })
    }
  }

  // current_balance é number NULLABLE no schema (bank_accounts): normaliza antes
  // de formatar — um saldo null/undefined lançava TypeError e derrubava a rota
  // /financeiro/contas no ErrorBoundary. Mesma proteção do Dashboard.
  const totalBalance = accounts.reduce(
    (acc, account) => acc + (Number(account?.current_balance) || 0),
    0,
  )
  const saldoOf = (conta: any) =>
    (Number(conta?.current_balance) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
  const isCaixinha = selectedType === 'caixinha'

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas Bancárias</h1>
          <p className="text-muted-foreground">Gerencie o saldo de suas contas e caixa.</p>
        </div>

        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o)
            if (!o)
              setTimeout(() => {
                setStep(1)
                setSelectedType(null)
              }, 300)
          }}
        >
          <DialogTrigger asChild>
            <Button className="bg-[#024756] hover:bg-[#024756]/90 text-white shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> Nova Conta
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden">
            {step === 1 ? (
              <div className="p-6 space-y-6">
                <DialogHeader>
                  <DialogTitle>Escolha o tipo de conta</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {ACCOUNT_TYPES.slice(0, 3).map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedType(t.id)}
                      className={cn(
                        'border rounded-md p-4 cursor-pointer transition-colors flex flex-col gap-2',
                        selectedType === t.id
                          ? 'border-[#024756] bg-[#024756]/5'
                          : 'hover:border-gray-300',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-medium">
                          <div
                            className={cn(
                              'w-4 h-4 rounded-full border flex items-center justify-center',
                              selectedType === t.id ? 'border-[#024756]' : 'border-gray-300',
                            )}
                          >
                            {selectedType === t.id && (
                              <div className="w-2 h-2 bg-[#024756] rounded-full" />
                            )}
                          </div>
                          {t.title}
                        </div>
                        <t.icon className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <p className="text-xs text-muted-foreground">{t.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-medium">Outras opções:</p>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    {ACCOUNT_TYPES.slice(3).map((t) => (
                      <div
                        key={t.id}
                        onClick={() => setSelectedType(t.id)}
                        className={cn(
                          'border rounded-md p-3 cursor-pointer transition-colors',
                          selectedType === t.id
                            ? 'border-[#024756] bg-[#024756]/5'
                            : 'hover:border-gray-300',
                        )}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <div
                            className={cn(
                              'w-3 h-3 rounded-full border flex items-center justify-center',
                              selectedType === t.id ? 'border-[#024756]' : 'border-gray-300',
                            )}
                          >
                            {selectedType === t.id && (
                              <div className="w-1.5 h-1.5 bg-[#024756] rounded-full" />
                            )}
                          </div>
                          <span className="text-sm font-medium">{t.title}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-tight">{t.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <DialogFooter className="border-t pt-4">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    disabled={!selectedType}
                    onClick={() => setStep(2)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Continuar
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <DialogHeader>
                  <DialogTitle>
                    Detalhes da Conta: {ACCOUNT_TYPES.find((t) => t.id === selectedType)?.title}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Nome (Apelido)</Label>
                    <Input name="name" required placeholder="Ex: Conta Principal" />
                  </div>
                  {!isCaixinha && (
                    <>
                      <div className="space-y-2">
                        <Label>Instituição Financeira</Label>
                        <Input name="bank_name" placeholder="Ex: Itaú, Nubank" />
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
                    </>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>
                        {editingId
                          ? 'Saldo Inicial (R$) — correção manual do saldo'
                          : 'Saldo Inicial (R$)'}
                      </Label>
                      <Input
                        name="balance"
                        type="number"
                        step="0.01"
                        required
                        defaultValue={
                          editingId
                            ? Number(accounts.find((a) => a.id === editingId)?.current_balance) || 0
                            : 0
                        }
                      />
                      {editingId && (
                        <p className="text-xs text-muted-foreground">
                          Editar este campo ajusta o saldo da conta. As movimentações (extrato,
                          conciliação e DRE) permanecem intactas.
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Data Inicial do Saldo *</Label>
                      <Input
                        name="opening_balance_date"
                        type="date"
                        required
                        defaultValue={
                          editingId
                            ? accounts
                                .find((a) => a.id === editingId)
                                ?.opening_balance_date?.substring(0, 10)
                            : new Date().toISOString().substring(0, 10)
                        }
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter className="pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setStep(1)
                      if (editingId) setOpen(false)
                    }}
                  >
                    {editingId ? 'Cancelar' : 'Voltar'}
                  </Button>
                  <Button type="submit" className="bg-[#024756] hover:bg-[#024756]/90 text-white">
                    Salvar Conta
                  </Button>
                </DialogFooter>
              </form>
            )}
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
                <TableHead>Tipo</TableHead>
                <TableHead>Instituição</TableHead>
                <TableHead className="text-right">Saldo Atual</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium text-[#024756]">{conta.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {ACCOUNT_TYPES.find((t) => t.id === conta.type)?.title || 'Conta'}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {conta.type === 'caixinha' ? '-' : conta.bank_name || '-'}
                  </TableCell>
                  <TableCell className="text-right font-bold text-lg text-foreground">
                    R$ {saldoOf(conta)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-[#024756]"
                        onClick={() => handleEdit(conta)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-rose-600"
                        onClick={() => handleDelete(conta.id)}
                      >
                        <Trash className="w-4 h-4" />
                      </Button>
                    </div>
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
