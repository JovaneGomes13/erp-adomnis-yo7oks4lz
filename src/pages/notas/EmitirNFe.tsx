import { useState } from 'react'
import { CheckCircle2, ChevronRight, FileText } from 'lucide-react'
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
import { useToast } from '@/hooks/use-toast'

export default function EmitirNFe() {
  const [step, setStep] = useState(1)
  const { toast } = useToast()

  const handleEmit = () => {
    toast({
      title: 'NFe Emitida com Sucesso!',
      description: 'A nota fiscal foi processada pela SEFAZ e autorizada.',
      className: 'bg-emerald-50 border-emerald-200',
    })
    setStep(1)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Emissor de NFe</h1>
        <p className="text-muted-foreground">
          Assistente passo a passo para emissão de Nota Fiscal Eletrônica de Produtos.
        </p>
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
              {s === 1 ? 'Destinatário' : s === 2 ? 'Itens' : s === 3 ? 'Tributação' : 'Revisão'}
            </span>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {step === 1 && 'Dados do Destinatário'}
            {step === 2 && 'Produtos da Nota'}
            {step === 3 && 'Cálculo de Impostos'}
            {step === 4 && 'Resumo para Emissão'}
          </CardTitle>
          <CardDescription>
            {step === 1 && 'Selecione o cliente ou preencha os dados manuais.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Buscar Cliente Cadastrado</Label>
                <Input placeholder="Digite CNPJ ou Razão Social..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Razão Social</Label>
                  <Input disabled value="Empresa Exemplo S/A" />
                </div>
                <div className="space-y-2">
                  <Label>CNPJ</Label>
                  <Input disabled value="12.345.678/0001-90" />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex gap-2 items-end">
                <div className="flex-1 space-y-2">
                  <Label>Produto</Label>
                  <Input placeholder="Buscar produto..." />
                </div>
                <div className="w-24 space-y-2">
                  <Label>Qtd</Label>
                  <Input type="number" defaultValue="1" />
                </div>
                <Button variant="secondary">Adicionar</Button>
              </div>
              <Table className="mt-4 border rounded-md">
                <TableHeader>
                  <TableRow>
                    <TableHead>Cód</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Qtd</TableHead>
                    <TableHead>V.Unit</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>001</TableCell>
                    <TableCell>Servidor Rack 1U</TableCell>
                    <TableCell>2</TableCell>
                    <TableCell>R$ 4.500</TableCell>
                    <TableCell>R$ 9.000</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}

          {step === 3 && (
            <div className="bg-muted/50 p-6 rounded-lg space-y-4">
              <p className="text-sm text-muted-foreground">
                Cálculo simulado baseado na NCM do produto e regime tributário (Simples Nacional).
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <Label className="text-xs">Base Cálculo ICMS</Label>
                  <p className="font-semibold text-lg">R$ 9.000,00</p>
                </div>
                <div>
                  <Label className="text-xs">Valor ICMS</Label>
                  <p className="font-semibold text-lg text-rose-500">R$ 1.620,00</p>
                </div>
                <div>
                  <Label className="text-xs">Valor IPI</Label>
                  <p className="font-semibold text-lg">R$ 0,00</p>
                </div>
                <div>
                  <Label className="text-xs">PIS/COFINS</Label>
                  <p className="font-semibold text-lg">R$ 333,00</p>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 border rounded-lg bg-accent/5">
                <div className="flex items-center gap-3">
                  <FileText className="h-8 w-8 text-accent" />
                  <div>
                    <p className="font-bold text-lg">NFe Pronta para Emissão</p>
                    <p className="text-sm text-muted-foreground">
                      Destinatário: Empresa Exemplo S/A
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Valor Total da Nota</p>
                  <p className="text-2xl font-bold text-emerald-600">R$ 9.000,00</p>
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
          {step < 4 ? (
            <Button onClick={() => setStep(step + 1)} className="bg-accent">
              Avançar <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleEmit} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Transmitir para SEFAZ
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
