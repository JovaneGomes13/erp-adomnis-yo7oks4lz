import { Dialog, DialogContent, DialogTitle, DialogHeader } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Printer, QrCode } from 'lucide-react'
import { NfceNote, NfceConfig } from '@/stores/useNfceStore'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  note: NfceNote | null
  config: NfceConfig
}

export function DanfeModal({ open, onOpenChange, note, config }: Props) {
  if (!note) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px] p-0 border-0 overflow-hidden bg-[#fffaeb] shadow-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>DANFE NFC-e Preview</DialogTitle>
        </DialogHeader>
        <div className="p-6 font-mono text-[11px] leading-tight text-slate-900 max-h-[70vh] overflow-y-auto print:max-h-none print:bg-white print:p-0">
          <div className="text-center mb-4">
            <h2 className="font-bold text-sm uppercase">
              {config.razaoSocial || 'EMPRESA PADRÃO LTDA'}
            </h2>
            <p>
              CNPJ: {config.cnpj || '00.000.000/0000-00'} IE: {config.ie || 'ISENTO'}
            </p>
            <p>{config.endereco || 'Endereço não configurado'}</p>
          </div>
          <div className="border-y border-dashed border-slate-400 py-2 text-center font-bold mb-4">
            <p className="text-sm">DANFE NFC-e</p>
            <p className="text-[10px] font-normal mt-1">
              Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica
            </p>
          </div>
          <div className="mb-4">
            <div className="flex justify-between font-bold border-b border-slate-300 pb-1 mb-1 text-[10px]">
              <span>DESCRIÇÃO</span>
              <span>QTDxUNxVL</span>
              <span>TOTAL</span>
            </div>
            <div className="flex justify-between items-start mb-1">
              <span className="flex-1 pr-2 uppercase">Venda de Mercadorias (PDV)</span>
              <span className="w-16 text-center">1xUNx{note.valor.toFixed(2)}</span>
              <span className="w-12 text-right">{note.valor.toFixed(2)}</span>
            </div>
          </div>
          <div className="space-y-1 mb-4 border-t border-slate-300 pt-2 font-bold">
            <div className="flex justify-between">
              <span>QTD TOTAL DE ITENS</span>
              <span>1</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span>VALOR TOTAL R$</span>
              <span>{note.valor.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-normal mt-2">
              <span>FORMA DE PAGAMENTO</span>
              <span>VALOR PAGO</span>
            </div>
            <div className="flex justify-between font-normal">
              <span>Dinheiro/Cartão</span>
              <span>{note.valor.toFixed(2)}</span>
            </div>
          </div>
          <div className="text-center space-y-1 mb-4 border-t border-dashed border-slate-400 pt-4">
            <p>CONSUMIDOR NÃO IDENTIFICADO</p>
            <p className="font-bold mt-2">
              NFC-e nº {note.numero} Série {note.serie}
            </p>
            <p>{note.date}</p>
            <p className="font-bold mt-2">Protocolo de Autorização:</p>
            <p>{note.protocol}</p>
          </div>
          <div className="flex justify-center border-t border-dashed border-slate-400 pt-4">
            <QrCode className="w-28 h-28 text-slate-800" />
          </div>
        </div>
        <div className="bg-slate-100 p-3 border-t border-slate-200 flex justify-end gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button
            size="sm"
            className="bg-slate-800 text-white hover:bg-slate-900"
            onClick={() => window.print()}
          >
            <Printer className="w-4 h-4 mr-2" /> Imprimir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
