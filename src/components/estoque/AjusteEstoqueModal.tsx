import { useState } from 'react'
import { Wrench, Plus, Minus } from 'lucide-react'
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import useInventoryStore, { adjustStock } from '@/stores/useInventoryStore'
import { useToast } from '@/hooks/use-toast'

export function AjusteEstoqueModal() {
  const [open, setOpen] = useState(false)
  const { products } = useInventoryStore()
  const { toast } = useToast()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    const productId = formData.get('productId') as string
    const type = formData.get('type') as 'in' | 'out'
    const qty = parseInt(formData.get('qty') as string, 10)
    const document = formData.get('document') as string

    if (!productId || isNaN(qty) || qty <= 0) return

    adjustStock(productId, qty, type, document)

    toast({
      title: 'Estoque Ajustado',
      description: 'A movimentação foi registrada no Kardex do produto.',
      className: 'bg-emerald-50 border-emerald-200',
    })

    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#024756] text-white hover:bg-[#024756]/90 shadow-sm">
          <Wrench className="mr-2 h-4 w-4" /> Ajustar Estoque
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#024756]">
            <Wrench className="w-5 h-5" /> Movimentação Manual
          </DialogTitle>
          <DialogDescription>
            Registre entradas, saídas ou acertos de inventário não comerciais.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label>Produto</Label>
            <Select name="productId" required>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o produto..." />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} (Estoque: {p.currentStock})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de Ajuste</Label>
              <Select name="type" defaultValue="in" required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">
                    <span className="flex items-center gap-2">
                      <Plus className="w-3 h-3 text-emerald-500" /> Entrada
                    </span>
                  </SelectItem>
                  <SelectItem value="out">
                    <span className="flex items-center gap-2">
                      <Minus className="w-3 h-3 text-rose-500" /> Saída / Perda
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantidade</Label>
              <Input name="qty" type="number" min="1" required placeholder="0" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Justificativa / Documento</Label>
            <Input
              name="document"
              required
              placeholder="Ex: Contagem de inventário, Produto danificado..."
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-[#024756] text-white hover:bg-[#024756]/90">
              Confirmar Ajuste
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
