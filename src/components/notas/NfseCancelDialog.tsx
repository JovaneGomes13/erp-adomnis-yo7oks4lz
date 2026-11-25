import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { NfseNote } from '@/services/nfse'

type Props = {
  note: NfseNote | null
  /** status real do título vinculado ('Recebido' bloqueia o cancelamento) */
  receivableStatus?: string
  open: boolean
  onOpenChange: (o: boolean) => void
  onConfirm: (motivo: string) => void
  busy?: boolean
}

/**
 * Confirmação do cancelamento de NFS-e (lista "Notas emitidas" — estilo Conta
 * Azul). NUNCA apaga registros: nota vai para 'cancelada' e o título vinculado
 * para 'Cancelado'. Título já Recebido é bloqueado aqui (e de novo no serviço,
 * para cobrir corrida) — o ERP nunca estorna movimentação sozinho.
 */
export default function NfseCancelDialog({
  note,
  receivableStatus,
  open,
  onOpenChange,
  onConfirm,
  busy,
}: Props) {
  const [motivo, setMotivo] = useState('')

  useEffect(() => {
    if (open) setMotivo('')
  }, [open, note?.id])

  const blocked = receivableStatus === 'Recebido'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Cancelar NFS-e nº {note?.number ?? ''}?</DialogTitle>
          <DialogDescription>
            A nota e o título em Contas a Receber ficam com status "Cancelado" — nenhum registro é
            apagado. Se a nota já foi autorizada no fisco, cancele-a também no portal (nfse.gov.br):
            o cancelamento aqui é apenas do controle interno do ERP.
          </DialogDescription>
        </DialogHeader>

        {blocked ? (
          <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            O título vinculado já foi RECEBIDO (baixado). Estorne o recebimento em Contas a Receber
            antes de cancelar a nota — o ERP não estorna movimentações bancárias automaticamente.
          </p>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="nfse-cancel-motivo">Motivo / observação (opcional)</Label>
            <Textarea
              id="nfse-cancel-motivo"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex.: serviço não prestado, dessistência do cliente…"
              rows={3}
            />
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Voltar
          </Button>
          {!blocked && (
            <Button
              className="bg-rose-600 hover:bg-rose-700 text-white"
              disabled={busy}
              onClick={() => onConfirm(motivo)}
            >
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Cancelar nota
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
