import { ShoppingCart, Search, CreditCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { NovaVendaModal } from '@/components/pdv/NovaVendaModal'
import { NovaMovimentacaoModal } from '@/components/pdv/NovaMovimentacaoModal'
import { useToast } from '@/hooks/use-toast'
import useInventoryStore, { registerSaleInInventory } from '@/stores/useInventoryStore'
import { addMovement } from '@/stores/useFinancialStore'
import { formatDate } from '@/stores/main'

export default function PDV() {
  const { toast } = useToast()
  const { products } = useInventoryStore()
  const displayProducts = products.slice(0, 8)

  const handleAction = (msg: string) => {
    toast({
      title: 'Ação Realizada',
      description: msg,
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const handleVendaSave = (venda: any) => {
    const itemsForKardex = venda.items.map((i: any) => ({
      productId: i.productId,
      qty: i.qty,
      document: `Venda PDV`,
    }))

    registerSaleInInventory(itemsForKardex)

    addMovement({
      id: Date.now(),
      date: formatDate(new Date()),
      desc: 'Venda Direta PDV',
      accountName: 'Vendas de Produtos',
      method: 'Múltiplos',
      val: venda.total,
      type: 'in',
      status: 'Confirmado',
    })

    toast({
      title: 'Venda Finalizada!',
      description: 'O estoque foi deduzido e o valor entrou no caixa.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const handleMovimentacaoSave = (mov: any) => {
    addMovement(mov)
    toast({
      title: 'Movimentação Salva',
      description: 'Registro de caixa computado.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Frente de Caixa (PDV)
          </h1>
          <p className="text-muted-foreground">Terminal de vendas rápido e emissão de NFC-e.</p>
        </div>
        <div className="flex gap-2">
          <NovaMovimentacaoModal onSave={handleMovimentacaoSave} />
          <NovaVendaModal onSave={handleVendaSave} />
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
        <Card className="lg:col-span-2 flex flex-col border-[#e6e6e6] overflow-hidden">
          <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produto por nome ou código de barras (EAN)..."
                className="pl-9 h-10 border-[#e6e6e6]"
                autoFocus
              />
            </div>
          </CardHeader>
          <CardContent className="p-4 flex-1 overflow-auto bg-[#e6e6e6]/30">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {displayProducts.map((prod) => (
                <Card
                  key={prod.id}
                  className="cursor-pointer hover:border-[#024756] hover:shadow-md transition-all border-[#e6e6e6] bg-white relative overflow-hidden group"
                >
                  <CardContent className="p-4 flex flex-col items-center justify-center text-center h-32">
                    <span className="font-medium text-sm mb-2 line-clamp-2">{prod.name}</span>
                    <span className="text-[#024756] font-bold">
                      R$ {prod.sellPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      Estoque: {prod.currentStock}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col border-[#e6e6e6]">
          <CardHeader className="bg-[#024756] text-white py-4 rounded-t-lg">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Cupom de Venda
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 flex flex-col">
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                <div className="text-center text-muted-foreground text-sm py-10">
                  Para testar, use o botão "Nova Venda" acima. O cupom sincronizado aparecerá aqui
                  em futuras atualizações.
                </div>
              </div>
            </ScrollArea>
            <div className="p-4 bg-[#fdfdfd] border-t border-[#e6e6e6] space-y-4">
              <div className="flex justify-between items-center text-lg">
                <span className="font-semibold text-muted-foreground">Total</span>
                <span className="font-bold text-2xl text-[#024756]">R$ 0,00</span>
              </div>
              <Button
                className="w-full h-12 text-lg bg-[#024756] hover:bg-[#024756]/90 shadow-sm"
                onClick={() => handleAction('Cupom zerado')}
              >
                <CreditCard className="mr-2 h-5 w-5" />
                Finalizar Venda
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
