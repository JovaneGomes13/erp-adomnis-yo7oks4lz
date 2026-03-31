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
import { createAccountReceivable } from '@/services/financial'
import { useToast } from '@/hooks/use-toast'

export function NovaContaReceberModal() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const { toast } = useToast()
  const [customers, setCustomers] = useState<any[]>([])

  useEffect(() => {
    pb.collection('customers')
      .getFullList()
      .then(setCustomers)
      .catch((e) => console.error(e))
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    try {
      await createAccountReceivable({
        user_id: user?.id,
        customer_id: fd.get('customer_id') || null,
        description: fd.get('description'),
        amount: parseFloat(fd.get('amount') as string),
        due_date: fd.get('due_date') + ' 12:00:00.000Z',
        status: (e.nativeEvent as any).submitter.name === 'receive' ? 'Recebido' : 'Pendente',
      })
      toast({ title: 'Sucesso', description: 'Conta a receber registrada.' })
      setOpen(false)
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <Plus className="mr-2 h-4 w-4" /> Novo Recebimento
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-[500px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Nova Conta a Receber</SheetTitle>
          <SheetDescription>Registre uma previsão de entrada financeira.</SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <div className="space-y-2">
            <Label>Cliente (Opcional)</Label>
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
            <Label>Descrição</Label>
            <Input name="description" required placeholder="Ex: Venda de Licença" />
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
          <div className="flex gap-4 pt-4">
            <Button type="submit" name="save" variant="outline" className="flex-1">
              Salvar (Pendente)
            </Button>
            <Button
              type="submit"
              name="receive"
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Salvar e Receber
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
