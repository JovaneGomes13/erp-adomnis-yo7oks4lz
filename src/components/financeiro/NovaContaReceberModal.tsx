import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from '@/components/ui/sheet'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { useToast } from '@/hooks/use-toast'

export function NovaContaReceberModal() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const { toast } = useToast()

  const [customers, setCustomers] = useState<any[]>([])
  const [sellers, setSellers] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])

  const [condition, setCondition] = useState('A vista')

  useEffect(() => {
    if (!open) return
    pb.collection('customers')
      .getFullList()
      .then(setCustomers)
      .catch(() => {})
    pb.collection('sellers')
      .getFullList()
      .then(setSellers)
      .catch(() => {})
    pb.collection('bank_accounts')
      .getFullList()
      .then(setAccounts)
      .catch(() => {})
    pb.collection('financial_categories')
      .getFullList({ filter: "type='Receita'" })
      .then(setCategories)
      .catch(() => {})
  }, [open])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>, createNew: boolean) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    try {
      const totalAmount = parseFloat(fd.get('amount') as string) || 0

      const sale = await pb.collection('sales').create({
        user_id: user?.id,
        total: totalAmount,
        payment_method: fd.get('payment_method'),
        status: 'Concluída',
        seller_id: fd.get('seller_id') || null,
      })

      const isInstallment = condition === 'Parcelado'
      const installments = isInstallment ? parseInt(fd.get('installments') as string) || 1 : 1
      const baseDateStr = fd.get('due_date') as string
      const [year, month, day] = baseDateStr.split('-').map(Number)

      const amountPerInst = totalAmount / installments

      for (let i = 0; i < installments; i++) {
        const d = new Date(Date.UTC(year, month - 1 + i, day, 12, 0, 0))

        await pb.collection('accounts_receivable').create({
          user_id: user?.id,
          customer_id: fd.get('customer_id') || null,
          category_id: fd.get('category_id') || null,
          sale_id: sale.id,
          description: `${fd.get('description')} ${isInstallment ? `(${i + 1}/${installments})` : ''}`,
          amount: amountPerInst,
          due_date: d.toISOString(),
          status: 'Pendente',
          bank_account_id: fd.get('bank_account_id') || null,
        })
      }

      toast({ title: 'Sucesso', description: 'Venda e recebimentos registrados.' })
      if (createNew) {
        ;(e.target as HTMLFormElement).reset()
        setCondition('A vista')
      } else {
        setOpen(false)
      }
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <Plus className="mr-2 h-4 w-4" /> Nova Venda / Receita
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-[600px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Lançar Venda ou Receita</SheetTitle>
          <SheetDescription>Registre uma nova entrada financeira.</SheetDescription>
        </SheetHeader>
        <form
          onSubmit={(e) => handleSubmit(e, false)}
          id="receivable-form"
          className="space-y-4 mt-6"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data da Venda</Label>
              <Input
                name="due_date"
                type="date"
                required
                defaultValue={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label>Plano de Contas (Categoria)</Label>
              <Select name="category_id">
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cliente</Label>
              <Select name="customer_id">
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Vendedor</Label>
              <Select name="seller_id">
                <SelectTrigger>
                  <SelectValue placeholder="Nenhum" />
                </SelectTrigger>
                <SelectContent>
                  {sellers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Descrição / Natureza da Operação</Label>
            <Input name="description" required placeholder="Ex: Venda de Mercadorias" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Valor Total (R$)</Label>
              <Input
                name="amount"
                type="number"
                step="0.01"
                min="0"
                required
                placeholder="0.00"
                defaultValue="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>Forma de Pagamento</Label>
              <Select name="payment_method" defaultValue="Pix">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pix">Pix</SelectItem>
                  <SelectItem value="Boleto">Boleto</SelectItem>
                  <SelectItem value="Cartão de Crédito">Cartão de Crédito</SelectItem>
                  <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="Transferência">Transferência</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Conta de Recebimento</Label>
              <Select name="bank_account_id">
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Condição</Label>
              <Select value={condition} onValueChange={setCondition}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A vista">À vista</SelectItem>
                  <SelectItem value="Parcelado">Parcelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {condition === 'Parcelado' && (
            <div className="space-y-2">
              <Label>Número de Parcelas</Label>
              <Input name="installments" type="number" min="2" max="48" defaultValue="2" required />
            </div>
          )}

          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={(e) => handleSubmit(e as any, true)}
            >
              Salvar e criar nova
            </Button>
            <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">
              Salvar
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
