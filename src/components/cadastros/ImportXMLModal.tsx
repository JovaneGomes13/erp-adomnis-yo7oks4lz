import { useState } from 'react'
import { FileCode, Upload, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import useContactStore, { addSupplier, updateSupplier } from '@/stores/useContactStore'

export function ImportXMLModal() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const [parsedData, setParsedData] = useState<any>(null)
  const { suppliers } = useContactStore()
  const { toast } = useToast()

  const handleUploadClick = () => {
    // Simulando leitura de XML de NFe
    setTimeout(() => {
      const mockParsedData = {
        cnpj: '45.999.888/0001-22',
        razaoSocial: 'Fornecedor Extraído do XML S/A',
        nomeFantasia: 'Fornecedor XML',
        endereco: 'Rua das Indústrias, 500',
        telefone: '(11) 4000-5000',
        email: 'nfe@fornecedorxml.com.br',
      }
      setParsedData(mockParsedData)
      setStep(2)
    }, 800)
  }

  const handleConfirm = () => {
    if (!parsedData) return

    const existing = suppliers.find((s) => s.cnpj === parsedData.cnpj)

    if (existing) {
      updateSupplier(existing.id, {
        razaoSocial: parsedData.razaoSocial,
        telefone: parsedData.telefone,
        email: parsedData.email,
      })
      toast({
        title: 'Fornecedor Atualizado',
        description: 'Os dados do fornecedor foram atualizados com as informações do XML.',
        className: 'bg-emerald-50 border-emerald-200',
      })
    } else {
      addSupplier({
        razaoSocial: parsedData.razaoSocial,
        nomeFantasia: parsedData.nomeFantasia,
        cnpj: parsedData.cnpj,
        contato: '-',
        telefone: parsedData.telefone,
        email: parsedData.email,
        categoria: 'Geral',
        status: 'Ativo',
      })
      toast({
        title: 'Fornecedor Cadastrado',
        description: 'Novo fornecedor criado a partir do XML da nota.',
        className: 'bg-emerald-50 border-emerald-200',
      })
    }

    setStep(1)
    setParsedData(null)
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) {
          setTimeout(() => {
            setStep(1)
            setParsedData(null)
          }, 300)
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
        >
          <FileCode className="mr-2 h-4 w-4" /> Importar XML
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Importar Dados via XML (NFe)</DialogTitle>
          <DialogDescription>
            Automatize o cadastro lendo o arquivo XML da nota fiscal emitida pelo seu fornecedor.
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="py-10 flex flex-col items-center justify-center border-2 border-dashed border-[#e6e6e6] rounded-lg mt-4 bg-slate-50/50">
            <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
              <Upload className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="font-medium mb-1">Selecione ou arraste o arquivo XML</p>
            <p className="text-sm text-muted-foreground mb-6">
              Apenas arquivos .xml são suportados
            </p>
            <Button onClick={handleUploadClick}>Buscar Arquivo</Button>
          </div>
        )}

        {step === 2 && parsedData && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-800">
              <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              <div>
                <p className="font-semibold text-sm">Leitura concluída com sucesso</p>
                <p className="text-xs opacity-90">Revise os dados antes de salvar no sistema.</p>
              </div>
            </div>

            <div className="bg-muted/50 p-4 rounded-md space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2 border-b pb-2">
                <span className="text-muted-foreground font-medium">CNPJ:</span>
                <span className="col-span-2 font-mono">{parsedData.cnpj}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b pb-2">
                <span className="text-muted-foreground font-medium">Razão Social:</span>
                <span className="col-span-2 font-medium">{parsedData.razaoSocial}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b pb-2">
                <span className="text-muted-foreground font-medium">Email:</span>
                <span className="col-span-2">{parsedData.email}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="text-muted-foreground font-medium">Telefone:</span>
                <span className="col-span-2">{parsedData.telefone}</span>
              </div>
            </div>

            {suppliers.some((s) => s.cnpj === parsedData.cnpj) && (
              <p className="text-sm text-amber-600 bg-amber-50 p-2 rounded px-3">
                <span className="font-bold">Atenção:</span> Este fornecedor já existe na sua base.
                Ao confirmar, os dados serão atualizados.
              </p>
            )}

            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                Cancelar
              </Button>
              <Button
                onClick={handleConfirm}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Confirmar Importação
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
