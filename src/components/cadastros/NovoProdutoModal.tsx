import { useState } from 'react'
import { Plus, Box } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'

export function NovoProdutoModal({ onSave }: { onSave: (data: any) => void }) {
  const [open, setOpen] = useState(false)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    onSave({
      nome: formData.get('nome'),
      ean: formData.get('ean'),
      ncm: formData.get('ncm'),
      sku: formData.get('sku'),
      estoque: parseInt(formData.get('estoque') as string) || 0,
      preco: parseFloat(formData.get('preco') as string) || 0,
      taxInfo: formData.get('taxInfo'),
      fornecedor: formData.get('fornecedor'),
    })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-accent text-white hover:bg-accent/90 shadow-sm">
          <Plus className="mr-2 h-4 w-4" /> Novo Produto
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Box className="w-5 h-5" /> Cadastro de Produto
          </DialogTitle>
          <DialogDescription>
            Preencha os dados técnicos para emissão de NFe e controle de estoque.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label>Descrição / Nome do Produto</Label>
            <Input name="nome" required placeholder="Ex: Servidor Rack 1U" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Código de Barras (EAN/GTIN)</Label>
              <Input name="ean" placeholder="789..." />
            </div>
            <div className="space-y-2">
              <Label>Código NCM</Label>
              <Input name="ncm" placeholder="0000.00.00" required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>SKU / Referência Interna</Label>
              <Input name="sku" required placeholder="PRD-000" />
            </div>
            <div className="space-y-2">
              <Label>Quantidade em Estoque</Label>
              <Input name="estoque" type="number" required defaultValue="0" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Preço Base de Venda (R$)</Label>
              <Input name="preco" type="number" step="0.01" required placeholder="0,00" />
            </div>
            <div className="space-y-2">
              <Label>Fornecedor Padrão</Label>
              <Input name="fornecedor" placeholder="Razão Social" />
            </div>
          </div>

          <div className="space-y-2 bg-muted/50 p-4 rounded-lg border border-border mt-4">
            <Label className="text-muted-foreground font-semibold">
              Informações Tributárias (Pronto para XML)
            </Label>
            <Input name="taxInfo" placeholder="Ex: CFOP Padrão 5102, ICMS 00, Origem 0" />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-accent text-white hover:bg-accent/90">
              Salvar Produto
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
