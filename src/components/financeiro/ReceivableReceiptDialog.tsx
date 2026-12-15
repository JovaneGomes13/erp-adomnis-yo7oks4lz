import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { brl, fmtDate } from '@/lib/format'

/**
 * Recibo imprimível do título recebido: janela simples em nova aba com layout
 * de recibo (via CSS @media print em main.css) — sem gerar PDF no servidor.
 */
export function ReceivableReceiptDialog({
  record,
  open,
  onOpenChange,
}: {
  record: any
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  if (!record) return null
  const exp = record.expand || {}
  const companyName = exp.company?.name || 'Adomnis ERP'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md print:max-w-none print:border-0 print:shadow-none">
        <DialogHeader className="print:hidden">
          <DialogTitle>Recibo</DialogTitle>
          <DialogDescription>
            Pré-visualização — use Imprimir para gerar a via do cliente.
          </DialogDescription>
        </DialogHeader>
        <div id="recibo-print" className="space-y-3 text-sm">
          <div className="text-center border-b pb-3">
            <p className="font-bold text-base">{companyName}</p>
            <p className="text-muted-foreground text-xs">Recibo de pagamento</p>
          </div>
          <p>
            Recebemos de <strong>{exp.customer_id?.name || '—'}</strong> a quantia de{' '}
            <strong>{brl(Number(record.amount) || 0)}</strong>, referente a{' '}
            <strong>{record.description || '—'}</strong>.
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <span>
              Vencimento: <strong className="text-foreground">{fmtDate(record.due_date)}</strong>
            </span>
            <span>
              Recebido em:{' '}
              <strong className="text-foreground">
                {record.receipt_date ? fmtDate(record.receipt_date) : '—'}
              </strong>
            </span>
            <span>
              Forma: <strong className="text-foreground">{exp.bank_account_id?.name || '—'}</strong>
            </span>
            <span>
              Situação: <strong className="text-foreground">{String(record.status ?? '—')}</strong>
            </span>
          </div>
          <p className="text-center text-xs text-muted-foreground pt-3 border-t">
            Emitido pelo Adomnis ERP em {fmtDate(new Date().toISOString())}
          </p>
        </div>
        <DialogFooter className="print:hidden">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button className="bg-[#024756] text-white" onClick={() => window.print()}>
            Imprimir recibo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
