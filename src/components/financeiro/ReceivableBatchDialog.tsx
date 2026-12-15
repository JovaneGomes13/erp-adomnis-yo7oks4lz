import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { brl } from '@/lib/format'

export type ReceberBatchAction = 'receber' | 'reabrir' | 'excluir'

/**
 * Confirmação das "Ações em lote": recebe os ids selecionados, executa via
 * onConfirm e mostra o resultado (ok/erro) no próprio diálogo.
 */
export function ReceivableBatchDialog({
  open,
  onOpenChange,
  action,
  count,
  total,
  busy,
  result,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  action: ReceberBatchAction | null
  count: number
  total: number
  busy: boolean
  result: { ok: number; fail: number; msg?: string } | null
  onConfirm: () => void
}) {
  const titles: Record<ReceberBatchAction, string> = {
    receber: 'Marcar como recebido',
    reabrir: 'Voltar para em aberto',
    excluir: 'Excluir selecionados',
  }
  const descs: Record<ReceberBatchAction, string> = {
    receber:
      'Os títulos Pendentes selecionados serão baixados (é preciso ter conta de recebimento; títulos sem conta serão pulados).',
    reabrir:
      'Os títulos Recebidos selecionados voltarão para Pendente e o movimento de caixa correspondente será estornado.',
    excluir: 'Os títulos selecionados serão excluídos definitivamente. Esta ação não tem volta.',
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{action ? titles[action] : 'Ações em lote'}</DialogTitle>
          <DialogDescription>
            {action ? descs[action] : 'Selecione uma ação para os registros marcados.'}
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm">
          {count} título(s) • Total {brl(total)}
        </p>
        {result && (
          <p className="text-sm text-muted-foreground">
            {result.ok} processado(s) com sucesso
            {result.fail > 0 ? `, ${result.fail} falharam` : ''}.
            {result.msg ? ` ${result.msg}` : ''}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Fechar
          </Button>
          {action && !result && (
            <Button
              onClick={onConfirm}
              disabled={busy || count === 0}
              className={
                action === 'excluir'
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }
            >
              {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Confirmar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
