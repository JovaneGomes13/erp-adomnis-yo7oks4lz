import { useState, useMemo } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { CHART_OF_ACCOUNTS } from '@/stores/useFinancialStore'

type LancaType = 'payable' | 'receivable'

export function NovoLancamentoModal({
  type,
  onSave,
}: {
  type: LancaType
  onSave: (data: any) => void
}) {
  const [open, setOpen] = useState(false)
  const [accountId, setAccountId] = useState('')
  const [status, setStatus] = useState('Pendente')

  const isPagar = type === 'payable'

  const filteredAccounts = useMemo(() => {
    const targetType = isPagar ? 'out' : 'in'
    return CHART_OF_ACCOUNTS.map((group) => ({
      ...group,
      accounts: group.accounts.filter((acc) => acc.type === targetType || acc.type === 'both'),
    })).filter((group) => group.accounts.length > 0)
  }, [isPagar])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    let accountName = ''
    CHART_OF_ACCOUNTS.forEach((group) => {
      group.accounts.forEach((acc) => {
        if (acc.id === accountId) accountName = acc.name
      })
    })

    const payload = {
      id: Date.now().toString(),
      description: formData.get('description'),
      value: parseFloat(formData.get('value') as string),
      dueDate: formData.get('dueDate'),
      ...(isPagar
        ? { paymentDate: formData.get('actionDate') }
        : { receiptDate: formData.get('actionDate') }),
      accountId,
      accountName,
      status,
    }

    onSave(payload)
    setOpen(false)
    setAccountId('')
    setStatus('Pendente')
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          className={
            isPagar
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }
        >
          <Plus className="mr-2 h-4 w-4" /> {isPagar ? 'Nova Conta a Pagar' : 'Novo Recebimento'}
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-[425px] border-[#e6e6e6]">
        <SheetHeader>
          <SheetTitle className="text-[#024756]">
            {isPagar ? 'Nova Conta a Pagar' : 'Novo Lançamento (Receita)'}
          </SheetTitle>
          <SheetDescription>
            {isPagar
              ? 'Preencha os dados da despesa para inclusão nas obrigações.'
              : 'Registre uma nova previsão de entrada ou recebimento.'}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <div className="space-y-2">
            <Label>Descrição / Origem</Label>
            <Input
              name="description"
              placeholder={isPagar ? 'Ex: Compra de Equipamentos' : 'Nome do cliente ou origem'}
              required
              className="border-[#e6e6e6]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Valor (R$)</Label>
              <Input
                name="value"
                type="number"
                step="0.01"
                placeholder="0,00"
                required
                className="border-[#e6e6e6]"
              />
            </div>
            <div className="space-y-2">
              <Label>Vencimento / Previsão</Label>
              <Input name="dueDate" type="date" required className="border-[#e6e6e6]" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Categoria (Plano de Contas)</Label>
            <Select value={accountId} onValueChange={setAccountId} required>
              <SelectTrigger className="border-[#e6e6e6]">
                <SelectValue placeholder="Selecione a classificação..." />
              </SelectTrigger>
              <SelectContent>
                {filteredAccounts.map((group) => (
                  <SelectGroup key={group.group}>
                    <SelectLabel className="bg-muted/50 py-1 text-xs">{group.group}</SelectLabel>
                    {group.accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.id} - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus} required>
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  {isPagar ? (
                    <>
                      <SelectItem value="Pago">Pago</SelectItem>
                      <SelectItem value="Atrasado">Atrasado</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="Recebido">Recebido</SelectItem>
                      <SelectItem value="Atrasado">Atrasado</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{isPagar ? 'Data Pagamento' : 'Data Recebimento'} (Opc.)</Label>
              <Input name="actionDate" type="date" className="border-[#e6e6e6]" />
            </div>
          </div>

          <Button
            type="submit"
            className={`w-full mt-4 ${isPagar ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white`}
          >
            Salvar Lançamento
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  )
}
