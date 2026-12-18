import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, TriangleAlert } from 'lucide-react'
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
import { getQuoteItemsOf } from '@/services/product-quotes'
import { createProductQuoteSale } from '@/services/product-quote-conversion'
import type { QuoteSalePayment } from '@/services/quote-conversion'
import type { QuoteItemInput } from '@/services/quotes'
import type { ProductRecord } from '@/services/catalog'

/**
 * Modal de conversão de ORÇAMENTO DE PRODUTO em venda: CONFIRMAÇÃO com a
 * lista de itens e totais do orçamento + condição de pagamento →
 * createProductQuoteSale (venda + títulos 'Pendente' no Contas a Receber +
 * baixa de estoque server-side via hook on_sale_item_stock.js).
 *
 * Defesa ANTES de gravar: soma a quantidade pedida por produto e compara com
 * o estoque atual — se não der, o botão bloqueia e a mensagem nomeia o
 * produto (o hook do servidor valida de novo; aqui o usuário é avisado
 * antes de qualquer gravação).
 *
 * Depois de converter: mostra a venda gerada e encaminha para o fluxo de NFe
 * de produtos já existente (tela Notas fiscais de produtos) — a transmissão
 * SEFAZ não é parte desta rodada.
 *
 * Funciona para os DOIS caminhos de geração de venda: orçamento recém-criado
 * (modal de formulário → onGenerateSale) e orçamento JÁ EXISTENTE aprovado
 * (botão "Gerar venda" na linha da listagem). O `produtos` é opcional porque a
 * lista pode não ter chegado — nesse caso a checagem local de estoque é
 * pulada e a validação definitiva fica no hook do servidor
 * (on_sale_item_stock.js), que derruba a conversão com o nome do produto.
 */
