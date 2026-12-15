import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ProductSalePaymentFields } from '@/components/vendas-produtos/ProductSalePaymentFields'
import { useToast } from '@/hooks/use-toast'
import { brl, todayISO } from '@/lib/format'
import { createProductQuoteSale } from '@/services/product-quote-conversion'
import type { QuoteSalePayment } from '@/services/quote-conversion'

/**
 * Modal de conversão de ORÇAMENTO DE PRODUTO em venda: condição de pagamento
 * (à vista / a prazo) → createProductQuoteSale (venda + títulos 'Pendente' no
 * Contas a Receber + baixa de estoque server-side via hook).
 */
export function ProductQuoteConvertModal({
  open,
  onOpenChange,
  onConverted,
  quote,
  categories,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onConverted: () => void
  quote: {
    id: string
    number?: number
    customer_id: string
    customer_name?: string
    total: number
    issue_date: string
  } | null
  categories: { id: string; name: string }[]
}) {
  const { toast } = useToast()
  const [pay, setPay] = useState<QuoteSalePayment>({
    forma: '',
    categoryId: '',
    parcelado: false,
    parcelas: '2',
    primeiroVencimento: todayISO(),
  })
  const [converting, setConverting] = useState(false)

  const convert = async () => {
    if (!quote) return
    setConverting(true)
    try {
      await createProductQuoteSale(quote, pay)
      toast({ title: 'Venda criada com estoque baixado e títulos no Contas a Receber.' })
      onOpenChange(false)
      onConverted()
    } catch (err) {
      toast({
        title: 'Falha ao converter orçamento',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setConverting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Converter orçamento em venda</DialogTitle>
          <DialogDescription>
            Total {brl(Number(quote?.total) || 0)} — condição de recebimento. O estoque é baixado no
            servidor e os títulos nascem 'Pendente' no Contas a Receber.
          </DialogDescription>
        </DialogHeader>
        <ProductSalePaymentFields
          pay={pay}
          onChange={setPay}
          total={Number(quote?.total) || 0}
          categories={categories}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Voltar
          </Button>
          <Button
            onClick={convert}
            disabled={converting}
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
          >
            {converting ? 'Convertendo...' : 'Converter em venda'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
