import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { brl, fmtDate } from '@/lib/format'
import pb from '@/lib/pocketbase/client'

/**
 * "Ver detalhes do lançamento": modal com todos os campos do título + dados
 * da venda/origem vinculada (quando existir). Somente leitura.
 */
export function ReceivableDetailsDialog({
  record,
  open,
  onOpenChange,
}: {
  record: any
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const [sale, setSale] = useState<any>(null)

  useEffect(() => {
    if (!open || !record?.sale_id) {
      setSale(null)
      return
    }
    pb.collection('sales')
      .getOne(String(record.sale_id), { expand: 'seller_id' })
      .then(setSale)
      .catch(() => setSale(null))
  }, [open, record?.sale_id])

  if (!record) return null

  const exp = record.expand || {}
  const rows: [string, string][] = [
    ['Situação', String(record.status ?? '—')],
    ['Valor', brl(Number(record.amount) || 0)],
    ['Vencimento', fmtDate(record.due_date)],
    ['Competência', record.competence_date ? fmtDate(record.competence_date) : '—'],
    ['Recebido em', record.receipt_date ? fmtDate(record.receipt_date) : '—'],
    ['Cliente', exp.customer_id?.name ?? '—'],
    ['Categoria', exp.category_id?.name ?? '—'],
    ['Conta de recebimento', exp.bank_account_id?.name ?? '—'],
    ['Criado em', record.created ? fmtDate(record.created) : '—'],
  ]

  const saleRows: [string, string][] = sale
    ? [
        ['Número da venda', sale.number ? `#${sale.number}` : '—'],
        ['Status da venda', String(sale.status ?? '—')],
        ['Forma de pagamento', String(sale.payment_method ?? '—')],
        ['Total da venda', brl(Number(sale.total) || 0)],
        ['Vendedor', sale.expand?.seller_id?.name ?? '—'],
        ['Origem', sale.session_id ? 'PDV (produto)' : 'Vendas de Serviços'],
      ]
    : []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Detalhes do lançamento</DialogTitle>
          <DialogDescription>{record.description}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[65vh] overflow-y-auto pr-1">
          <dl className="divide-y divide-[#e6e6e6] rounded-md border border-[#e6e6e6]">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-3 py-2 text-sm">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium text-right">{v}</dd>
              </div>
            ))}
          </dl>
          {sale && saleRows.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-semibold mb-2">Venda vinculada (origem)</p>
              <dl className="divide-y divide-[#e6e6e6] rounded-md border border-[#e6e6e6]">
                {saleRows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-3 py-2 text-sm">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
