import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter, strictCompanyFilter } from '@/lib/company'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import type { QuoteItemInput, QuoteRecord, QuoteStatus } from '@/services/quotes'

/** Orçamentos de PRODUTO — coleção `quotes` própria (0072), distinta do orçamento de serviços. */
export type ProductQuoteRecord = QuoteRecord

export interface ProductQuoteInput {
  customer_id: string
  customer_name?: string
  issue_date: string
  valid_until: string
  notes?: string
  items: QuoteItemInput[]
}

function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100
}

export function quoteTotalOf(items: QuoteItemInput[], discount = 0): number {
  const soma = (items || []).reduce(
    (acc, it) =>
      acc + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0) - (Number(it.discount) || 0),
    0,
  )
  return round2(soma - (Number(discount) || 0))
}

function toDateTime(iso: string): string | undefined {
  const s = (iso || '').trim()
  if (!s) return undefined
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + ' 12:00:00.000Z'
  if (s.indexOf('0001-01-01') === 0) return undefined
  return s
}

export async function getProductQuotes(filterExtra = ''): Promise<ProductQuoteRecord[]> {
  const filter = [strictCompanyFilter(), filterExtra].filter(Boolean).join(' && ')
  const res = await pb.collection('quotes').getFullList({
    filter: filter || undefined,
    sort: '-created',
  })
  return res as unknown as ProductQuoteRecord[]
}

export async function getQuoteItemsOf(quoteId: string): Promise<QuoteItemInput[]> {
  const res = await pb.collection('quote_items').getFullList({
    filter: withCompanyFilter(`quote_id = "${quoteId}"`),
    sort: 'created',
  })
  return (res.items || []).map((r: any) => ({
    product_id: String(r.product_id || ''),
    description: String(r.description || ''),
    quantity: Number(r.quantity) || 0,
    unit_price: Number(r.unit_price) || 0,
    discount: Number(r.discount) || 0,
    total_price: Number(r.total_price) || 0,
  }))
}

/** Cria ou atualiza o orçamento + regrava os itens (idempotente por orçamento). */
export async function saveProductQuote(
  input: ProductQuoteInput,
  quoteId?: string,
): Promise<string> {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  const total = quoteTotalOf(input.items)
  if (!input.customer_id) throw new Error('Escolha o cliente do orçamento.')
  if (!(input.items || []).length) throw new Error('Inclua pelo menos um produto no orçamento.')

  const header: Record<string, unknown> = withCompany({
    customer_id: input.customer_id || undefined,
    customer_name: input.customer_name || undefined,
    issue_date: toDateTime(input.issue_date),
    valid_until: toDateTime(input.valid_until),
    notes: input.notes || '',
    total,
    discount: 0,
  })

  let id = quoteId
  if (id) {
    await pb
      .collection('quotes')
      .update(id, header)
      .catch((err) => {
        throw new Error('Falha ao salvar o orçamento: ' + getErrorMessage(err))
      })
    // Regrava os itens: simples e idempotente (o orçamento não convertido
    // não tem efeito colateral em estoque/financeiro).
    const old = await pb.collection('quote_items').getFullList({
      filter: withCompanyFilter(`quote_id = "${id}"`),
    })
    for (const it of old.items) await pb.collection('quote_items').delete(it.id)
  } else {
    const created = await pb
      .collection('quotes')
      .create(header)
      .catch((err) => {
        throw new Error('Falha ao criar o orçamento: ' + getErrorMessage(err))
      })
    id = created.id
  }

  for (const it of input.items) {
    const quantity = Number(it.quantity) || 0
    const unit_price = Number(it.unit_price) || 0
    const discount = Number(it.discount) || 0
    await pb
      .collection('quote_items')
      .create(
        withCompany({
          quote_id: id,
          product_id: it.product_id || undefined,
          description: it.description || 'Produto',
          quantity,
          unit_price,
          discount,
          total_price: round2(quantity * unit_price - discount),
        }),
      )
      .catch((err) => {
        throw new Error('Falha ao gravar o item do orçamento: ' + getErrorMessage(err))
      })
  }
  return id
}

export async function updateProductQuoteStatus(id: string, status: QuoteStatus): Promise<void> {
  await pb
    .collection('quotes')
    .update(id, { status })
    .catch((err) => {
      throw new Error('Falha ao atualizar o status do orçamento: ' + getErrorMessage(err))
    })
}

/**
 * Exclusão de orçamento de produto: se foi convertido, apaga a venda em
 * cascata (venda + itens + títulos não recebidos; a devolução de estoque é
 * feita pelo hook on_sale_item_stock_delete.js). Bloqueia se título Recebido
 * ou NFS-e autorizada (mesmas regras do cancelamento de venda).
 */
export async function deleteProductQuote(quote: ProductQuoteRecord): Promise<void> {
  if (quote.converted_sale_id) {
    const { cancelProductSale } = await import('@/services/product-sales')
    await cancelProductSale(quote.converted_sale_id)
  }
  await pb
    .collection('quotes')
    .delete(quote.id)
    .catch((err) => {
      throw new Error('Falha ao excluir o orçamento: ' + getErrorMessage(err))
    })
}
