import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter } from '@/lib/company'

/**
 * Conversão de orçamento em venda de serviço — reproduz EXATAMENTE o caminho
 * da venda manual (NovaVendaServicoModal):
 *   1. sales (status 'Aprovado', customer_id, category_id, due_date, totals)
 *   2. accounts_receivable (status 'Recebido' + bank_account_id + category_id →
 *      hook on_title_settlement cria a movimentação bancária de Entrada; hook
 *      on_receivable_update EXIGE bank_account_id quando status='Recebido')
 *   3. sale_items (item_kind='servico', product_id + description + valores)
 *
 * Causa do bug "Failed to create record": o título ia com status 'Recebido'
 * SEM bank_account_id e SEM category_id — o hook on_receivable_update
 * rejeitava o create (400 "Failed to create record").
 */
export async function createQuoteSale(quote: {
  id: string
  number?: number
  customer_id: string
  total: number
  issue_date: string
  notes?: string
}): Promise<string> {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')

  const total = Math.round((Number(quote.total) || 0) * 100) / 100

  // Mesma escolha de conta da venda manual: primeira conta ativa da empresa.
  // O hook on_receivable_update rejeita título 'Recebido' sem bank_account_id.
  const contas = await pb.collection('bank_accounts').getFullList({
    filter: withCompanyFilter('active = true'),
    sort: 'created',
    fields: 'id',
  })
  const bank_account_id = contas[0]?.id || ''
  if (!bank_account_id) {
    throw new Error('Cadastre uma conta financeira/bancária ativa antes de converter o orçamento.')
  }

  // Mesma escolha de categoria da venda manual: primeira categoria do grupo
  // Receitas da empresa (a venda manual também grava category_id no título).
  const cats = await pb.collection('financial_categories').getFullList({
    filter: withCompanyFilter("group = 'Receitas'"),
    sort: 'code',
    fields: 'id',
  })
  const category_id = cats[0]?.id || ''
  if (!category_id) {
    throw new Error('Cadastre uma categoria de receita antes de converter o orçamento.')
  }

  // 1) Venda de serviço — status 'Aprovado' (SITUACOES do módulo).
  const sale = await pb.collection('sales').create(
    withCompany({
      user_id,
      customer_id: quote.customer_id,
      category_id,
      status: 'Aprovado',
      issue_date: quote.issue_date,
      due_date: quote.issue_date,
      total,
      discount: 0,
      notes: quote.notes || '',
    }),
  )

  // 2) Título a receber — mesmo payload da venda manual (Recebido + conta).
  await pb.collection('accounts_receivable').create(
    withCompany({
      user_id,
      customer_id: quote.customer_id,
      sale_id: sale.id,
      category_id,
      bank_account_id,
      description: 'Venda de serviço (orçamento nº ' + (Number(quote.number) || 0) + ')',
      amount: total,
      status: 'Recebido',
      competence_date: quote.issue_date,
      due_date: datePlus30(quote.issue_date) || quote.issue_date,
      receipt_date: quote.issue_date,
    }),
  )

  // 3) Itens da venda — item_kind='servico' + product_id (mesmo padrão da
  // venda manual sem "Detalhar itens": sale_items via servicoSelecionadoId).
  const items = await getQuoteItems(quote.id)
  const itensValidos = items.filter(
    (it) => (it.description || '').trim() !== '' || (Number(it.total_price) || 0) > 0,
  )
  // Fallback: orçamento sem itens gravados (não deveria ocorrer — o formulário
  // exige pelo menos um) vira um único item com o total do orçamento.
  if (!itensValidos.length) {
    itensValidos.push({
      product_id: '',
      description: 'Serviço (orçamento nº ' + (Number(quote.number) || 0) + ')',
      quantity: 1,
      unit_price: total,
      discount: 0,
      total_price: total,
    })
  }
  for (const it of itensValidos) {
    await pb.collection('sale_items').create(
      withCompany({
        user_id,
        sale_id: sale.id,
        product_id: it.product_id || '',
        description: it.description || 'Serviço',
        item_kind: 'servico',
        quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_price) || 0,
        total_price: Number(it.total_price) || 0,
      }),
    )
  }

  // 4) Orçamento vira 'convertido' e guarda a venda gerada.
  await pb.collection('quotes').update(quote.id, {
    status: 'convertido',
    converted_sale_id: sale.id,
  })

  return sale.id
}

async function getQuoteItems(quoteId: string): Promise<QuoteItemInput[]> {
  const list = await pb.collection('quote_items').getFullList({
    filter: withCompanyFilter(`quote_id="${quoteId}"`),
    sort: 'created',
  })
  return (list.items || []).map((r: any) => ({
    product_id: String(r.product_id || ''),
    description: String(r.description || ''),
    quantity: Number(r.quantity) || 1,
    unit_price: Number(r.unit_price) || 0,
    discount: Number(r.discount) || 0,
    total_price: Number(r.total_price) || 0,
  }))
}

type QuoteItemInput = {
  product_id: string
  description: string
  quantity: number
  unit_price: number
  discount: number
  total_price: number
}

function datePlus30(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return ''
  d.setDate(d.getDate() + 30)
  return d.toISOString().slice(0, 10)
}
