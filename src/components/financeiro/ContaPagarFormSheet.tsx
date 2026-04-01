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
import { createAccountPayable, updateAccountPayable } from '@/services/financial'

export function ContaPagarFormSheet({ modal, onClose, onSuccess, toast }: any) {
  const { user } = useAuth()
  const [suppliers, setSuppliers] = useState<any[]>([])
  const { open, mode, record } = modal

  useEffect(() => {
    if (open) {
      pb.collection('suppliers').getFullList().then(setSuppliers).catch(console.error)
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const data = {
      user_id: user?.id,
      supplier_id: fd.get('supplier_id') || null,
      description: fd.get('description'),
      amount: parseFloat(fd.get('amount') as string),
      due_date: fd.get('due_date') + ' 12:00:00.000Z',
      status: (e.nativeEvent as any).submitter.name === 'pay' ? 'Pago' : 'Pendente',
      category: fd.get('category') || 'Consumo',
    }

    try {
      if (mode === 'edit') {
        await updateAccountPayable(record.id, data)
        toast({ title: 'Atualizado', description: 'Lançamento atualizado com sucesso.' })
      } else {
        await createAccountPayable(data)
        toast({ title: 'Criado', description: 'Novo lançamento registrado com sucesso.' })
      }
      onSuccess()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const defaultDate = record?.due_date ? record.due_date.split(' ')[0] : ''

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
              <Label>Vencimento</Label>
              <Input name="due_date" type="date" required defaultValue={defaultDate} />
            </div>
            <div className="space-y-2">
              <Label>Valor (R$)</Label>
              <Input
                name="amount"
                type="number"
                step="0.01"
                required
                defaultValue={record?.amount}
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Categoria</Label>
            <Select name="category" defaultValue={record?.category || 'Consumo'}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Mercadorias para Revenda">Mercadorias</SelectItem>
                <SelectItem value="Matéria Prima">Matéria Prima</SelectItem>
                <SelectItem value="Consumo">Consumo / Despesa</SelectItem>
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
