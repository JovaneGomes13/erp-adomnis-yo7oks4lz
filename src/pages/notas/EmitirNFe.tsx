import { useState, useMemo } from 'react'
import { CheckCircle2, ChevronRight, FileText, Plus, Trash2 } from 'lucide-react'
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
import { Combobox } from '@/components/ui/combobox'
import { useToast } from '@/hooks/use-toast'
import useContactStore from '@/stores/useContactStore'
import useInventoryStore from '@/stores/useInventoryStore'
import useFiscalStore, { addInvoice } from '@/stores/useFiscalStore'
import { addReceivable } from '@/stores/useFinancialStore'

type InvoiceItem = {
  productId: string
  name: string
  qty: number
  price: number
  ncm: string
  cfop: string
}

export default function EmitirNFe() {
  const [step, setStep] = useState(1)
  const { toast } = useToast()

  const { customers } = useContactStore()
  const { products } = useInventoryStore()
  const { config } = useFiscalStore()

  const [customerId, setCustomerId] = useState('')
  const [items, setItems] = useState<InvoiceItem[]>([])

  const [currentProduct, setCurrentProduct] = useState('')
  const [currentQty, setCurrentQty] = useState(1)

  const customerOptions = (customers || []).map((c) => ({
    value: c.id,
    label: `${c.nome} (${c.documento})`,
  }))
  const productOptions = (products || []).map((p) => ({ value: p.id, label: p.name }))

  const selectedCustomerData = (customers || []).find((c) => c.id === customerId)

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
    const prod = (products || []).find((p) => p.id === currentProduct)
    if (!prod) return
    setItems([
      ...items,
      {
        productId: prod.id,
        name: prod.name,
        qty: currentQty,
        price: prod.sellPrice,
        ncm: prod.ncm || '00000000',
        cfop: '5102',
      },
    ])
    setCurrentProduct('')
    setCurrentQty(1)
  }

  const handleRemoveItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx))
  }

  const handleEmit = () => {
    if (!selectedCustomerData || items.length === 0) {
      toast({
        title: 'Erro',
        description: 'Preencha os dados do cliente e os itens.',
        variant: 'destructive',
      })
      return
    }

    const nextInvoiceNum = `00${Math.floor(Math.random() * 1000) + 1000}`

    addInvoice({
      type: 'NFe',
      numero: nextInvoiceNum,
      clienteId: selectedCustomerData.id,
      clienteNome: selectedCustomerData.nome,
      data: new Date().toLocaleDateString('pt-BR'),
      valor: totals.totalNota,
      status: 'Autorizada',
    })

    // Financial Integration: Auto create Account Receivable
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 30) // Mock 30 days due date

    addReceivable({
      id: `rec_nfe_${Date.now()}`,
      description: `NFe ${nextInvoiceNum} - ${selectedCustomerData.nome}`,
      clienteName: selectedCustomerData.nome,
      value: totals.totalNota,
      dueDate: dueDate.toISOString().split('T')[0],
      accountId: '1.1',
      accountName: 'Vendas de Produtos',
      status: 'Pendente',
    })

    toast({
      title: 'NFe Emitida com Sucesso!',
      description: `A nota fiscal ${nextInvoiceNum} foi autorizada e o financeiro gerado.`,
      className: 'bg-emerald-50 border-emerald-200',
    })

    setStep(1)
    setCustomerId('')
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
              <div className="space-y-2">
                <Label>Buscar Cliente Cadastrado</Label>
                <Combobox
                  options={customerOptions}
                  value={customerId}
                  onChange={setCustomerId}
                  placeholder="Selecione um cliente..."
                />
              </div>
              {selectedCustomerData && (
                <div className="grid grid-cols-2 gap-4 mt-4 p-4 bg-muted/30 rounded-lg border border-[#e6e6e6]">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Razão Social</Label>
                    <p className="font-medium">{selectedCustomerData.nome}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">CNPJ/CPF</Label>
                    <p className="font-medium">{selectedCustomerData.documento}</p>
                  </div>
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs text-muted-foreground">Endereço</Label>
                    <p className="font-medium">
                      {selectedCustomerData.endereco} - {selectedCustomerData.cidade}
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
                  <Label>Produto</Label>
                  <Combobox
                    options={productOptions}
                    value={currentProduct}
                    onChange={setCurrentProduct}
                    placeholder="Buscar produto..."
                  />
                </div>
                <div className="w-full sm:w-24 space-y-2">
                  <Label>Qtd</Label>
                  <Input
                    type="number"
                    min="1"
                    value={currentQty}
                    onChange={(e) => setCurrentQty(Number(e.target.value))}
                  />
                </div>
                <Button
                  variant="secondary"
                  onClick={handleAddItem}
                  disabled={!currentProduct}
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
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.ncm} / {item.cfop}
                        </TableCell>
                        <TableCell className="text-center">{item.qty}</TableCell>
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
                        {selectedCustomerData?.nome}
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Integração Financeira:{' '}
                      <span className="text-emerald-600 font-medium">
                        Contas a Receber gerado automaticamente
                      </span>
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right bg-white p-4 rounded-lg shadow-sm border border-emerald-100 w-full sm:w-auto">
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
              className="bg-accent"
              disabled={(step === 1 && !customerId) || (step === 2 && items.length === 0)}
            >
              Avançar <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleEmit}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-8"
            >
              Transmitir para SEFAZ
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
