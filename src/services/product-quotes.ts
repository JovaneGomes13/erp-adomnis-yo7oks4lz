import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter, strictCompanyFilter } from '@/lib/company'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import type { QuoteItemInput, QuoteStatus } from '@/services/quotes'

/** Orçamentos de PRODUTO — coleção `quotes` própria (0072), distinta do orçamento de serviços. */
export type ProductQuoteRecord = {
  id: string
  number: number
  status: QuoteStatus
  tipo_venda: string
  customer_id: string
  customer_name: string
  issue_date: string
  valid_until: string
  vendedor: string
  descricao: string
  previsao_entrega: string
  discount: number
  total: number
  total_items: number
  notes: string
  obs_pagamento: string
  obs_nota: string
  converted_sale_id: string
  created: string
  updated: string
}

export interface ProductQuoteInput {
  customer_id: string
  customer_name?: string
  issue_date: string
  valid_until: string
  tipo_venda?: string
  status?: QuoteStatus
  numero?: number
  vendedor?: string
  descricao?: string
  previsao_entrega?: string
  obs_pagamento?: string
  obs_nota?: string
  items: QuoteItemInput[]
}

function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100
}

/** Total líquido de uma lista de itens (desconto por item, R$ ou %). */
export function quoteTotalOf(items: QuoteItemInput[]): {
  bruto: number
  desconto: number
  liquido: number
} {
  let bruto = 0
  let desconto = 0
  for (const it of items || []) {
    const gross = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0)
    const desc =
      it.discount_kind === '%'
        ? (gross * (Number(it.discount) || 0)) / 100
        : Number(it.discount) || 0
    bruto += gross
    desconto += Math.min(desc, gross)
  }
  return {
    bruto: round2(bruto),
    desconto: round2(desconto),
    liquido: round2(bruto - desconto),
  }
}

function toDateTime(iso: string): string | undefined {
  const s = (iso || '').trim()
  if (!s) return undefined
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + ' 12:00:00.000Z'
  if (s.indexOf('0001-01-01') === 0) return undefined
  return s
}

function normalize(r: any): ProductQuoteRecord {
  return {
    id: r.id,
    number: Number(r.number) || 0,
    status: (r.status || 'aberto') as QuoteStatus,
    tipo_venda: r.tipo_venda || 'orcamento',
    customer_id: r.customer_id || '',
    customer_name: r.expand?.customer_id?.name || r.customer_name || '',
    issue_date: r.issue_date || '',
    valid_until: r.valid_until || '',
    vendedor: r.vendedor || '',
    descricao: r.descricao || '',
    previsao_entrega: r.previsao_entrega || '',
    discount: Number(r.discount) || 0,
    total: Number(r.total) || 0,
    total_items: Number(r.total_items) || 0,
    notes: r.notes || '',
    obs_pagamento: r.obs_pagamento || '',
    obs_nota: r.obs_nota || '',
    converted_sale_id: r.converted_sale_id || '',
    created: r.created || '',
    updated: r.updated || '',
  }
}

export async function getProductQuotes(filterExtra = ''): Promise<ProductQuoteRecord[]> {
  // module='produto': a coleção `quotes` é compartilhada com os orçamentos de
  // SERVIÇO — sem este filtro o orçamento de serviço aparece na lista de
  // produtos (e vice-versa).
  const filter = [strictCompanyFilter("module = 'produto'"), filterExtra]
    .filter(Boolean)
    .join(' && ')
  const res = await pb.collection('quotes').getFullList({
    filter: filter || undefined,
    sort: '-created',
    expand: 'customer_id',
  })
  const items = Array.isArray(res) ? res : ((res as any)?.items ?? [])
  return (items as any[]).map(normalize)
}

export async function getQuoteItemsOf(quoteId: string): Promise<QuoteItemInput[]> {
  const res = await pb.collection('quote_items').getFullList({
    filter: withCompanyFilter(`quote_id = "${quoteId}"`),
    sort: 'created',
  })
  const list = Array.isArray(res) ? res : ((res as any)?.items ?? [])
  return (list as any[]).map((r: any) => ({
    product_id: String(r.product_id || ''),
    description: String(r.description || ''),
    quantity: Number(r.quantity) || 0,
    unit_price: Number(r.unit_price) || 0,
    discount: Number(r.discount) || 0,
    discount_kind: (String(r.discount_kind || 'R$') === '%' ? '%' : 'R$') as 'R$' | '%',
    total_price: Number(r.total_price) || 0,
  }))
}

