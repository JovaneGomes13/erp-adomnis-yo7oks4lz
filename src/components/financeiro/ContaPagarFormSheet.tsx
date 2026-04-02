import { useState, useEffect } from 'react'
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
  SheetDescription,
} from '@/components/ui/sheet'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import {
  createAccountPayable,
  updateAccountPayable,
  createBankTransaction,
} from '@/services/financial'

const PLANO_DE_CONTAS = [
  'Despesas com Pessoal',
  'Impostos e Taxas',
  'Despesas Administrativas',
  'Despesas com Vendas',
  'Despesas Financeiras',
  'Custo da Mercadoria Vendida (CMV)',
  'Matéria Prima',
  'Consumo',
  'Outras Despesas',
]

export function ContaPagarFormSheet({ modal, onClose, onSuccess, toast }: any) {
  const { user } = useAuth()
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const { open, mode, record } = modal

  useEffect(() => {
    if (open) {
      pb.collection('suppliers').getFullList().then(setSuppliers).catch(console.error)
      pb.collection('bank_accounts').getFullList().then(setBankAccounts).catch(console.error)
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const isPay = (e.nativeEvent as any).submitter.name === 'pay'
    const status = isPay ? 'Pago' : 'Pendente'

    const data = {
      user_id: user?.id,
      supplier_id: fd.get('supplier_id') || null,
      bank_account_id: fd.get('bank_account_id') || null,
      description: fd.get('description'),
      amount: parseFloat(fd.get('amount') as string),
      due_date: fd.get('due_date') + ' 12:00:00.000Z',
      competence_date: fd.get('competence_date')
        ? fd.get('competence_date') + ' 12:00:00.000Z'
        : null,
      status,
      category: fd.get('category') || 'Outras Despesas',
    }

    try {
      let savedRecord
      if (mode === 'edit') {
        savedRecord = await updateAccountPayable(record.id, data)
        toast({ title: 'Atualizado', description: 'Lançamento atualizado com sucesso.' })
      } else {
        savedRecord = await createAccountPayable(data)
        toast({ title: 'Criado', description: 'Novo lançamento registrado com sucesso.' })
      }

      if (isPay && data.bank_account_id) {
        const bankAcc = bankAccounts.find((b) => b.id === data.bank_account_id)
        if (bankAcc) {
          await createBankTransaction({
            user_id: user?.id,
            bank_account_id: bankAcc.id,
            payable_id: savedRecord.id,
            description: data.description,
            amount: data.amount,
            date: new Date().toISOString(),
            type: 'Saída',
          })
          await pb.collection('bank_accounts').update(bankAcc.id, {
            current_balance: bankAcc.current_balance - data.amount,
          })
        }
      }

      onSuccess()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const defaultDate = record?.due_date ? record.due_date.split(' ')[0] : ''
  const defaultCompetenceDate = record?.competence_date ? record.competence_date.split(' ')[0] : ''

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[500px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {mode === 'create'
              ? 'Nova Despesa'
              : mode === 'edit'
                ? 'Editar Lançamento'
                : 'Clonar Lançamento'}
          </SheetTitle>
          <SheetDescription>Preencha os dados da obrigação financeira.</SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <div className="space-y-2">
            <Label>Fornecedor (Opcional)</Label>
            <Select name="supplier_id" defaultValue={record?.supplier_id || undefined}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Input
              name="description"
              required
              defaultValue={record?.description}
              placeholder="Ex: Conta de Luz"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Vencimento *</Label>
              <Input name="due_date" type="date" required defaultValue={defaultDate} />
            </div>
            <div className="space-y-2">
              <Label>Competência</Label>
              <Input name="competence_date" type="date" defaultValue={defaultCompetenceDate} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Valor (R$) *</Label>
              <Input
                name="amount"
                type="number"
                step="0.01"
                required
                defaultValue={record?.amount}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>Categoria *</Label>
              <Select name="category" defaultValue={record?.category || 'Outras Despesas'}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLANO_DE_CONTAS.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Conta de Pagamento (Provisão)</Label>
            <Select name="bank_account_id" defaultValue={record?.bank_account_id || undefined}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a conta..." />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name} (R${' '}
                    {b.current_balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-4 pt-4">
            <Button type="submit" name="save" variant="outline" className="flex-1">
              {mode === 'edit' ? 'Salvar Alterações' : 'Salvar (Pendente)'}
            </Button>
            {mode !== 'edit' && (
              <Button
                type="submit"
                name="pay"
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white"
              >
                Salvar e Pagar
              </Button>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
