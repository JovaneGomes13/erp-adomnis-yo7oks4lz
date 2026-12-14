import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter, strictCompanyFilter } from '@/lib/company'
import { getErrorMessage } from '@/lib/pocketbase/errors'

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

  // Mesma escolha de conta da venda manual: primeira conta da empresa (a
  // coleção bank_accounts não tem campo active/is_active no schema — a venda
  // manual usa a primeira da lista). O hook on_receivable_update rejeita título
  // 'Recebido' sem bank_account_id.
  let bank_account_id = ''
  try {
    const contas = await pb.collection('bank_accounts').getFullList({
      filter: withCompanyFilter(),
      sort: 'created',
      fields: 'id',
    })
    bank_account_id = contas[0]?.id || ''
  } catch (err) {
    console.error('quote-conversion: falha ao buscar contas financeiras', err)
    throw new Error(
      'Não foi possível carregar suas contas financeiras. Verifique a conexão e tente novamente.',
    )
  }
  if (!bank_account_id) {
    throw new Error('Cadastre uma conta financeira/bancária antes de converter o orçamento.')
  }

  // Mesma escolha de categoria da venda manual: primeira categoria de Receita
  // (campo type, select Receita|Despesa — não existe "group"/"code" no schema).
  // strictCompanyFilter: árvores de seed órfãs nunca viram categoria padrão.
  let category_id = ''
  try {
    const cats = await pb.collection('financial_categories').getFullList({
      filter: strictCompanyFilter("type='Receita'"),
      sort: 'name',
      fields: 'id',
    })
    category_id = cats[0]?.id || ''
  } catch (err) {
    console.error('quote-conversion: falha ao buscar categorias de receita', err)
    throw new Error(
      'Não foi possível carregar suas categorias financeiras. Verifique a conexão e tente novamente.',
    )
  }
  if (!category_id) {
    throw new Error('Cadastre uma categoria de receita antes de converter o orçamento.')
  }

  // 1) Venda de serviço — status 'Aprovado' (SITUACOES do módulo). Mesmo
  // payload do caminho manual: total/payment_method/status (status é text
  // livre; não há customer_id/category_id/due_date em sales).
  const sale = await pb
    .collection('sales')
    .create(
      withCompany({
        user_id,
        payment_method: 'Dinheiro',
        status: 'Aprovado',
        total,
      }),
    )
    .catch((err) => {
      throw new Error('Falha ao criar a venda: ' + getErrorMessage(err))
    })

  // 2) Título a receber — mesmo payload da venda manual (Recebido + conta +
  // categoria). hook on_title_settlement / on_receivable_update criam a
  // movimentação bancária de Entrada na data do recebimento.
  await pb
    .collection('accounts_receivable')
    .create(
      withCompany({
        user_id,
        customer_id: quote.customer_id || undefined,
        sale_id: sale.id,
        category_id,
        bank_account_id,
        description: 'Venda de serviço (orçamento nº ' + (Number(quote.number) || 0) + ')',
        amount: total,
        status: 'Recebido',
        competence_date: toDateTime(quote.issue_date),
        due_date: toDateTime(datePlus30(quote.issue_date) || quote.issue_date),
        receipt_date: toDateTime(quote.issue_date),
      }),
    )
    .catch((err) => {
      throw new Error('Falha ao criar o título a receber: ' + getErrorMessage(err))
    })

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
    if (!it.product_id && !(it.description || '').trim()) continue
    await pb
      .collection('sale_items')
      .create(
        withCompany({
          user_id,
          sale_id: sale.id,
          product_id: it.product_id || undefined,
          description: it.description || 'Serviço',
          item_kind: 'servico',
          quantity: Number(it.quantity) || 1,
          unit_price: Number(it.unit_price) || 0,
          total_price: Number(it.total_price) || 0,
        }),
      )
      .catch((err) => {
        throw new Error('Falha ao gravar os itens da venda: ' + getErrorMessage(err))
      })
  }

  // 4) Orçamento vira 'convertido' e guarda a venda gerada.
  await pb
    .collection('quotes')
    .update(quote.id, { status: 'convertido', converted_sale_id: sale.id })
    .catch((err) => {
      throw new Error('Falha ao atualizar o orçamento: ' + getErrorMessage(err))
    })

  return sale.id
}

/** DateField: envia "YYYY-MM-DD HH:mm:ss.SSSZ"; vazio/inválido vira undefined. */
function toDateTime(iso: string): string | undefined {
  const s = (iso || '').trim()
  if (!s) return undefined
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + ' 12:00:00.000Z'
  if (s.indexOf('0001-01-01') === 0) return undefined
  return s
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
