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
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'
import { useAuth } from '@/hooks/use-auth'
import { parseNFeXML } from '@/lib/xml-parser'

export function ImportXMLModal({ onImported }: { onImported?: () => void }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const [parsedData, setParsedData] = useState<any>(null)
  const { toast } = useToast()

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const nfe = parseNFeXML(text)
      if (!nfe) {
        throw new Error('Não foi possível ler o XML da NFe.')
      }

      setParsedData({
        document: nfe.emitente.cnpj,
        name: nfe.emitente.nome,
        street: nfe.emitente.logradouro,
        number: nfe.emitente.numero,
        complement: nfe.emitente.complemento,
        city: nfe.emitente.municipio,
        state: nfe.emitente.uf,
        zip_code: nfe.emitente.cep,
        phone: nfe.emitente.fone,
        email: nfe.emitente.email || '',
      })
      setStep(2)
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleConfirm = async () => {
    if (!parsedData) return

    try {
      let existing
      try {
        existing = await pb
          .collection('suppliers')
          .getFirstListItem(withCompanyFilter(`document="${parsedData.document}"`))
      } catch (e) {
        // Not found
      }

      if (existing) {
        await pb.collection('suppliers').update(existing.id, parsedData)
        toast({
          title: 'Fornecedor Atualizado',
          description: 'Os dados do fornecedor foram atualizados com as informações do XML.',
          className: 'bg-emerald-50 border-emerald-200',
        })
      } else {
        await pb.collection('suppliers').create(
          withCompany({
            ...parsedData,
            user_id: user?.id,
          }),
        )
        toast({
          title: 'Fornecedor Cadastrado',
          description: 'Novo fornecedor criado a partir do XML da nota.',
          className: 'bg-emerald-50 border-emerald-200',
        })
      }

      onImported?.()
      setStep(1)
      setParsedData(null)
      setOpen(false)
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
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
          <div className="py-10 flex flex-col items-center justify-center border-2 border-dashed border-[#e6e6e6] rounded-lg mt-4 bg-slate-50/50 relative">
            <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
              <Upload className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="font-medium mb-1">Selecione ou arraste o arquivo XML</p>
            <p className="text-sm text-muted-foreground mb-6">
              Apenas arquivos .xml são suportados
            </p>
            <Button className="relative">
              Buscar Arquivo
              <input
                type="file"
                accept=".xml"
                onChange={handleUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </Button>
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
                <span className="col-span-2 font-mono">{parsedData.document}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b pb-2">
                <span className="text-muted-foreground font-medium">Razão Social:</span>
                <span className="col-span-2 font-medium">{parsedData.name}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-b pb-2">
                <span className="text-muted-foreground font-medium">Cidade/UF:</span>
                <span className="col-span-2">
                  {parsedData.city}/{parsedData.state}
                </span>
              </div>
            </div>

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
