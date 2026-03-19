import { useState } from 'react'
import { CheckCircle2, ChevronRight, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Combobox } from '@/components/ui/combobox'
import { useToast } from '@/hooks/use-toast'
import useContactStore from '@/stores/useContactStore'
import useFiscalStore, { addInvoice } from '@/stores/useFiscalStore'
import { addReceivable } from '@/stores/useFinancialStore'

export default function EmitirNFSe() {
  const [step, setStep] = useState(1)
  const { toast } = useToast()

  const { customers } = useContactStore()
  const [customerId, setCustomerId] = useState('')
  const [serviceData, setServiceData] = useState({
    code: '1.05 - Licenciamento de programas',
    description: 'Serviços de desenvolvimento e licenciamento de software prestados no período.',
    value: 0,
    iss: 2.0,
  })

  const customerOptions = customers.map((c) => ({
    value: c.id,
    label: `${c.nome} (${c.documento})`,
  }))
  const selectedCustomerData = customers.find((c) => c.id === customerId)

  const handleEmit = () => {
    if (!selectedCustomerData || serviceData.value <= 0) return

    const nextInvoiceNum = `00${Math.floor(Math.random() * 1000) + 1000}`

    addInvoice({
      type: 'NFSe',
      numero: nextInvoiceNum,
      clienteId: selectedCustomerData.id,
      clienteNome: selectedCustomerData.nome,
      data: new Date().toLocaleDateString('pt-BR'),
      valor: serviceData.value,
      status: 'Autorizada',
    })

    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 15) // Mock 15 days due date for services

    addReceivable({
      id: `rec_nfse_${Date.now()}`,
      description: `NFSe ${nextInvoiceNum} - ${selectedCustomerData.nome}`,
      clienteName: selectedCustomerData.nome,
      value: serviceData.value,
      dueDate: dueDate.toISOString().split('T')[0],
      accountId: '1.2',
      accountName: 'Serviços Prestados',
      status: 'Pendente',
    })

    toast({
      title: 'NFSe Emitida!',
      description: 'A nota de serviço foi enviada para a prefeitura e o financeiro atualizado.',
      className: 'bg-emerald-50 border-emerald-200',
    })

    setStep(1)
    setCustomerId('')
    setServiceData({ ...serviceData, value: 0 })
  }

  const issValue = serviceData.value * (serviceData.iss / 100)

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Emissor de NFSe</h1>
        <p className="text-muted-foreground">Nota Fiscal de Serviços Eletrônica Municipal.</p>
      </div>

      <div className="flex justify-between items-center mb-8 px-4">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex flex-col items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step >= s ? 'bg-accent text-white' : 'bg-muted text-muted-foreground'}`}
            >
              {step > s ? <CheckCircle2 className="h-5 w-5" /> : s}
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {s === 1 ? 'Tomador' : s === 2 ? 'Serviço' : 'Resumo'}
            </span>
          </div>
        ))}
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle>
            {step === 1 && 'Tomador do Serviço (Cliente)'}
            {step === 2 && 'Descrição e Valores'}
            {step === 3 && 'Resumo para Emissão'}
          </CardTitle>
          <CardDescription>
            {step === 2 && 'Preencha os detalhes do serviço prestado e impostos municipais.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Buscar Tomador Cadastrado</Label>
                <Combobox
                  options={customerOptions}
                  value={customerId}
                  onChange={setCustomerId}
                  placeholder="Selecione o tomador do serviço..."
                />
              </div>
              {selectedCustomerData && (
                <div className="grid grid-cols-2 gap-4 mt-4 p-4 bg-muted/30 rounded-lg border border-[#e6e6e6]">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Razão Social / Nome</Label>
                    <p className="font-medium">{selectedCustomerData.nome}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">CNPJ/CPF</Label>
                    <p className="font-medium">{selectedCustomerData.documento}</p>
                  </div>
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs text-muted-foreground">Município de Prestação</Label>
                    <p className="font-medium">{selectedCustomerData.cidade}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>Código do Serviço (LC 116/2003)</Label>
                <Input
                  value={serviceData.code}
                  onChange={(e) => setServiceData({ ...serviceData, code: e.target.value })}
                  placeholder="Ex: 1.05 - Licenciamento de programas..."
                />
              </div>
              <div className="space-y-2">
                <Label>Discriminação dos Serviços</Label>
                <Textarea
                  value={serviceData.description}
                  onChange={(e) => setServiceData({ ...serviceData, description: e.target.value })}
                  placeholder="Descreva detalhadamente o serviço prestado..."
                  className="h-24 resize-none"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-lg border border-[#e6e6e6]">
                <div className="space-y-2">
                  <Label>Valor do Serviço (R$)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={serviceData.value || ''}
                    onChange={(e) =>
                      setServiceData({ ...serviceData, value: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Alíquota ISS (%)</Label>
                  <Input
                    type="number"
                    value={serviceData.iss}
                    onChange={(e) =>
                      setServiceData({ ...serviceData, iss: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Valor ISS Retido</Label>
                  <Input
                    disabled
                    value={`R$ ${issValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                    className="bg-muted font-medium text-rose-600"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 border border-[#e6e6e6] rounded-lg bg-blue-50/50">
                <div className="flex items-center gap-4 mb-4 sm:mb-0">
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Receipt className="h-8 w-8 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-bold text-lg text-[#024756]">NFSe Pronta</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Prefeitura de emissão: São Paulo - SP
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Tomador:{' '}
                      <span className="font-medium text-foreground">
                        {selectedCustomerData?.nome}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right bg-white p-4 rounded-lg shadow-sm border border-blue-100 w-full sm:w-auto">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Valor Líquido
                  </p>
                  <p className="text-3xl font-bold text-[#024756] mt-1">
                    R$ {serviceData.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
          {step < 3 ? (
            <Button
              onClick={() => setStep(step + 1)}
              className="bg-accent"
              disabled={(step === 1 && !customerId) || (step === 2 && serviceData.value <= 0)}
            >
              Avançar <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleEmit}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-8"
            >
              Emitir NFSe (Prefeitura)
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
