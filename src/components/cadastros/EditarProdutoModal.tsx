import { useState } from 'react'
import { Pencil, Box } from 'lucide-react'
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
import { Product, updateProduct } from '@/stores/useInventoryStore'
import { useToast } from '@/hooks/use-toast'

export function EditarProdutoModal({ produto }: { produto: Product }) {
  const [open, setOpen] = useState(false)
  const { toast } = useToast()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    updateProduct(produto.id, {
      name: formData.get('nome') as string,
      ean: formData.get('ean') as string,
      sku: formData.get('sku') as string,
      currentStock: parseInt(formData.get('estoque') as string) || 0,
      minStock: parseInt(formData.get('minStock') as string) || 5,
      costPrice: parseFloat(formData.get('costPrice') as string) || 0,
      sellPrice: parseFloat(formData.get('preco') as string) || 0,
      ncm: formData.get('ncm') as string,
      cfop: formData.get('cfop') as string,
      csosn: formData.get('csosn') as string,
      pisCofins: formData.get('pisCofins') as string,
    })

    toast({
      title: 'Produto Atualizado',
      description: 'As alterações foram salvas com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-[#024756] hover:bg-[#024756]/10"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-screen">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Box className="w-5 h-5" /> Editar Produto
          </DialogTitle>
          <DialogDescription>
            Atualize os dados técnicos e tributários do produto.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label>Descrição / Nome do Produto</Label>
            <Input name="nome" required defaultValue={produto.name} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Código de Barras (EAN/GTIN)</Label>
              <Input name="ean" defaultValue={produto.ean === '-' ? '' : produto.ean} />
            </div>
            <div className="space-y-2">
              <Label>SKU / Referência Interna</Label>
              <Input name="sku" required defaultValue={produto.sku} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Preço de Custo (R$)</Label>
              <Input
                name="costPrice"
                type="number"
                step="0.01"
                required
                defaultValue={produto.costPrice}
              />
            </div>
            <div className="space-y-2">
              <Label>Preço Base de Venda (R$)</Label>
              <Input
                name="preco"
                type="number"
                step="0.01"
                required
                defaultValue={produto.sellPrice}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Quantidade em Estoque</Label>
              <Input name="estoque" type="number" required defaultValue={produto.currentStock} />
            </div>
            <div className="space-y-2">
              <Label>Estoque Mínimo (Alerta)</Label>
              <Input name="minStock" type="number" required defaultValue={produto.minStock} />
            </div>
          </div>

          <div className="space-y-3 bg-muted/30 p-4 rounded-lg border border-border mt-4">
            <h4 className="text-sm font-semibold text-[#024756]">
              Configuração Tributária (NFe/PDV)
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Código NCM</Label>
                <Input name="ncm" required defaultValue={produto.ncm} />
              </div>
              <div className="space-y-2">
                <Label>CFOP Padrão (Venda)</Label>
                <Input name="cfop" defaultValue={produto.cfop} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>CSOSN / CST (ICMS)</Label>
                <Input name="csosn" defaultValue={produto.csosn} />
              </div>
              <div className="space-y-2">
                <Label>PIS/COFINS</Label>
                <Input name="pisCofins" defaultValue={produto.pisCofins} />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-accent text-white hover:bg-accent/90">
              Salvar Alterações
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
