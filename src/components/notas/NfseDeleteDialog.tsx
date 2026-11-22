import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Loader2, Trash2 } from 'lucide-react'
import type { NfseNote } from '@/services/nfse'

// Confirmação da exclusão de NFS-e: avisa que o título de Contas a Receber
// gerado pela nota também será excluído e que, se ele já tiver sido recebido, a
// movimentação bancária some e o saldo da conta é estornado (via hooks do
// backend — o frontend nunca mexe em saldo).
export default function NfseDeleteDialog({
  note,
  open,
  onOpenChange,
  onConfirm,
  busy,
}: {
  note: NfseNote | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  busy?: boolean
}) {
  const temTitulo = !!note?.receivable_id
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir NFS-e nº {note?.number}?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm">
              <p>
                Esta ação não pode ser desfeita. A nota será removida do histórico e a numeração não
                será reutilizada.
              </p>
              {temTitulo ? (
                <p>
                  O título <strong>“{note?.expand?.receivable_id?.description}”</strong> vinculado
                  em <strong>Contas a Receber</strong> também será excluído. Se ele já tiver sido
                  recebido, a movimentação bancária vinculada será removida e o saldo da conta será
                  estornado automaticamente.
                </p>
              ) : (
                <p>Esta nota não tem título de Contas a Receber vinculado.</p>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
            disabled={busy}
            className="bg-rose-600 hover:bg-rose-700 text-white"
          >
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="mr-2 h-4 w-4" />
            )}
            Excluir nota
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
