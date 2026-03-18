import { ShoppingCart, Search, CreditCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { NovaVendaModal } from '@/components/pdv/NovaVendaModal'
import { NovaMovimentacaoModal } from '@/components/pdv/NovaMovimentacaoModal'
import { useToast } from '@/hooks/use-toast'

const MOCK_PRODUCTS = [
  { id: 1, name: 'Produto Exemplo A', price: 45.9 },
  { id: 2, name: 'Produto Exemplo B', price: 12.5 },
  { id: 3, name: 'Serviço Rápido', price: 99.0 },
  { id: 4, name: 'Acessório Básico', price: 25.0 },
]

export default function PDV() {
  const { toast } = useToast()

  const handleAction = (msg: string) => {
    toast({
      title: 'Ação Realizada',
      description: msg,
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
          <NovaMovimentacaoModal
            onSave={() => handleAction('Movimentação salva pelo atalho do PDV.')}
          />
          <NovaVendaModal onSave={() => handleAction('Venda rápida salva pelo atalho do PDV.')} />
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
              {MOCK_PRODUCTS.map((prod) => (
                <Card
                  key={prod.id}
                  className="cursor-pointer hover:border-[#024756] hover:shadow-md transition-all border-[#e6e6e6] bg-white"
                >
                  <CardContent className="p-4 flex flex-col items-center justify-center text-center h-32">
                    <span className="font-medium text-sm mb-2 line-clamp-2">{prod.name}</span>
                    <span className="text-[#024756] font-bold">
                      R$ {prod.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-sm">1x Produto Exemplo A</p>
                    <p className="text-xs text-muted-foreground">R$ 45,90 un</p>
                  </div>
                  <span className="font-semibold">R$ 45,90</span>
                </div>
                <Separator className="bg-[#e6e6e6]" />
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-sm">2x Acessório Básico</p>
                    <p className="text-xs text-muted-foreground">R$ 25,00 un</p>
                  </div>
                  <span className="font-semibold">R$ 50,00</span>
                </div>
              </div>
            </ScrollArea>
            <div className="p-4 bg-[#fdfdfd] border-t border-[#e6e6e6] space-y-4">
              <div className="flex justify-between items-center text-lg">
                <span className="font-semibold text-muted-foreground">Total</span>
                <span className="font-bold text-2xl text-[#024756]">R$ 95,90</span>
              </div>
              <Button className="w-full h-12 text-lg bg-[#024756] hover:bg-[#024756]/90 shadow-sm">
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
