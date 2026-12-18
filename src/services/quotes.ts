import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, strictCompanyFilter, withCompany } from '@/lib/company'
import { deleteSaleCascade } from '@/services/sales'

/**
 * ORÇAMENTOS DE PRODUTOS (estilo Conta Azul) — serviço de leitura/escrita.
 * Coleções: quotes + quote_items (migration 0072).
 * Reusa os helpers de escopo por empresa de lib/company (mesmo padrão de
 * suppliers.ts/customers.ts) — nada de lógica de company duplicada aqui.
 */

export type QuoteStatus = 'aberto' | 'aprovado' | 'rejeitado' | 'convertido'

export interface QuoteItemRecord {
  id: string
  product_id: string
  description: string
  quantity: number
  unit_price: number
  discount: number
  total_price: number
  expand?: { product_id?: any }
}

export interface QuoteRecord {
  id: string
  number: number
  status: QuoteStatus
  customer_id: string
  customer_name: string
  issue_date: string
  valid_until: string
  discount: number
  total: number
  notes: string
  converted_sale_id: string
  created: string
  updated: string
  expand?: { customer_id?: any; converted_sale_id?: any }
}

export interface QuoteItemInput {
  product_id: string
  description: string
  quantity: number
  unit_price: number
  discount: number
  /** Tipo do desconto: R$ (valor) ou % — coluna discount_kind (migration 0081). */
  discount_kind?: 'R$' | '%'
  total_price: number
}

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  aberto: 'Aberto',
  aprovado: 'Aprovado',
  rejeitado: 'Rejeitado',
  convertido: 'Convertido',
}

function normalizeQuote(r: any): QuoteRecord {
  return {
    id: r.id,
    number: Number(r.number) || 0,
    status: (r.status || 'aberto') as QuoteStatus,
    customer_id: r.customer_id || '',
    customer_name: r.expand?.customer_id?.name || r.customer_name || '',
    issue_date: r.issue_date || '',
    valid_until: r.valid_until || '',
    discount: Number(r.discount) || 0,
    total: Number(r.total) || 0,
    notes: r.notes || '',
    converted_sale_id: r.converted_sale_id || '',
    created: r.created || '',
    updated: r.updated || '',
    expand: r.expand,
  }
}

function normalizeItem(r: any): QuoteItemRecord {
  return {
    id: r.id,
    product_id: r.product_id || '',
    description: r.description || '',
    quantity: Number(r.quantity) || 0,
    unit_price: Number(r.unit_price) || 0,
    discount: Number(r.discount) || 0,
    total_price: Number(r.total_price) || 0,
    expand: r.expand,
  }
}

export async function getQuotes(): Promise<QuoteRecord[]> {
  const list = await pb.collection('quotes').getList(1, 300, {
    filter: withCompanyFilter(),
    sort: '-created',
    expand: 'customer_id,converted_sale_id',
  })
  return (list.items || []).map(normalizeQuote)
}

export async function getQuoteItems(quoteId: string): Promise<QuoteItemRecord[]> {
  const list = await pb.collection('quote_items').getList(1, 300, {
    filter: strictCompanyFilter(`quote_id="${quoteId}"`),
    sort: 'created',
    expand: 'product_id',
  })
  return (list.items || []).map(normalizeItem)
}

export interface QuoteHeaderInput {
  customer_id: string
  customer_name: string
  issue_date: string
  valid_until: string
  discount: number
  total: number
  notes: string
  status: QuoteStatus
}

function requireUserId(): string {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  return user_id
}

/** Cria o orçamento + itens. Retorna o orçamento criado (normalizado). */
export async function createQuote(
  header: QuoteHeaderInput,
  items: QuoteItemInput[],
): Promise<QuoteRecord> {
  const user_id = requireUserId()
  const record = await pb.collection('quotes').create({
    ...withCompany({ ...header, user_id }),
  })
  for (const it of items) {
    await pb.collection('quote_items').create(withCompany({ ...it, quote_id: record.id, user_id }))
  }
  return normalizeQuote(record)
}

export async function updateQuoteStatus(
  id: string,
  status: QuoteStatus,
  extra?: Record<string, any>,
): Promise<QuoteRecord> {
  const record = await pb.collection('quotes').update(id, { status, ...extra })
  return normalizeQuote(record)
}

/** Reescreve os itens do orçamento e atualiza o cabeçalho. */
export async function updateQuote(
  id: string,
  header: Partial<QuoteHeaderInput>,
  items: QuoteItemInput[],
): Promise<QuoteRecord> {
  const user_id = requireUserId()
  const existing = await pb.collection('quote_items').getFullList({
    filter: strictCompanyFilter(`quote_id="${id}"`),
  })
  for (const old of existing) {
    await pb.collection('quote_items').delete(old.id)
  }
  for (const it of items) {
    await pb.collection('quote_items').create(withCompany({ ...it, quote_id: id, user_id }))
  }
  const record = await pb.collection('quotes').update(id, header)
  return normalizeQuote(record)
}

/**
 * Exclusão de orçamento. Se já virou venda, a venda sai junto (título a receber,
 * itens) para não sobrar venda órfã em Vendas de Serviços. Bloqueia, sem apagar
 * nada, se o título já foi RECEBIDO ou se a NFS-e vinculada está emitida: aí o
 * dinheiro/fiscal já se moveu e precisa ser estornado antes.
 */
export async function deleteQuote(id: string): Promise<void> {
  const quote = await pb.collection('quotes').getOne(id)
  const saleId = String(quote.converted_sale_id || '')
  if (saleId) {
    const saleExiste = await pb
      .collection('sales')
      .getOne(saleId)
      .then(
        () => true,
        () => false,
      )
    if (saleExiste) {
      const titulos = await pb.collection('accounts_receivable').getFullList({
        filter: withCompanyFilter(`sale_id = "${saleId}"`),
      })
      if (titulos.some((t) => t.status === 'Recebido')) {
        throw new Error(
          'Este orçamento já tem recebimento registrado. Estorne o recebimento no Contas a Receber antes de excluir.',
        )
      }
      for (const t of titulos) {
        const notas = await pb.collection('nfse_notes').getFullList({
          filter: withCompanyFilter(`receivable_id = "${t.id}"`),
        })
        if (notas.some((n) => n.status === 'autorizada' || n.status === 'transmitida')) {
          throw new Error(
            'Este orçamento tem NFS-e emitida vinculada. Cancele a nota antes de excluir o orçamento.',
          )
        }
      }
      await deleteSaleCascade(saleId)
    }
  }
  const existing = await pb.collection('quote_items').getFullList({
    filter: strictCompanyFilter(`quote_id="${id}"`),
  })
  for (const old of existing) {
    await pb.collection('quote_items').delete(old.id)
  }
  await pb.collection('quotes').delete(id)
}