/**
 * Cria ou atualiza o orçamento + regrava os itens (idempotente por orçamento).
 * O `numero` enviado pelo formulário é gravado direto (editável, modelo Conta
 * Azul); quando vazio, o hook on_quote_create_number.js atribui o sequencial
 * por company. total/total_items/discount são recalculados no cliente.
 */
export async function saveProductQuote(
  input: ProductQuoteInput,
  quoteId?: string,
): Promise<string> {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  if (!input.customer_id) throw new Error('Escolha o cliente do orçamento.')
  if (!(input.items || []).length) throw new Error('Inclua pelo menos um item no orçamento.')

  const t = quoteTotalOf(input.items)
  // user_id vai EXPLÍCITO no payload: em quotes/quote_items é relation required
  // e o frontend não pode depender só do hook de servidor para preenchê-lo
  // (mesmo padrão do fluxo de orçamento de SERVIÇO em quotes.ts). Sem isso o
  // create falha com 400 genérico "Failed to create record." quando o hook de
  // owner não está implantado no backend publicado.
  const header: Record<string, unknown> = withCompany({
    user_id,
    // Discriminador do módulo: orçamentos de PRODUTO (coleção compartilhada
    // com os de serviço — sem isso o número e a listagem se misturam).
    module: 'produto',
    customer_id: input.customer_id || undefined,
    customer_name: input.customer_name || undefined,
    issue_date: toDateTime(input.issue_date),
    valid_until: toDateTime(input.valid_until),
    tipo_venda: input.tipo_venda === 'venda_avulsa' ? 'venda_avulsa' : 'orcamento',
    status: input.status || 'aberto',
    vendedor: input.vendedor || '',
    descricao: input.descricao || '',
    previsao_entrega: toDateTime(input.previsao_entrega),
    notes: input.obs_nota || '',
    obs_pagamento: input.obs_pagamento || '',
    obs_nota: input.obs_nota || '',
    total: t.liquido,
    total_items: t.bruto,
    discount: t.desconto,
    converted_sale_id: null,
  })
  if (input.numero && input.numero > 0) header.number = input.numero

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
    const oldList = Array.isArray(old) ? old : ((old as any)?.items ?? [])
    for (const it of oldList as any[]) await pb.collection('quote_items').delete(it.id)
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
    const gross = round2(quantity * unit_price)
    const desc = it.discount_kind === '%' ? round2((gross * discount) / 100) : round2(discount)
    await pb
      .collection('quote_items')
      .create(
        withCompany({
          // Mesmo raciocínio do header: user_id é required na coleção.
          user_id,
          quote_id: id,
          product_id: it.product_id || undefined,
          description: it.description || 'Produto',
          quantity,
          unit_price,
          discount,
          discount_kind: it.discount_kind === '%' ? '%' : 'R$',
          total_price: round2(gross - Math.min(desc, gross)),
        }),
      )
      .catch((err) => {
        // Erro com contexto: o usuário vê QUAL item falhou e o motivo real
        // (detalhe de campo do PocketBase), não mais um 400 sem pista.
        throw new Error(
          'Falha ao gravar o item "' +
            (it.description || 'Produto') +
            '" do orçamento: ' +
            getErrorMessage(err),
        )
      })
  }
  return id as string
}

export async function updateProductQuoteStatus(id: string, status: QuoteStatus): Promise<void> {
  await pb
    .collection('quotes')
    .update(id, { status })
    .catch((err) => {
      throw new Error('Falha ao atualizar a situação do orçamento: ' + getErrorMessage(err))
    })
}

/** Duplica o orçamento sem número (hook atribui o próximo) e sem venda gerada. */
export async function cloneProductQuote(q: ProductQuoteRecord): Promise<string> {
  const items = await getQuoteItemsOf(q.id)
  return saveProductQuote(
    {
      customer_id: q.customer_id,
      customer_name: q.customer_name,
      issue_date: new Date().toISOString().slice(0, 10),
      valid_until: q.valid_until,
      tipo_venda: q.tipo_venda,
      status: 'aberto',
      vendedor: q.vendedor,
      descricao: q.descricao,
      previsao_entrega: q.previsao_entrega,
      obs_pagamento: q.obs_pagamento,
      obs_nota: q.obs_nota,
      items,
    },
    undefined,
  )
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
