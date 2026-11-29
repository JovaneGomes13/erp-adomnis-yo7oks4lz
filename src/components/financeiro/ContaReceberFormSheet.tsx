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
import { createAccountReceivable, updateAccountReceivable } from '@/services/financial'
import { withCompanyFilter, withCompany, strictCompanyFilter } from '@/lib/company'

export function ContaReceberFormSheet({ modal, onClose, onSuccess, toast }: any) {
  const { user } = useAuth()
  const [customers, setCustomers] = useState<any[]>([])
  const [sellers, setSellers] = useState<any[]>([])
  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const { open, mode, record } = modal
  const [condition, setCondition] = useState('A vista')

  useEffect(() => {
    if (open) {
      pb.collection('customers')
        .getFullList({ filter: withCompanyFilter() })
        .then(setCustomers)
        .catch(() => {})
      pb.collection('sellers')
        .getFullList({ filter: withCompanyFilter() })
        .then(setSellers)
        .catch(() => {})
      pb.collection('bank_accounts')
        .getFullList({ filter: withCompanyFilter() })
        .then(setBankAccounts)
        .catch(() => {})
      pb.collection('financial_categories')
        .getFullList({ filter: strictCompanyFilter("type='Receita'") })
        .then(setCategories)
        .catch(() => {})
    }
  }, [open])

  const leafCategories = categories.filter(
    (c) => !categories.some((child) => child.parent_id === c.id),
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    // O segundo botão (name="receive") cria o título já com baixa (status Recebido)
    const isReceive = (e.nativeEvent as any).submitter?.name === 'receive'

    const desc = fd.get('description') as string
    const saleNum = fd.get('sale_number') as string
    const compDateRaw = fd.get('competence_date') as string
    const totalAmount = parseFloat(fd.get('amount') as string) || 0
    // Relations vazias devem ser omitidas (não enviadas como '' ou null inválido)
    const category_id = fd.get('category_id') || undefined
    const customer_id = fd.get('customer_id') || undefined
    const bank_account_id = fd.get('bank_account_id') || undefined

    // A baixa (status Recebido) exige conta bancária — validada também no backend
    if (isReceive && !bank_account_id) {
      toast({
        title: 'Erro',
        description: 'Selecione a Conta Bancária / Caixa para receber o título.',
        variant: 'destructive',
      })
      return
    }

    try {
      if (mode === 'edit') {
        const fullDesc = saleNum ? `Venda #${saleNum} - ${desc}` : desc
        await updateAccountReceivable(record.id, {
          description: fullDesc,
          amount: totalAmount,
          due_date: fd.get('due_date') + ' 12:00:00.000Z',
          competence_date: compDateRaw ? compDateRaw + ' 12:00:00.000Z' : '',
          customer_id,
          category_id,
          bank_account_id,
          status: record.status,
        })
        toast({ title: 'Atualizado', description: 'Recebimento atualizado.' })
      } else {
        const installments =
          condition === 'Parcelado' ? parseInt(fd.get('installments') as string) || 1 : 1
        // 1 parcela = vencimento único a prazo (sem sufixo 1/1 e sem tratar como parcelamento)
        const isInstallment = condition === 'Parcelado' && installments > 1
        const baseDateStr = fd.get('due_date') as string
        const [year, month, day] = baseDateStr.split('-').map(Number)
        const amountPerInst = totalAmount / installments

        let saleId = null
        if (fd.get('seller_id')) {
          const sale = await pb.collection('sales').create(
            withCompany({
              user_id: user?.id,
              total: totalAmount,
              payment_method: fd.get('payment_method'),
              status: 'Concluída',
              seller_id: fd.get('seller_id') || undefined,
            }),
          )
          saleId = sale.id
        }

        for (let i = 0; i < installments; i++) {
          const d = new Date(Date.UTC(year, month - 1 + i, day, 12, 0, 0))
          const fullDesc = `${saleNum ? `Venda #${saleNum} - ` : ''}${desc} ${isInstallment ? `(${i + 1}/${installments})` : ''}`
          // Somente a 1ª parcela entra recebida quando o usuário clicou em
          // "Salvar e Receber" — as demais ficam pendentes normalmente.
          await createAccountReceivable({
            user_id: user?.id,
            customer_id,
            category_id,
            bank_account_id,
            description: fullDesc,
            amount: amountPerInst,
            due_date: d.toISOString(),
            competence_date: compDateRaw ? compDateRaw + ' 12:00:00.000Z' : '',
            status: isReceive && i === 0 ? 'Recebido' : 'Pendente',
            sale_id: saleId,
          })
        }
        toast({
          title: 'Sucesso',
          description: isReceive
            ? 'Registro criado e recebimento dado baixa.'
            : 'Registro de recebimento criado.',
        })
      }
      onSuccess()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const defaultDate = record?.due_date
    ? record.due_date.split(' ')[0]
    : new Date().toISOString().split('T')[0]
  const defaultCompetence = record?.competence_date ? record.competence_date.split(' ')[0] : ''
  const defaultDesc = record?.description?.replace(/Venda #\w+ - /, '') || ''

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[550px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {mode === 'create' ? 'Novo Recebimento / Venda' : 'Editar Lançamento'}
          </SheetTitle>
          <SheetDescription>Registre as entradas previstas no caixa.</SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Número da venda</Label>
              <Input
                name="sale_number"
                placeholder="Ex: 00124 (Auto se vazio)"
                disabled={mode === 'edit'}
              />
            </div>
            <div className="space-y-2">
              <Label>Vendedor</Label>
              <Select name="seller_id" disabled={mode === 'edit'}>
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
            <Label>Cliente</Label>
            <Select name="customer_id" defaultValue={record?.customer_id || undefined}>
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
            <Label>Descrição / Natureza</Label>
            <Input
              name="description"
              required
              defaultValue={defaultDesc}
              placeholder="Ex: Venda de Mercadorias"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Vencimento *</Label>
              <Input name="due_date" type="date" required defaultValue={defaultDate} />
            </div>
            <div className="space-y-2">
              <Label>Competência</Label>
              <Input name="competence_date" type="date" defaultValue={defaultCompetence} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Valor Total (R$) *</Label>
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
              <Label>Categoria Analítica *</Label>
              <Select name="category_id" defaultValue={record?.category_id || undefined}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {leafCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Conta Bancária / Caixa</Label>
            <Select name="bank_account_id" defaultValue={record?.bank_account_id || undefined}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {bankAccounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {mode === 'create' && (
            <div className="grid grid-cols-2 gap-4 border-t pt-4">
              <div className="space-y-2">
                <Label>Condição</Label>
                <Select value={condition} onValueChange={setCondition} name="payment_method">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A vista">À vista (Pix/Dinheiro)</SelectItem>
                    <SelectItem value="Parcelado">Parcelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {condition === 'Parcelado' && (
                <div className="space-y-2">
                  <Label>Parcelas (1 = vencimento único)</Label>
                  <Input
                    name="installments"
                    type="number"
                    min="1"
                    max="48"
                    defaultValue="2"
                    required
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex gap-4 pt-4">
            <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">
              {mode === 'edit' ? 'Salvar Alterações' : 'Salvar (Pendente)'}
            </Button>
            {mode !== 'edit' && (
              <Button
                type="submit"
                name="receive"
                className="flex-1 bg-teal-700 hover:bg-teal-800 text-white"
              >
                Salvar e Receber
              </Button>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
