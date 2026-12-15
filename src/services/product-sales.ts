import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter } from '@/lib/company'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { splitParcelas, addMonthsClamped, type QuoteSalePayment } from '@/services/quote-conversion'
import type { QuoteItemInput } from '@/services/quotes'

/**
 * Venda de produto avulsa (sem orçamento) — mesmo caminho da conversão:
 * sales + títulos 'Pendente' (sem bank_transaction) + sale_items com
 * item_kind='produto' (o hook on_sale_item_stock.js valida e baixa o estoque
 * no servidor). Desfecho automático (deleteSaleCascade) se qualquer passo
 * falhar depois da venda criada.
 */
export async function createProductSale(data: {
  customer_id: string
  items: QuoteItemInput[]
  total: number
  issue_date: string
  pay: QuoteSalePayment
}): Promise<string> {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')

  const total = Math.round((Number(data.total) || 0) * 100) / 100
  const forma = (data.pay?.forma || '').trim()
  if (!forma) throw new Error('Escolha a forma de recebimento da venda.')
  const category_id = (data.pay?.categoryId || '').trim()
  if (!category_id) throw new Error('Cadastre uma categoria de receita antes de vender.')
  const primeiro = (data.pay?.primeiroVencimento || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(primeiro))
    throw new Error('Informe a data do primeiro vencimento.')
  const numParcelas = data.pay.parcelado ? Math.floor(Number(data.pay.parcelas) || 1) : 1
  if (numParcelas < 1) throw new Error('Informe o número de parcelas.')
  const valores = splitParcelas(total, numParcelas)
  const items = (data.items || []).filter((it) => it.product_id && (Number(it.quantity) || 0) > 0)
  if (!items.length) throw new Error('Inclua pelo menos um produto com quantidade.')

  const sale = await pb
    .collection('sales')
    .create(withCompany({ user_id, payment_method: forma, status: 'Aprovado', total }))
    .catch((err) => {
      throw new Error('Falha ao criar a venda: ' + getErrorMessage(err))
    })

  try {
    for (let i = 0; i < numParcelas; i++) {
      const venc = addMonthsClamped(primeiro, i)
      await pb
        .collection('accounts_receivable')
        .create(
          withCompany({
            user_id,
            customer_id: data.customer_id || undefined,
            sale_id: sale.id,
            category_id,
            description:
              'Venda de produto' +
              (numParcelas > 1 ? ' (' + (i + 1) + '/' + numParcelas + ')' : ''),
            amount: valores[i],
            status: 'Pendente',
            competence_date: toDateTime(data.issue_date),
            due_date: toDateTime(venc || primeiro),
          }),
        )
        .catch((err) => {
          throw new Error('Falha ao criar o título a receber: ' + getErrorMessage(err))
        })
    }
    for (const it of items) {
      await pb
        .collection('sale_items')
        .create(
          withCompany({
            user_id,
            sale_id: sale.id,
            product_id: it.product_id,
            description: it.description || 'Produto',
            item_kind: 'produto',
            quantity: Number(it.quantity) || 1,
            unit_price: Number(it.unit_price) || 0,
            total_price: Number(it.total_price) || 0,
          }),
        )
        .catch((err) => {
          throw new Error('Falha ao gravar os itens da venda: ' + getErrorMessage(err))
        })
    }
  } catch (err) {
    await deleteSaleCascade(sale.id).catch(() => undefined)
    throw err
  }
  return sale.id
}

/** Cancelamento de venda de produto: título Recebido ou NFe vinculada bloqueia. */
export async function cancelProductSale(saleId: string): Promise<void> {
  const receivables = await pb.collection('accounts_receivable').getFullList({
    filter: withCompanyFilter(`sale_id = "${saleId}"`),
  })
  if (receivables.some((t) => t.status === 'Recebido')) {
    throw new Error(
      'Esta venda tem recebimento registrado. Estorne o recebimento no Contas a Receber antes de cancelar.',
    )
  }
  for (const t of receivables) {
    const notas = await pb.collection('nfse_notes').getFullList({
      filter: withCompanyFilter(`receivable_id = "${t.id}"`),
    })
    if (notas.some((n) => n.status === 'autorizada' || n.status === 'transmitida')) {
      throw new Error('Esta venda tem NFS-e emitida vinculada. Cancele a nota antes.')
    }
  }
  // Exclui NFe de produto vinculada antes da cascata (nota não é apagada por ela).
  const nfes = await pb.collection('nfe_notes').getFullList({
    filter: withCompanyFilter(`sale_id = "${saleId}"`),
  })
  for (const n of nfes) {
    await pb.collection('nfe_notes').delete(n.id)
  }
  // deleteSaleCascade devolve o orçamento (se houver) a 'aprovado'. A devolução
  // de estoque é feita pelo hook on_sale_item_stock_delete.js (servidor) no
  // delete de cada sale_item de produto.
  const { deleteSaleCascade } = await import('@/services/sales')
  await deleteSaleCascade(saleId)
}

function toDateTime(iso: string): string | undefined {
  const s = (iso || '').trim()
  if (!s) return undefined
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + ' 12:00:00.000Z'
  if (s.indexOf('0001-01-01') === 0) return undefined
  return s
}
