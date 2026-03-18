import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function CadastroRapidoModal({
  open,
  onOpenChange,
  type,
  onSave,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  type: 'cliente' | 'fornecedor'
  onSave: (data: { value: string; label: string }) => void
}) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const nome = fd.get('nome') as string
    onSave({ value: `new_${Date.now()}`, label: nome })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Novo {type === 'cliente' ? 'Cliente' : 'Fornecedor'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label>Nome / Razão Social</Label>
            <Input name="nome" required autoFocus placeholder="Digite o nome completo" />
          </div>
          <div className="space-y-2">
            <Label>CPF / CNPJ (Opcional)</Label>
            <Input name="documento" placeholder="000.000.000-00" />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-accent text-white hover:bg-accent/90">
              Salvar Registro
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
