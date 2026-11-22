import { CheckCircle2, Copy, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { EXIGIBILIDADE_ISS, LC116_SERVICES } from '@/lib/lc116'
import { type NfseEmitter, type NfseNote } from '@/services/nfse'

const brl = (v: number) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const CopyField = ({ label, value, mono }: { label: string; value: string; mono?: boolean }) => {
  const { toast } = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast({ title: 'Copiado', description: `${label}: ${value}` })
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Copie manualmente.',
        variant: 'destructive',
      })
    }
  }
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#e6e6e6] px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-sm font-semibold break-all ${mono ? 'font-mono' : ''}`}>{value}</p>
      </div>
      <Button variant="ghost" size="sm" className="h-7 px-2 shrink-0 text-[#024756]" onClick={copy}>
        <Copy className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}

const Row = ({ label, value }: { label: string; value: string }) =>
  value ? (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  ) : null

// Recibo de NFS-e — para nota "pronta para transmissão" mostra o espelho do DPS;
// para nota Autorizada mostra também chave de acesso, número do fisco e data de
// emissão. Impressão via window.print (o usuário imprime ou salva em PDF).
export default function NfseReciboDialog({
  note,
  emitter,
  open,
  onOpenChange,
}: {
  note: NfseNote | null
  emitter: NfseEmitter | null
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { toast } = useToast()
  if (!note) return null
  const t = (note.tomador_data || {}) as Record<string, any>
  const autorizada = note.status === 'autorizada' || note.status === 'transmitida'
  const service = LC116_SERVICES.find((s) => s.code === note.service_code)
  const exig = EXIGIBILIDADE_ISS.find(
    (e) => e.code === note.dps_payload?.dps?.servico?.exigibilidadeISS,
  )
  const tomadorEndereco = [
    t.logradouro && `${t.logradouro}${t.numero ? `, ${t.numero}` : ''}`,
    t.bairro,
    t.cidade && `${t.cidade}${t.uf ? `/${t.uf}` : ''}`,
    t.cep && `CEP ${t.cep}`,
  ]
    .filter(Boolean)
    .join(' — ')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Recibo NFS-e nº {note.number}
            {autorizada ? (
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
                Autorizada
              </Badge>
            ) : (
              <Badge variant="outline">Pronta para transmissão</Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {autorizada
              ? 'Nota autorizada pelo fisco — dados de autorização abaixo.'
              : 'Nota pronta para transmissão no Emissor Nacional — ainda sem autorização do fisco.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {autorizada && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> Autorização
              </p>
              {note.access_key && (
                <CopyField label="Chave de acesso (44 dígitos)" value={note.access_key} mono />
              )}
              {note.fiscal_number && (
                <CopyField label="Número da NFS-e (fisco)" value={note.fiscal_number} />
              )}
              {note.authorized_at && (
                <Row
                  label="Emissão no fisco"
                  value={new Date(note.authorized_at).toLocaleString('pt-BR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                />
              )}
              {note.portal_protocol && (
                <Row label="Protocolo / observação" value={note.portal_protocol} />
              )}
            </div>
          )}

          <div className="rounded-lg border border-[#e6e6e6] p-3 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Prestador
            </p>
            <Row label="Razão social" value={emitter?.razao_social || ''} />
            <Row label="CNPJ" value={emitter?.cnpj || ''} />
            <Row label="Inscrição municipal" value={emitter?.im || ''} />
            <Row label="Regime" value={emitter?.regime || ''} />
          </div>

          <div className="rounded-lg border border-[#e6e6e6] p-3 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Tomador
            </p>
            <Row label="Nome / Razão social" value={t.nome || ''} />
            <Row label={t.docTipo === 'cpf' ? 'CPF' : 'CNPJ'} value={t.doc || ''} />
            <Row label="Endereço" value={tomadorEndereco} />
            <Row label="E-mail" value={t.email || ''} />
          </div>

          <div className="rounded-lg border border-[#e6e6e6] p-3 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Serviço e tributação
            </p>
            <Row label="Código LC 116" value={note.service_code || ''} />
            <Row label="Descrição" value={service?.description || ''} />
            <Row label="Discriminação" value={note.service_description || ''} />
            <Row
              label="Competência"
              value={note.competence_date ? String(note.competence_date).slice(0, 10) : ''}
            />
            <Row label="Exigibilidade ISS" value={exig ? `${exig.label}` : ''} />
            <Row label="ISS retido" value={note.iss_retained ? 'Sim' : 'Não'} />
            <Row label="Valor dos serviços" value={brl(note.gross_value)} />
            {Number(note.iss_value) > 0 && <Row label="ISS" value={brl(note.iss_value)} />}
            {Number(note.cbs_value) > 0 && <Row label="CBS" value={brl(note.cbs_value)} />}
            {Number(note.ibs_value) > 0 && <Row label="IBS" value={brl(note.ibs_value)} />}
            <Row label="Valor líquido" value={brl(note.net_value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
            onClick={() => window.print()}
          >
            <Printer className="mr-2 h-4 w-4" /> Imprimir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
