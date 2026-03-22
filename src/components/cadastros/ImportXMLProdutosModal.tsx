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
import { addProduct } from '@/stores/useInventoryStore'

export function ImportXMLProdutosModal() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const [parsedData, setParsedData] = useState<any[] | null>(null)
  const { toast } = useToast()

  const handleUploadClick = () => {
    setTimeout(() => {
      setParsedData([
        {
          name: 'Teclado Mecânico RGB',
          ean: '7894561230001',
          ncm: '8471.60.52',
          cfop: '5102',
          csosn: '102',
          sku: 'PER-005',
          costPrice: 150.0,
          sellPrice: 350.0,
          currentStock: 10,
          minStock: 2,
          unit: 'UN',
        },
        {
          name: 'Mouse Wireless Pro',
          ean: '7894561230002',
          ncm: '8471.60.53',
          cfop: '5102',
          csosn: '102',
          sku: 'PER-006',
          costPrice: 80.0,
          sellPrice: 180.0,
          currentStock: 15,
          minStock: 3,
          unit: 'UN',
        },
      ])
      setStep(2)
    }, 800)
  }

  const handleConfirm = () => {
    if (!parsedData) return
    parsedData.forEach((p) => addProduct(p))
    toast({
      title: 'Produtos Importados',
      description: `${parsedData.length} produtos foram adicionados ao estoque com sucesso.`,
      className: 'bg-emerald-50 border-emerald-200',
    })
    setOpen(false)
    setTimeout(() => {
      setStep(1)
      setParsedData(null)
    }, 300)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o)
          setTimeout(() => {
            setStep(1)
            setParsedData(null)
          }, 300)
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
        >
          <FileCode className="mr-2 h-4 w-4" /> Importar XML (NFe)
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Importar Produtos via XML</DialogTitle>
          <DialogDescription>
            Automatize a entrada de estoque lendo o arquivo XML da nota fiscal do fornecedor.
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
            <Button
              onClick={handleUploadClick}
              className="bg-[#024756] text-white hover:bg-[#024756]/90"
            >
              Buscar Arquivo
            </Button>
          </div>
        )}

        {step === 2 && parsedData && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-800">
              <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              <div>
                <p className="font-semibold text-sm">Leitura concluída com sucesso</p>
                <p className="text-xs opacity-90">
                  {parsedData.length} novos itens identificados no XML.
                </p>
              </div>
            </div>

            <div className="max-h-[250px] overflow-auto space-y-2 border border-[#e6e6e6] rounded-md p-2 bg-muted/30">
              {parsedData.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white border border-[#e6e6e6] rounded shadow-sm text-sm"
                >
                  <p className="font-semibold">{item.name}</p>
                  <div className="flex justify-between mt-2 text-muted-foreground text-xs">
                    <span>
                      SKU: {item.sku} | EAN: {item.ean}
                    </span>
                    <span>
                      Qtd a Inserir: {item.currentStock} {item.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                Cancelar
              </Button>
              <Button
                onClick={handleConfirm}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Confirmar e Adicionar
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
