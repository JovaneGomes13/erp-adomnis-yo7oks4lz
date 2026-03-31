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
import { createAccountPayable } from '@/services/financial'
import { useToast } from '@/hooks/use-toast'

export function NovaContaPagarModal() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const { toast } = useToast()
  const [suppliers, setSuppliers] = useState<any[]>([])

  useEffect(() => {
    pb.collection('suppliers')
      .getFullList()
      .then(setSuppliers)
      .catch((e) => console.error(e))
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    try {
      await createAccountPayable({
        user_id: user?.id,
        supplier_id: fd.get('supplier_id') || null,
        description: fd.get('description'),
        amount: parseFloat(fd.get('amount') as string),
        due_date: fd.get('due_date') + ' 12:00:00.000Z',
        status: (e.nativeEvent as any).submitter.name === 'pay' ? 'Pago' : 'Pendente',
        category: fd.get('category') || 'Consumo',
      })
      toast({ title: 'Sucesso', description: 'Conta a pagar registrada com sucesso.' })
      setOpen(false)
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button className="bg-rose-600 hover:bg-rose-700 text-white">
          <Plus className="mr-2 h-4 w-4" /> Nova Conta a Pagar
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-[500px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Nova Conta a Pagar</SheetTitle>
          <SheetDescription>Registre uma nova obrigação financeira.</SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <div className="space-y-2">
            <Label>Fornecedor (Opcional)</Label>
            <Select name="supplier_id">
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
            <Input name="description" required placeholder="Ex: Conta de Luz" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data de Vencimento</Label>
              <Input name="due_date" type="date" required />
            </div>
            <div className="space-y-2">
              <Label>Valor (R$)</Label>
              <Input name="amount" type="number" step="0.01" required placeholder="0.00" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Categoria</Label>
            <Select name="category" defaultValue="Consumo">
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
              Salvar (Pendente)
            </Button>
            <Button
              type="submit"
              name="pay"
              className="flex-1 bg-rose-600 hover:bg-rose-700 text-white"
            >
              Salvar e Pagar
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
