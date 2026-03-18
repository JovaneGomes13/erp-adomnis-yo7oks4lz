import { useState } from 'react'
import { Plus, ArrowRightLeft } from 'lucide-react'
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

export function NovaMovimentacaoModal({ onSave }: { onSave: (data: any) => void }) {
  const [open, setOpen] = useState(false)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    // Format date from datetime-local to DD/MM/YYYY HH:mm
    const dateObj = new Date(formData.get('date') as string)
    const formattedDate = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()} ${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`

    onSave({
      id: Date.now(),
      date: formattedDate,
      desc: formData.get('desc'),
      cat: formData.get('cat'),
      method: formData.get('method') || 'Dinheiro',
      val: parseFloat(formData.get('val') as string),
      type: formData.get('type'),
      status: formData.get('status'),
    })
    setOpen(false)
  }

  // Set default to current local time for datetime-local input
  const defaultDate = new Date().toISOString().slice(0, 16)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#024756] text-white hover:bg-[#024756]/90 shadow-sm">
          <Plus className="mr-2 h-4 w-4" /> Nova Movimentação
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] border-[#e6e6e6]">
        <DialogHeader>
          <DialogTitle className="text-[#024756] flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5" /> Nova Movimentação de Caixa
          </DialogTitle>
          <DialogDescription>
            Registre uma entrada ou saída financeira diretamente no caixa atual.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data e Hora</Label>
              <Input
                name="date"
                type="datetime-local"
                required
                defaultValue={defaultDate}
                className="border-[#e6e6e6]"
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select name="status" defaultValue="Confirmado" required>
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Confirmado">Confirmado</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Descrição</Label>
            <Input
              name="desc"
              placeholder="Ex: Reforço de troco, Pagamento de água..."
              required
              className="border-[#e6e6e6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de Movimento</Label>
              <Select name="type" defaultValue="in" required>
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">Entrada (+)</SelectItem>
                  <SelectItem value="out">Saída (-)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Valor (R$)</Label>
              <Input
                name="val"
                type="number"
                step="0.01"
                placeholder="0,00"
                required
                className="border-[#e6e6e6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select name="cat" required>
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Suprimento">Suprimento (Adição)</SelectItem>
                  <SelectItem value="Sangria">Sangria (Retirada)</SelectItem>
                  <SelectItem value="Venda">Venda Manual</SelectItem>
                  <SelectItem value="Outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Forma de Pagamento</Label>
              <Select name="method" defaultValue="Dinheiro">
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="PIX">PIX</SelectItem>
                  <SelectItem value="Cartão">Cartão</SelectItem>
                  <SelectItem value="-">Não se aplica</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="pt-4 mt-2 border-t border-[#e6e6e6]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-[#024756] text-white hover:bg-[#024756]/90">
              Salvar Registro
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
