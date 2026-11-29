import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  ShoppingCart,
  Search,
  CreditCard,
  Plus,
  Minus,
  Trash2,
  QrCode,
  Package,
  Store,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { NovaMovimentacaoModal } from '@/components/pdv/NovaMovimentacaoModal'
import { useToast } from '@/hooks/use-toast'
import { addMovement } from '@/stores/useFinancialStore'
import { addNfce } from '@/stores/useNfceStore'
import pb from '@/lib/pocketbase/client'
import { getBankAccounts } from '@/services/financial'
import { withCompanyFilter, withCompany, strictCompanyFilter } from '@/lib/company'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/hooks/use-auth'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'

export default function PDV() {
  const { toast } = useToast()
  const { user } = useAuth()
  const location = useLocation()
  // Itens recebidos da tela "Vendas de serviços" (ação Clonar) pré-carregados
  // no carrinho; após o primeiro processamento o state é limpo.
  const [clonedItems, setClonedItems] = useState<
    { product_id: string; name: string; price: number; qty: number }[]
  >(() => {
    const st = (location.state as any)?.cloneSale
    return st?.items?.length ? st.items : []
  })
  const [cloneNotice, setCloneNotice] = useState<string>(
    (location.state as any)?.cloneSale
      ? `Venda nº ${(location.state as any).cloneSale.number} clonada — revise o carrinho e finalize.`
      : '',
  )

  useEffect(() => {
    if (cloneNotice) {
      toast({ title: 'Clonar venda', description: cloneNotice })
      setCloneNotice('')
    }
  }, [cloneNotice, toast])

  // Produtos REAIS do banco (coleção products) — mesma fonte do Estoque.
  const [products, setProducts] = useState<any[]>([])
  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const [bankAccountId, setBankAccountId] = useState<string>('')
  // Categoria contábil REAL da receita (resolve do banco, nunca hard-coded):
  // 1.01.01 Receitas de Mercadorias — alimenta DRE e relatórios.
  const [salesCategoryId, setSalesCategoryId] = useState<string>('')

  const [cart, setCart] = useState<{ product: any; qty: number }[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null)
  const [showPayment, setShowPayment] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('Dinheiro')
  const [isProcessing, setIsProcessing] = useState(false)

  const loadProducts = async () => {
    try {
      const data = await pb.collection('products').getFullList({
        sort: '-created',
        filter: withCompanyFilter(),
      })
      setProducts(data)
    } catch (e) {
      console.error(e)
    }
  }
  const loadBankAccounts = async () => {
    try {
      const accs = await getBankAccounts()
      setBankAccounts(accs)
      const caixa = accs.find((a: any) => a.name?.toLowerCase().includes('caixa'))
      setBankAccountId((prev) => prev || caixa?.id || accs[0]?.id || '')
    } catch (e) {
      console.error(e)
    }
  }
  // Categoria contábil real da receita (1.01.01 Receitas de Mercadorias) —
  // resolve do banco, nunca hard-coded; alimenta DRE e relatórios.
  const loadSalesCategory = async () => {
    try {
      const cats = await pb.collection('financial_categories').getList(1, 1, {
        filter: strictCompanyFilter("type='Receita' && name~'Receitas de Mercadorias'"),
      })
      setSalesCategoryId(cats.items[0]?.id || '')
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadProducts()
    loadBankAccounts()
    loadSalesCategory()
  }, [])

  // Clonar venda (vinda de /servicos/vendas): pré-carrega o carrinho com os
  // itens da venda original assim que os produtos do banco estiverem disponíveis.
  useEffect(() => {
    if (!clonedItems.length || products.length === 0) return
    setCart(() => {
      const items = []
      for (const ci of clonedItems) {
        const product = products.find((p) => p.id === ci.product_id)
        if (!product) continue
        items.push({ product, qty: ci.qty })
      }
      return items
    })
    setClonedItems([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products])
  // Recarrega produtos só em evento relevante (create/update/delete) — evita
  // refetch a cada subscribe (no mount o PocketBase dispara um evento inicial).
  useRealtime('products', (e) => {
    if (e?.action) loadProducts()
  })

  const filteredProducts = products.filter(
    (p) =>
      (p.stock || 0) > 0 &&
      (p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.ean || '').includes(searchTerm) ||
        (p.sku || '').toLowerCase().includes(searchTerm.toLowerCase())),
  )

  const handleSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (filteredProducts.length === 1) {
        setSelectedProduct(filteredProducts[0])
      } else if (filteredProducts.length === 0) {
        toast({
          title: 'Produto não encontrado',
          variant: 'destructive',
          duration: 2000,
        })
      }
    }
  }

  const addToCart = (product: any) => {
    if ((product.stock || 0) <= 0) {
      toast({
        title: 'Estoque Esgotado',
        description: 'Não há saldo para vender este item.',
        variant: 'destructive',
      })
      return
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item,
        )
      }
      return [...prev, { product, qty: 1 }]
    })
    setSelectedProduct(null)
    setSearchTerm('')
  }

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === id) {
          const newQty = Math.max(1, item.qty + delta)
          return { ...item, qty: newQty }
        }
        return item
      }),
    )
  }

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== id))
  }

  // Reactive Cart Calculation Engine
  const total = cart.reduce(
    (acc, item) => acc + (Number(item.qty) || 0) * (Number(item.product.price) || 0),
    0,
  )

  const handleMovimentacaoSave = (mov: any) => {
    addMovement(mov)
    toast({
      title: 'Movimentação Salva',
      description: 'Registro de caixa computado com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const isCashMethod = (m: string) => m === 'Dinheiro' || m === 'PIX' || m === 'Cartão Débito'

  const handleFinalize = async () => {
    if (isProcessing) return

    // 1. Validações da transação
    if (!cart || cart.length === 0) {
      toast({
        title: 'Operação Bloqueada',
        description: 'O carrinho está vazio.',
        variant: 'destructive',
      })
      return
    }

    const finalTotal = Number(total.toFixed(2))
    if (isNaN(finalTotal) || finalTotal <= 0) {
      toast({
        title: 'Operação Bloqueada',
        description: 'O valor da venda deve ser um número maior que zero.',
        variant: 'destructive',
      })
      return
    }

    if (!paymentMethod) {
      toast({
        title: 'Operação Bloqueada',
        description: 'Selecione uma forma de pagamento.',
        variant: 'destructive',
      })
      return
    }

    if (isCashMethod(paymentMethod) && !bankAccountId) {
      toast({
        title: 'Operação Bloqueada',
        description: 'Selecione a conta bancária/caixa de destino da entrada.',
        variant: 'destructive',
      })
      return
    }

    setIsProcessing(true)

    try {
      const user_id = user?.id
      const now = new Date()
      const dateStr = now.toISOString().split('T')[0]
      const dateTime = dateStr + ' 12:00:00.000Z'

      // 2. Persiste a venda (coleção sales) — fonte real para relatórios.
      const sale = await pb.collection('sales').create(
        withCompany({
          user_id,
          total: finalTotal,
          payment_method: paymentMethod,
          status: 'Concluída',
          seller_id: undefined,
        }),
      )

      // 3. Itens da venda: o hook on_sale_item_stock no servidor valida e
      // desconta o estoque (products.stock) — o frontend nunca mexe no saldo.
      for (const item of cart) {
        if (!item.product?.id) throw new Error('Produto inválido detectado no carrinho.')
        const qty = Number(item.qty)
        const price = Number(item.product.price)
        if (isNaN(qty) || qty <= 0)
          throw new Error(`Quantidade inválida para o produto: ${item.product.name}`)
        if (isNaN(price) || price < 0)
          throw new Error(`Preço inválido para o produto: ${item.product.name}`)
        await pb.collection('sale_items').create(
          withCompany({
            user_id,
            sale_id: sale.id,
            product_id: item.product.id,
            quantity: qty,
            unit_price: price,
            total_price: Number((qty * price).toFixed(2)),
          }),
        )
      }

      // 4. Geração de cobrança real: título em accounts_receivable.
      //    À vista (Dinheiro/PIX/Cartão Débito): já Recebido — o hook do
      //    servidor (on_title_settlement) cria a bank_transaction na
      //    receipt_date e o on_bank_transaction_balance atualiza o saldo da
      //    conta escolhida. Cartão Crédito: Pendente, vencimento em 30 dias.
      //    O título fica vinculado à venda (sale_id) e à categoria contábil
      //    real (DRE/relatórios) — sem cliente (PDV sem cadastro).
      const cash = isCashMethod(paymentMethod)
      const dueDate = cash ? now : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      const dueStr = dueDate.toISOString().split('T')[0] + ' 12:00:00.000Z'

      // 4. Geração de cobrança real: título em accounts_receivable.
      await pb.collection('accounts_receivable').create(
        withCompany({
          user_id,
          sale_id: sale.id,
          category_id: salesCategoryId || undefined,
          description: `Venda PDV - ${paymentMethod}`,
          amount: finalTotal,
          competence_date: dateTime,
          due_date: dueStr,
          status: cash ? 'Recebido' : 'Pendente',
          bank_account_id: cash ? bankAccountId : undefined,
          ...(cash ? { receipt_date: dateTime } : {}),
        }),
      )

      // 5. Fila NFC-e local (visual) — não é mais a única referência da venda.
      addNfce({
        id: `nfce_${sale.id}`,
        saleId: sale.id,
        date: dateTime,
        cliente: 'Consumidor Final',
        valor: finalTotal,
        status: 'Pendente',
      })

      toast({
        title: 'Venda realizada com sucesso!',
        description: cash
          ? 'Cobrança gerada em Contas a Receber (recebida) e saldo atualizado. NFC-e na fila.'
          : 'Cobrança gerada em Contas a Receber (pendente, 30 dias). NFC-e na fila.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })

      setShowPayment(false)
      setCart([])
      setPaymentMethod('Dinheiro')
      setSearchTerm('')
    } catch (error: any) {
      console.error('Erro na transação:', error)
      toast({
        title: 'Erro inesperado',
        description: error?.message || 'Falha ao finalizar a venda. Transação abortada.',
        variant: 'destructive',
      })
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] animate-fade-in-up">
      <div className="flex justify-between items-center mb-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <Store className="w-6 h-6" /> Frente de Caixa (PDV)
          </h1>
          <p className="text-muted-foreground text-sm">
            Terminal otimizado para operações rápidas.
          </p>
        </div>
        <div>
          <NovaMovimentacaoModal onSave={handleMovimentacaoSave} />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Left Side: Product Search & Grid */}
        <div className="w-full lg:w-7/12 flex flex-col border border-[#e6e6e6] rounded-xl overflow-hidden bg-muted/10 shadow-sm">
          <div className="bg-[#fdfdfd] border-b border-[#e6e6e6] p-4 shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Buscar por código de barras (EAN), Nome ou SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKey}
                className="pl-10 h-12 text-base border-[#e6e6e6] shadow-sm bg-white"
                autoFocus
              />
            </div>
          </div>
          <ScrollArea className="flex-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 p-4">
              {filteredProducts.map((prod) => (
                <Card
                  key={prod.id}
                  className="cursor-pointer hover:border-[#024756] hover:shadow-md transition-all border-[#e6e6e6] bg-white relative group"
                  onClick={() => setSelectedProduct(prod)}
                >
                  <CardContent className="p-4 flex flex-col items-center justify-center text-center min-h-[120px]">
                    <Package className="w-8 h-8 text-muted-foreground mb-2 opacity-50 group-hover:opacity-100 group-hover:text-[#024756] transition-colors" />
                    <span className="font-medium text-xs mb-1 line-clamp-2">{prod.name}</span>
                    <span className="text-[#024756] font-bold text-sm">
                      R${' '}
                      {(Number(prod.price) || 0).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Right Side: Cart */}
        <Card className="w-full lg:w-5/12 flex flex-col border-[#e6e6e6] h-full shadow-md rounded-xl overflow-hidden">
          <CardHeader className="bg-[#024756] text-white py-4 rounded-none shrink-0">
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" /> Cupom de Venda
              </div>
              <span className="text-sm font-normal bg-white/20 px-2 py-1 rounded">
                Caixa Aberto
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 flex flex-col min-h-0">
            <ScrollArea className="flex-1 p-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-60 mt-12">
                  <ShoppingCart className="w-16 h-16 mb-4" />
                  <p className="font-medium">O carrinho está vazio</p>
                  <p className="text-sm mt-1">Busque ou bipe um produto</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center bg-muted/20 p-3 rounded-lg border border-[#e6e6e6]"
                    >
                      <div className="flex-1 min-w-0 pr-3">
                        <p className="font-semibold text-sm truncate text-[#024756]">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          R${' '}
                          {(Number(item.product.price) || 0).toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{' '}
                          x {item.qty}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center border border-[#e6e6e6] rounded-md bg-white shadow-sm">
                          <button
                            className="px-2.5 py-1.5 hover:bg-muted text-muted-foreground transition-colors"
                            onClick={() => updateQty(item.product.id, -1)}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-sm font-bold w-6 text-center">{item.qty}</span>
                          <button
                            className="px-2.5 py-1.5 hover:bg-muted text-muted-foreground transition-colors"
                            onClick={() => updateQty(item.product.id, 1)}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-md transition-colors"
                          onClick={() => removeFromCart(item.product.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
            <div className="p-6 bg-[#fdfdfd] border-t border-[#e6e6e6] shrink-0">
              <div className="flex justify-between items-end mb-5">
                <span className="font-medium text-muted-foreground">Total da Venda</span>
                <span className="font-bold text-3xl text-[#024756]">
                  R${' '}
                  {total.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <Button
                className="w-full h-14 text-lg bg-[#024756] hover:bg-[#024756]/90 shadow-md font-semibold"
                disabled={cart.length === 0 || total <= 0}
                onClick={() => {
                  setPaymentMethod('Dinheiro')
                  setShowPayment(true)
                }}
              >
                <CreditCard className="mr-2 h-6 w-6" />
                Cobrar Cliente
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
        <DialogContent className="sm:max-w-[425px] border-[#e6e6e6]">
          <DialogHeader>
            <DialogTitle>Confirmar Produto</DialogTitle>
            <DialogDescription className="sr-only">
              Revise os detalhes do produto antes de adicioná-lo ao carrinho.
            </DialogDescription>
          </DialogHeader>
          {selectedProduct && (
            <div className="py-6 flex flex-col items-center gap-4">
              <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center border border-[#e6e6e6]">
                <Package className="w-12 h-12 text-muted-foreground" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-xl text-foreground">{selectedProduct.name}</h3>
                <p className="text-3xl text-[#024756] font-black mt-2">
                  R${' '}
                  {(Number(selectedProduct.price) || 0).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <p className="text-sm font-medium text-muted-foreground mt-3 bg-muted/50 px-3 py-1 rounded-full inline-block">
                  Estoque: {selectedProduct.stock} {selectedProduct.unit_of_measure || 'UN'}
                </p>
              </div>
            </div>
          )}
          <DialogFooter className="sm:justify-between border-t border-[#e6e6e6] pt-4">
            <Button variant="ghost" onClick={() => setSelectedProduct(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-[#024756] text-white hover:bg-[#024756]/90"
              onClick={() => addToCart(selectedProduct!)}
            >
              Adicionar ao Carrinho
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showPayment}
        onOpenChange={(open) => {
          if (!isProcessing) setShowPayment(open)
        }}
      >
        <DialogContent className="sm:max-w-[500px] border-[#e6e6e6] flex flex-col max-h-[90vh]">
          <DialogHeader className="shrink-0">
            <DialogTitle className="text-xl flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#024756]" /> Pagamento
            </DialogTitle>
            <DialogDescription>
              Selecione a forma de pagamento para finalizar a venda.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4 flex-1 overflow-y-auto">
            <div className="flex justify-between items-center p-4 bg-emerald-50 rounded-lg border border-emerald-100">
              <span className="font-medium text-emerald-800">Valor a Receber</span>
              <span className="text-2xl font-bold text-emerald-700">
                R${' '}
                {total.toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>

            {isCashMethod(paymentMethod) && (
              <div className="space-y-2 mt-4">
                <Label className="text-sm font-medium">Conta de destino da entrada *</Label>
                <Select value={bankAccountId} onValueChange={setBankAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a conta bancária/caixa..." />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((a: any) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name} (R$ {(a.current_balance || 0).toLocaleString('pt-BR')})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  A entrada é lançada via servidor nesta conta e o saldo é atualizado
                  automaticamente.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {['Dinheiro', 'PIX', 'Cartão Crédito', 'Cartão Débito'].map((method) => (
                <Button
                  key={method}
                  variant={paymentMethod === method ? 'default' : 'outline'}
                  disabled={isProcessing}
                  className={`h-14 font-semibold text-sm ${paymentMethod === method ? 'bg-[#024756] text-white shadow-md border-transparent' : 'border-[#e6e6e6] text-muted-foreground hover:border-[#024756] hover:text-[#024756]'}`}
                  onClick={() => setPaymentMethod(method)}
                >
                  {method}
                </Button>
              ))}
            </div>

            {paymentMethod === 'PIX' && (
              <div className="flex flex-col items-center p-6 bg-slate-50 rounded-xl border border-[#e6e6e6] mt-4 animate-in fade-in zoom-in">
                <div className="bg-white p-2 rounded-lg shadow-sm border border-[#e6e6e6] mb-3">
                  <QrCode className="w-32 h-32 text-foreground" />
                </div>
                <p className="text-sm font-semibold text-[#024756]">Aguardando pagamento PIX</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Peça para o cliente escanear o código
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="sm:justify-between border-t border-[#e6e6e6] pt-4 w-full gap-2 shrink-0">
            <Button
              variant="ghost"
              onClick={() => setShowPayment(false)}
              className="w-full sm:w-auto"
              disabled={isProcessing}
            >
              Voltar
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold w-full sm:w-auto transition-all"
              onClick={handleFinalize}
              disabled={!paymentMethod || total <= 0 || isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processando...
                </>
              ) : (
                'Confirmar Pagamento'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
