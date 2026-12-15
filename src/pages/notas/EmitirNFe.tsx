import { useState, useMemo, useEffect } from 'react'
import {
  CheckCircle2,
  ChevronRight,
  FileText,
  Plus,
  Trash2,
  Check,
  ChevronsUpDown,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import useFiscalStore, { addInvoice } from '@/stores/useFiscalStore'
import { addReceivable } from '@/stores/useFinancialStore'
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'
import type { CustomerRecord } from '@/services/customers'

type InvoiceItem = {
  productId: string
  name: string
  sku: string
  qty: number
  price: number
  ncm: string
  cfop: string
  stock: number
  description: string
}

export default function EmitirNFe() {
  const [step, setStep] = useState(1)
  const { toast } = useToast()

  const { config } = useFiscalStore()

  const [customerId, setCustomerId] = useState('')
  const [selectedCustomerData, setSelectedCustomerData] = useState<CustomerRecord | null>(null)
  const [items, setItems] = useState<InvoiceItem[]>([])

  const [currentProduct, setCurrentProduct] = useState('')
  const [currentQty, setCurrentQty] = useState(1)

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [openCustomerCombo, setOpenCustomerCombo] = useState(false)

  const [productSearchQuery, setProductSearchQuery] = useState('')
  const [productDebouncedQuery, setProductDebouncedQuery] = useState('')
  const [dbProducts, setDbProducts] = useState<any[]>([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [openProductCombo, setOpenProductCombo] = useState(false)
  const [selectedProductData, setSelectedProductData] = useState<any | null>(null)

  const [isEmitting, setIsEmitting] = useState(false)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery)
    }, 300)
    return () => clearTimeout(handler)
  }, [searchQuery])

  useEffect(() => {
    async function fetchCustomers() {
      setLoadingCustomers(true)
      try {
        let filter = ''
        if (debouncedQuery) {
          filter = `name ~ "${debouncedQuery}" || document ~ "${debouncedQuery}"`
        }
        const res = await pb.collection('customers').getList<CustomerRecord>(1, 50, {
          filter: withCompanyFilter(filter),
          sort: 'name',
        })
        const custRows: any[] = Array.isArray(res)
          ? res
          : Array.isArray((res as any)?.items)
            ? (res as any).items
            : []
        setCustomers(custRows)
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingCustomers(false)
      }
    }
    fetchCustomers()
  }, [debouncedQuery])

  useEffect(() => {
    const handler = setTimeout(() => {
      setProductDebouncedQuery(productSearchQuery)
    }, 300)
    return () => clearTimeout(handler)
  }, [productSearchQuery])

  useEffect(() => {
    async function fetchProducts() {
      setLoadingProducts(true)
      try {
        let filter = 'stock > 0'
        if (productDebouncedQuery) {
          filter += ` && (name ~ "${productDebouncedQuery}" || sku ~ "${productDebouncedQuery}")`
        }
        const res = await pb.collection('products').getList(1, 50, {
          filter: withCompanyFilter(filter),
          sort: 'name',
        })
        const prodRows: any[] = Array.isArray(res)
          ? res
          : Array.isArray((res as any)?.items)
            ? (res as any).items
            : []
        setDbProducts(prodRows)
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingProducts(false)
      }
    }
    fetchProducts()
  }, [productDebouncedQuery])

  const totals = useMemo(() => {
    const totalProd = items.reduce((acc, item) => acc + item.qty * item.price, 0)
    // Mock tax calculations based on regime
    const isSimples = config?.regime === 'Simples Nacional'
    const icms = isSimples ? 0 : totalProd * 0.18
    const pisCofins = isSimples ? totalProd * 0.04 : totalProd * 0.0925
    return {
      produtos: totalProd,
      icms,
      ipi: 0,
      pisCofins,
      totalNota: totalProd + (isSimples ? 0 : icms),
    }
  }, [items, config?.regime])

  const handleAddItem = () => {
    if (!selectedProductData || currentQty <= 0) return
    setItems([
      ...items,
      {
        productId: selectedProductData.id,
        name: selectedProductData.name,
        sku: selectedProductData.sku || '',
        qty: currentQty,
        price: selectedProductData.price,
        ncm: selectedProductData.ncm || '00000000',
        cfop: '5102',
        stock: selectedProductData.stock || 0,
        description: selectedProductData.description || '',
      },
    ])
    setCurrentProduct('')
    setSelectedProductData(null)
    setProductSearchQuery('')
    setCurrentQty(1)
  }

  const handleRemoveItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx))
  }

  const handleEmit = async () => {
    if (!selectedCustomerData || items.length === 0) {
      toast({
        title: 'Erro',
        description: 'Preencha os dados do cliente e os itens.',
        variant: 'destructive',
      })
      return
    }

    setIsEmitting(true)

    // Simulate SEFAZ integration delay
    await new Promise((resolve) => setTimeout(resolve, 2000))

    setIsEmitting(false)

    const isProd = config?.ambiente === 'Produção'
    const nextInvoiceNum = `00${Math.floor(Math.random() * 1000) + 1000}`

    addInvoice({
      type: 'NFe',
      numero: nextInvoiceNum,
      clienteId: selectedCustomerData.id,
      clienteNome: selectedCustomerData.name,
      data: new Date().toLocaleDateString('pt-BR'),
      valor: totals.totalNota,
      status: 'Autorizada',
    })

    // Financial Integration: Auto create Account Receivable
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 30) // Mock 30 days due date

    addReceivable({
      id: `rec_nfe_${Date.now()}`,
      description: `NFe ${nextInvoiceNum} - ${selectedCustomerData.name}`,
      clienteName: selectedCustomerData.name,
      value: totals.totalNota,
      dueDate: dueDate.toISOString().split('T')[0],
      accountId: '1.1',
      accountName: 'Vendas de Produtos',
      status: 'Pendente',
    })

    toast({
      title: isProd ? 'NFe Emitida com Sucesso!' : 'NFe Emitida em Homologação',
      description: `A nota fiscal ${nextInvoiceNum} foi autorizada e o financeiro gerado.`,
      className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    })

    setStep(1)
    setCustomerId('')
    setSelectedCustomerData(null)
    setItems([])
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Emissor de NFe</h1>
        <p className="text-muted-foreground">Emissão de Nota Fiscal de Produto (Modelo 55).</p>
      </div>

      <div className="flex justify-between items-center mb-8 px-4">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className="flex flex-col items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step >= s ? 'bg-accent text-white' : 'bg-muted text-muted-foreground'}`}
            >
              {step > s ? <CheckCircle2 className="h-5 w-5" /> : s}
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {s === 1 ? 'Destinatário' : s === 2 ? 'Itens' : s === 3 ? 'Tributos' : 'Resumo'}
            </span>
          </div>
        ))}
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle>
            {step === 1 && 'Dados do Destinatário'}
            {step === 2 && 'Produtos da Nota'}
            {step === 3 && 'Cálculo de Impostos'}
            {step === 4 && 'Resumo para Transmissão'}
          </CardTitle>
          <CardDescription>
            {step === 1 && 'Selecione o cliente cadastrado para auto-preencher os dados.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2 flex flex-col">
                <Label>Buscar Cliente Cadastrado</Label>
                <Popover open={openCustomerCombo} onOpenChange={setOpenCustomerCombo}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={openCustomerCombo}
                      className="justify-between w-full font-normal"
                    >
                      {customerId && selectedCustomerData
                        ? `${selectedCustomerData.name} (${selectedCustomerData.document})`
                        : 'Selecione um cliente...'}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] sm:w-[500px] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Buscar por nome ou CPF/CNPJ..."
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                      />
                      <CommandList>
                        {loadingCustomers ? (
                          <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Buscando...
                          </div>
                        ) : (
                          <>
                            <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                            <CommandGroup>
                              {customers.map((c) => (
                                <CommandItem
                                  key={c.id}
                                  value={c.id}
                                  onSelect={(currentValue) => {
                                    const selected = customers.find(
                                      (cust) => cust.id === currentValue,
                                    )
                                    if (selected) {
                                      setCustomerId(selected.id)
                                      setSelectedCustomerData(selected)
                                    }
                                    setOpenCustomerCombo(false)
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      'mr-2 h-4 w-4',
                                      customerId === c.id ? 'opacity-100' : 'opacity-0',
                                    )}
                                  />
                                  <div className="flex flex-col">
                                    <span>{c.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {c.document}
                                    </span>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              {selectedCustomerData && (
                <div className="grid grid-cols-2 gap-4 mt-4 p-4 bg-muted/30 rounded-lg border border-[#e6e6e6]">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Razão Social</Label>
                    <p className="font-medium">{selectedCustomerData.name}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">CNPJ/CPF</Label>
                    <p className="font-medium">{selectedCustomerData.document}</p>
                  </div>
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs text-muted-foreground">Endereço</Label>
                    <p className="font-medium">
                      {selectedCustomerData.street}, {selectedCustomerData.number}{' '}
                      {selectedCustomerData.complement
                        ? `- ${selectedCustomerData.complement}`
                        : ''}{' '}
                      - {selectedCustomerData.zip_code} - {selectedCustomerData.city}/
                      {selectedCustomerData.state}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 items-end bg-muted/30 p-4 rounded-lg border border-[#e6e6e6]">
                <div className="flex-1 space-y-2 w-full">
                  <Label>Buscar Produto</Label>
                  <Popover open={openProductCombo} onOpenChange={setOpenProductCombo}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openProductCombo}
                        className="justify-between w-full font-normal"
                      >
                        {selectedProductData
                          ? `${selectedProductData.name} - R$ ${selectedProductData.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                          : 'Selecione um produto...'}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] sm:w-[500px] p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Buscar por nome ou SKU..."
                          value={productSearchQuery}
                          onValueChange={setProductSearchQuery}
                        />
                        <CommandList>
                          {loadingProducts ? (
                            <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center">
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Buscando...
                            </div>
                          ) : (
                            <>
                              <CommandEmpty>
                                Nenhum produto com estoque disponível encontrado.
                              </CommandEmpty>
                              <CommandGroup>
                                {dbProducts.map((p) => (
                                  <CommandItem
                                    key={p.id}
                                    value={p.id}
                                    onSelect={(currentValue) => {
                                      const selected = dbProducts.find(
                                        (prod) => prod.id === currentValue,
                                      )
                                      if (selected) {
                                        setCurrentProduct(selected.id)
                                        setSelectedProductData(selected)
                                      }
                                      setOpenProductCombo(false)
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        'mr-2 h-4 w-4',
                                        currentProduct === p.id ? 'opacity-100' : 'opacity-0',
                                      )}
                                    />
                                    <div className="flex flex-col">
                                      <span>{p.name}</span>
                                      {p.description && (
                                        <span className="text-xs text-muted-foreground truncate max-w-[300px]">
                                          {p.description}
                                        </span>
                                      )}
                                      <span className="text-xs text-muted-foreground">
                                        R${' '}
                                        {p.price.toLocaleString('pt-BR', {
                                          minimumFractionDigits: 2,
                                        })}{' '}
                                        {p.sku ? ` • SKU: ${p.sku}` : ''}
                                        {p.stock !== undefined ? ` • Estoque: ${p.stock}` : ''}
                                      </span>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="w-full sm:w-24 space-y-2">
                  <Label>Qtd</Label>
                  <Input
                    type="number"
                    min="1"
                    max={selectedProductData?.stock || 9999}
                    value={currentQty}
                    onChange={(e) => {
                      const val = Number(e.target.value)
                      const max = selectedProductData?.stock || 9999
                      setCurrentQty(val > max ? max : val)
                    }}
                  />
                </div>
                <Button
                  variant="secondary"
                  onClick={handleAddItem}
                  disabled={
                    !selectedProductData ||
                    currentQty <= 0 ||
                    currentQty > (selectedProductData?.stock || 9999)
                  }
                  className="w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4 mr-2" /> Adicionar
                </Button>
              </div>

              {items.length > 0 ? (
                <Table className="border border-[#e6e6e6] rounded-md overflow-hidden">
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead>NCM/CFOP</TableHead>
                      <TableHead className="text-center">Qtd</TableHead>
                      <TableHead className="text-right">V.Unit</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">
                          {item.name}
                          {item.sku && (
                            <div className="text-xs text-muted-foreground font-normal">
                              SKU: {item.sku}
                            </div>
                          )}
                          {item.description && (
                            <div className="text-xs text-muted-foreground font-normal truncate max-w-[200px]">
                              {item.description}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.ncm} / {item.cfop}
                        </TableCell>
                        <TableCell className="text-center">
                          <Input
                            type="number"
                            min="1"
                            max={item.stock}
                            className="w-20 mx-auto text-center h-8"
                            value={item.qty}
                            onChange={(e) => {
                              let newQty = Number(e.target.value)
                              if (newQty > item.stock) newQty = item.stock
                              if (newQty > 0) {
                                const newItems = [...items]
                                newItems[idx].qty = newQty
                                setItems(newItems)
                              }
                            }}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          R$ {item.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          R${' '}
                          {(item.qty * item.price).toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                          })}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(idx)}>
                            <Trash2 className="h-4 w-4 text-rose-500" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground border border-dashed border-[#e6e6e6] rounded-lg">
                  Nenhum produto adicionado à nota.
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="bg-slate-50 p-6 rounded-lg space-y-4 border border-[#e6e6e6]">
              <div className="flex justify-between items-center border-b pb-4">
                <p className="text-sm font-medium">Regime da Empresa:</p>
                <span className="font-bold text-[#024756] bg-white px-3 py-1 rounded shadow-sm">
                  {config?.regime || 'Não definido'}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Total dos Produtos</Label>
                  <p className="font-semibold text-lg">
                    R$ {totals.produtos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Base Cálculo / ICMS</Label>
                  <p className="font-semibold text-lg text-rose-600">
                    R$ {totals.icms.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Valor IPI</Label>
                  <p className="font-semibold text-lg">
                    R$ {totals.ipi.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">PIS/COFINS</Label>
                  <p className="font-semibold text-lg">
                    R$ {totals.pisCofins.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 border border-[#e6e6e6] rounded-lg bg-emerald-50/50">
                <div className="flex items-center gap-4 mb-4 sm:mb-0">
                  <div className="p-3 bg-emerald-100 rounded-full">
                    <FileText className="h-8 w-8 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-bold text-lg text-[#024756]">NFe Pronta para Emissão</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Destinatário:{' '}
                      <span className="font-medium text-foreground">
                        {selectedCustomerData?.name}
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Ambiente:{' '}
                      <span className="font-medium text-foreground">
                        {config?.ambiente || 'Não definido'}
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Integração Financeira:{' '}
                      <span className="text-emerald-600 font-medium">
                        Contas a Receber gerado automaticamente
                      </span>
                    </p>
                    <div className="mt-4 border-t border-emerald-100 pt-3">
                      <p className="text-sm font-semibold text-[#024756] mb-2">
                        Itens da Nota ({items.length}):
                      </p>
                      <ul className="text-sm text-muted-foreground space-y-1.5 max-h-32 overflow-y-auto pr-2">
                        {items.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex gap-2 justify-between items-center bg-white/60 p-2 rounded"
                          >
                            <div className="flex gap-2 truncate">
                              <span className="font-medium text-foreground">{item.qty}x</span>
                              <span className="truncate">{item.name}</span>
                              {item.sku && <span className="text-xs opacity-70">({item.sku})</span>}
                            </div>
                            <span className="font-medium text-foreground whitespace-nowrap">
                              R${' '}
                              {(item.qty * item.price).toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
                <div className="text-left sm:text-right bg-white p-4 rounded-lg shadow-sm border border-emerald-100 w-full sm:w-auto self-start">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Valor Total da Nota
                  </p>
                  <p className="text-3xl font-bold text-[#024756] mt-1">
                    R$ {totals.totalNota.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between border-t border-[#e6e6e6] p-6 bg-[#fdfdfd]">
          <Button
            variant="outline"
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1}
          >
            Voltar
          </Button>
          {step < 4 ? (
            <Button
              onClick={() => setStep(step + 1)}
              className="bg-accent text-white hover:bg-accent/90"
              disabled={(step === 1 && !customerId) || (step === 2 && items.length === 0)}
            >
              Avançar <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleEmit}
              disabled={isEmitting || !customerId || items.length === 0}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-8"
            >
              {isEmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Transmitindo...
                </>
              ) : (
                'Transmitir para SEFAZ'
              )}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
