import { useState, useRef } from 'react'
import { Plus, Barcode, ShoppingCart, Trash2 } from 'lucide-react'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'

export function NovaVendaModal({
  onSave,
  sellers = [],
  products = [],
}: {
  onSave: (venda: any) => void
  sellers?: any[]
  products?: any[]
}) {
  const [open, setOpen] = useState(false)
  const [cart, setCart] = useState<any[]>([])
  const [barcode, setBarcode] = useState('')
  const [sellerId, setSellerId] = useState<string>('none')
  const [paymentMethod, setPaymentMethod] = useState('pix')
  const inputRef = useRef<HTMLInputElement>(null)

  const { toast } = useToast()

  const handleAdd = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!barcode.trim()) return

      const prod = products.find(
        (p) => p.sku === barcode || p.name.toLowerCase().includes(barcode.toLowerCase()),
      )

      if (prod) {
        if (prod.stock <= 0) {
          toast({
            title: 'Produto sem estoque',
            description: 'Não há saldo para vender este item.',
            variant: 'destructive',
          })
        } else {
          setCart([
            ...cart,
            {
              id: Date.now().toString(),
              productId: prod.id,
              name: prod.name,
              qty: 1,
              price: prod.price,
            },
          ])
        }
      } else {
        const fallbackPrice = Math.floor(Math.random() * 100) + 10.9
        setCart([
          ...cart,
          {
            id: Date.now().toString(),
            productId: null,
            name: `Diversos (${barcode})`,
            qty: 1,
            price: fallbackPrice,
          },
        ])
      }

      setBarcode('')
      setTimeout(() => inputRef.current?.focus(), 10)
    }
  }

  const handleRemove = (id: string) => {
    setCart(cart.filter((item) => item.id !== id))
  }

  const total = cart.reduce((acc, item) => acc + item.qty * item.price, 0)

  const handleSubmit = () => {
    if (cart.length === 0 || total <= 0) {
      toast({
        title: 'Operação bloqueada',
        description: 'Não é possível registrar uma venda com valor zerado.',
        variant: 'destructive',
      })
      return
    }

    onSave({
      qtd: cart.length,
      total,
      ticket: total / cart.length,
      items: cart,
      sellerId: sellerId === 'none' ? null : sellerId,
      paymentMethod,
    })
    setOpen(false)
    setCart([])
    setBarcode('')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#024756] text-white hover:bg-[#024756]/90 shadow-sm">
          <Plus className="mr-2 h-4 w-4" /> Nova Venda
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[750px] border-[#e6e6e6]">
        <DialogHeader>
          <DialogTitle className="text-[#024756] flex items-center gap-2 text-xl">
            <ShoppingCart className="w-5 h-5" /> Registro de Venda Rápida
          </DialogTitle>
          <DialogDescription className="sr-only">
            Adicione produtos ao carrinho e registre a venda.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 py-4">
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 space-y-2">
              <Label>Código de Barras (SKU) ou Nome</Label>
              <div className="relative">
                <Barcode className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  ref={inputRef}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  onKeyDown={handleAdd}
                  placeholder="Escaneie ou digite e tecle Enter..."
                  className="pl-9 border-[#e6e6e6]"
                  autoFocus
                />
              </div>
            </div>
            <div className="w-full sm:w-[160px] space-y-2">
              <Label>Vendedor</Label>
              <Select value={sellerId} onValueChange={setSellerId}>
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum</SelectItem>
                  {sellers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-[160px] space-y-2">
              <Label>Forma Pagto.</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="border-[#e6e6e6]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PIX">PIX</SelectItem>
                  <SelectItem value="Cartão de Crédito">Cartão de Crédito</SelectItem>
                  <SelectItem value="Cartão de Débito">Cartão de Débito</SelectItem>
                  <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="border border-[#e6e6e6] rounded-md max-h-[250px] overflow-auto bg-[#fdfdfd]">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead>Item</TableHead>
                  <TableHead className="text-center w-20">Qtd</TableHead>
                  <TableHead className="text-right w-28">V. Unit</TableHead>
                  <TableHead className="text-right w-28">Subtotal</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cart.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Nenhum item adicionado.
                    </TableCell>
                  </TableRow>
                )}
                {cart.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.name}
                      {!item.productId && (
                        <span className="text-[10px] text-muted-foreground block">S/ Cadastro</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">{item.qty}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      R$ {item.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      R${' '}
                      {(item.qty * item.price).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemove(item.id)}
                        className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-between items-center bg-[#e6e6e6]/30 p-4 rounded-lg border border-[#e6e6e6]">
            <span className="font-semibold text-muted-foreground">Total Geral:</span>
            <span className="text-3xl font-bold text-[#024756]">
              R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            className="bg-[#024756] text-white hover:bg-[#024756]/90"
            onClick={handleSubmit}
            disabled={cart.length === 0 || total <= 0}
          >
            Finalizar Venda
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
