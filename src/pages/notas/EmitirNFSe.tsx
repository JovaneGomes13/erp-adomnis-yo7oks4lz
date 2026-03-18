import { useState } from 'react'
import { CheckCircle2, ChevronRight, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'

export default function EmitirNFSe() {
  const [step, setStep] = useState(1)
  const { toast } = useToast()

  const handleEmit = () => {
    toast({
      title: 'NFSe Emitida!',
      description: 'A nota de serviço foi enviada para a prefeitura.',
      className: 'bg-emerald-50 border-emerald-200',
    })
    setStep(1)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Emissor de NFSe</h1>
        <p className="text-muted-foreground">
          Assistente para emissão de Nota Fiscal de Serviços Eletrônica Municipal.
        </p>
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

      <Card>
        <CardHeader>
          <CardTitle>
            {step === 1 && 'Tomador do Serviço'}
            {step === 2 && 'Descrição e Valores'}
            {step === 3 && 'Resumo para Emissão'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>CNPJ / CPF do Tomador</Label>
                <Input placeholder="00.000.000/0000-00" />
              </div>
              <div className="space-y-2">
                <Label>Razão Social / Nome</Label>
                <Input placeholder="Preenchimento automático..." />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Código do Serviço (LC 116/2003)</Label>
                <Input placeholder="Ex: 1.05 - Licenciamento de programas de computação" />
              </div>
              <div className="space-y-2">
                <Label>Discriminação dos Serviços</Label>
                <Textarea
                  placeholder="Descreva detalhadamente o serviço prestado..."
                  className="h-24"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor do Serviço (R$)</Label>
                  <Input type="number" placeholder="0,00" />
                </div>
                <div className="space-y-2">
                  <Label>Alíquota ISS (%)</Label>
                  <Input type="number" defaultValue="2.00" disabled />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 border rounded-lg bg-accent/5">
                <div className="flex items-center gap-3">
                  <Receipt className="h-8 w-8 text-accent" />
                  <div>
                    <p className="font-bold text-lg">NFSe Pronta</p>
                    <p className="text-sm text-muted-foreground">Prefeitura de São Paulo - SP</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Valor Líquido</p>
                  <p className="text-2xl font-bold text-emerald-600">R$ 4.500,00</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between border-t p-6">
          <Button
            variant="outline"
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1}
          >
            Voltar
          </Button>
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)} className="bg-accent">
              Avançar <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleEmit} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Emitir NFSe
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
