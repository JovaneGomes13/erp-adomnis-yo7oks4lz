import { CheckCircle2, Download, FileText, Printer, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LC116_SERVICES } from '@/lib/lc116'
import { brl, fmtDate } from '@/lib/format'
import { isNfseAutorizada, type NfseEmitter, type NfseNote } from '@/services/nfse'

type Props = {
  note: NfseNote | null
  emitter: NfseEmitter | null
  open: boolean
  onOpenChange: (o: boolean) => void
  onDownloadXml: (n: NfseNote) => void
}

/** Visualização completa da nota (menu de ações "Visualizar NFS-e"), imprimível. */
export default function NfseViewDialog({
  note,
  emitter,
  open,
  onOpenChange,
  onDownloadXml,
}: Props) {
  const serviceLabel = (code: string) => {
    const s = LC116_SERVICES.find((x) => x.code === code)
    return s ? `${s.code} — ${s.description}` : code
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto print:max-h-none print:overflow-visible">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#024756]" />
            NFS-e nº {note?.number}
            <span className="ml-2">
              <Badge variant="outline">{note?.status}</Badge>
            </span>
          </DialogTitle>
        </DialogHeader>
        {note && (
          <div className="space-y-4 text-sm print:text-black">
            {isNfseAutorizada(note) && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-1">
                <p className="flex items-center gap-2 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" /> Autorizada no fisco
                </p>
                {note.access_key && (
                  <p className="break-all font-mono text-xs">Chave de acesso: {note.access_key}</p>
                )}
                {note.fiscal_number && <p>Número da NFS-e (fisco): {note.fiscal_number}</p>}
                {note.authorized_at && <p>Emissão no fisco: {fmtDate(note.authorized_at)}</p>}
                {note.portal_protocol && <p>Protocolo: {note.portal_protocol}</p>}
              </div>
            )}
            <div className="rounded-lg border p-4 space-y-1">
              <p className="font-semibold">Prestador</p>
              <p>
                {emitter?.razao_social} — CNPJ {emitter?.cnpj}
              </p>
              {emitter?.im && <p>IM: {emitter.im}</p>}
              {emitter?.endereco && <p>{emitter.endereco}</p>}
            </div>
            <div className="rounded-lg border p-4 space-y-1">
              <p className="font-semibold">Tomador</p>
              <p>{note.tomador_data?.nome}</p>
              {note.tomador_data?.doc && (
                <p>
                  {note.tomador_data.docTipo === 'cpf' ? 'CPF' : 'CNPJ'}: {note.tomador_data.doc}
                </p>
              )}
              {note.tomador_data?.email && <p>E-mail: {note.tomador_data.email}</p>}
            </div>
            <div className="rounded-lg border p-4 space-y-1">
              <p className="font-semibold">Serviço</p>
              <p>{serviceLabel(note.service_code)}</p>
              <p>{note.service_description}</p>
              <p>Competência: {fmtDate(note.competence_date)}</p>
            </div>
            <div className="rounded-lg border p-4 space-y-1">
              <p className="font-semibold">Valores</p>
              <p>Valor bruto: {brl(note.gross_value)}</p>
              <p>
                ISS: {brl(note.iss_value)} {note.iss_retained ? '(retido)' : '(não retido)'}
              </p>
              {(Number(note.cbs_value) > 0 || Number(note.ibs_value) > 0) && (
                <>
                  <p>CBS: {brl(note.cbs_value)}</p>
                  <p>IBS: {brl(note.ibs_value)}</p>
                </>
              )}
              <p className="font-semibold">Valor líquido: {brl(note.net_value)}</p>
            </div>
            <div className="flex gap-2 print:hidden">
              <Button variant="outline" onClick={() => onDownloadXml(note)}>
                <Download className="mr-2 h-4 w-4" /> Download do XML
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="mr-2 h-4 w-4" /> Imprimir
              </Button>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                <X className="mr-2 h-4 w-4" /> Fechar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