export function ProductQuoteConvertModal({
  open,
  onOpenChange,
  onConverted,
  quote,
  categories,
  produtos = [],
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
  /** Opcional: a defesa de estoque só bloqueia quando o produto está na lista. */
  produtos?: ProductRecord[]
}) {
  const { toast } = useToast()
  const [pay, setPay] = useState<QuoteSalePayment>({
    forma: '',
    categoryId: '',
    parcelado: false,
    parcelas: '2',
    primeiroVencimento: todayISO(),
  })
  const [items, setItems] = useState<QuoteItemInput[]>([])
  const [itensLoading, setItensLoading] = useState(false)
  const [converting, setConverting] = useState(false)
  const [saleGerada, setSaleGerada] = useState<string | null>(null)

  // Itens do orçamento — a página passa só o cabeçalho; a lista vem da
  // coleção quote_items (mesma leitura da edição do orçamento).
  const carregarItens = useCallback(async () => {
    if (!quote?.id) {
      setItems([])
      return
    }
    setItensLoading(true)
    try {
      const list = await getQuoteItemsOf(quote.id)
      setItems(list)
    } catch {
      setItems([])
    } finally {
      setItensLoading(false)
    }
  }, [quote?.id])

  useEffect(() => {
    if (!open) return
    setSaleGerada(null)
    setPay({
      forma: '',
      categoryId: '',
      parcelado: false,
      parcelas: '2',
      primeiroVencimento: todayISO(),
    })
    void carregarItens()
  }, [open, carregarItens])

  /** Quantidade pedida por produto (itens repetidos somam). */
  const pedidoPorProduto = new Map<string, number>()
  for (const it of items) {
    const pid = String(it.product_id || '')
    if (!pid) continue
    pedidoPorProduto.set(pid, (pedidoPorProduto.get(pid) || 0) + (Number(it.quantity) || 0))
  }

  /** Produtos sem estoque suficiente para o pedido — bloqueiam a conversão. */
  const semEstoque = Array.from(pedidoPorProduto.entries())
    .map(([pid, qtd]) => {
      const p = produtos.find((x) => x.id === pid)
      const estoque = Number(p?.stock) || 0
      return { nome: p?.name || 'Produto', qtd, estoque }
    })
    .filter((x) => x.estoque < x.qtd)

  const totalItens = items.reduce((acc, it) => acc + (Number(it.total_price) || 0), 0)

  const convert = async () => {
    if (!quote || semEstoque.length > 0) return
    setConverting(true)
    try {
      const saleId = await createProductQuoteSale(quote, pay)
      setSaleGerada(saleId)
      toast({ title: 'Venda criada com estoque baixado e títulos no Contas a Receber.' })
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
      <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto">
        {saleGerada ? (
          <>
            <DialogHeader>
              <DialogTitle>Venda gerada</DialogTitle>
              <DialogDescription>
                A venda foi criada: estoque baixado no servidor e títulos 'Pendente' no Contas a
                Receber. A nota fiscal de produto (NFe) é emitida pelo fluxo próprio — importe ou
                registre a nota autorizada na tela de NFe.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Fechar
              </Button>
              <Button asChild className="bg-[#024756] hover:bg-[#024756]/90 text-white">
                <Link to="/vendas-produtos/nfe" aria-label="Emitir NFe da venda gerada">
                  <FileText className="mr-1 size-4" /> Emitir NFe
                </Link>
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Converter orçamento em venda</DialogTitle>
              <DialogDescription>
                Confira os itens do orçamento {quote?.number ? `nº ${quote.number}` : ''} e escolha
                a condição de recebimento. A baixa de estoque acontece no servidor e os títulos
                nascem 'Pendente' no Contas a Receber.
              </DialogDescription>
            </DialogHeader>

            {/* Confirmação: itens e totais do orçamento */}
            <div className="rounded-md border">
              <table className="w-full text-sm">
                <caption className="sr-only">Itens do orçamento a converter</caption>
                <thead>
                  <tr className="border-b bg-muted/30 text-left">
                    <th scope="col" className="p-2 font-medium">
                      Item
                    </th>
                    <th scope="col" className="p-2 font-medium text-right">
                      Qtd.
                    </th>
                    <th scope="col" className="p-2 font-medium text-right">
                      Unitário
                    </th>
                    <th scope="col" className="p-2 font-medium text-right">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {itensLoading ? (
                    <tr>
                      <td colSpan={4} className="p-2 text-sm text-muted-foreground">
                        Carregando itens...
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-2 text-sm text-muted-foreground">
                        O orçamento não tem itens de produto.
                      </td>
                    </tr>
                  ) : (
                    items.map((it, i) => (
                      <tr key={i}>
                        <td scope="row" className="p-2">
                          {it.description || 'Produto'}
                        </td>
                        <td className="p-2 text-right tabular-nums">{Number(it.quantity) || 0}</td>
                        <td className="p-2 text-right tabular-nums">
                          {brl(Number(it.unit_price) || 0)}
                        </td>
                        <td className="p-2 text-right tabular-nums">
                          {brl(Number(it.total_price) || 0)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-muted/30">
                    <td colSpan={3} className="p-2 text-right font-medium">
                      Total do orçamento
                    </td>
                    <td className="p-2 text-right font-medium tabular-nums">
                      {brl(Number(quote?.total) || totalItens)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Bloqueio de estoque ANTES de gravar — nomeia o produto faltante */}
            {semEstoque.length > 0 && (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <div className="flex items-center gap-2 font-medium">
                  <TriangleAlert className="size-4" aria-hidden /> Estoque insuficiente — venda
                  bloqueada:
                </div>
                <ul className="mt-1 list-inside list-disc" role="list">
                  {semEstoque.map((x) => (
                    <li key={x.nome}>
                      <span className="font-medium">{x.nome}</span>: pedido {x.qtd}, estoque atual{' '}
                      {x.estoque}.
                    </li>
                  ))}
                </ul>
              </div>
            )}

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
                disabled={converting || itensLoading || semEstoque.length > 0}
                className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              >
                {converting ? 'Convertendo...' : 'Converter em venda'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
