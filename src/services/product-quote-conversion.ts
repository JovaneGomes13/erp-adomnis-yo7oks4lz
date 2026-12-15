import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter } from '@/lib/company'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { deleteSaleCascade } from '@/services/sales'
import { splitParcelas, addMonthsClamped, type QuoteSalePayment } from '@/services/quote-conversion'

/**
 * Conversão de ORÇAMENTO DE PRODUTO em venda de produto — espelha o fluxo do
 * orçamento de serviço (createQuoteSale), com duas diferenças:
 *   - sale_items nasce com item_kind='produto': o hook on_sale_item_stock.js
 *     valida e DESCONTA o estoque no servidor (o frontend nunca mexe no
 *     estoque, padrão do projeto). Estoque insuficiente derruba a conversão.
 *   - descrição dos títulos: 'Venda de produto (orçamento nº X)'.
 * Títulos: 'Pendente', SEM bank_account_id/receipt_date — recebimento é passo
 * explícito no Contas a Receber (hook on_receivable_update cria a Entrada).
 */
function toDateTime(iso: string): string | undefined {
  const s = (iso || '').trim()
  if (!s) return undefined
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + ' 12:00:00.000Z'
  if (s.indexOf('0001-01-01') === 0) return undefined
  return s
}

export async function createProductQuoteSale(
  quote: {
    id: string
    number?: number
    customer_id: string
    customer_name?: string
    total: number
    issue_date: string
  },
  pay: QuoteSalePayment,
): Promise<string> {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')

  const total = Math.round((Number(quote.total) || 0) * 100) / 100
  const forma = (pay.forma || '').trim()
  if (!forma) throw new Error('Escolha a forma de recebimento da venda.')

  const category_id = (pay.categoryId || '').trim()
  if (!category_id) {
    throw new Error('Cadastre uma categoria de receita antes de converter o orçamento.')
  }

  const primeiro = (pay.primeiroVencimento || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(primeiro)) {
    throw new Error('Informe a data do primeiro vencimento.')
  }
  const numParcelas = pay.parcelado ? Math.floor(Number(pay.parcelas) || 1) : 1
  if (numParcelas < 1) throw new Error('Informe o número de parcelas.')
  const valores = splitParcelas(total, numParcelas)

  // 1) Venda de produto — status 'Aprovado'; o número vem do hook on_sale_create_number.js.
  const sale = await pb
    .collection('sales')
    .create(
      withCompany({
        user_id,
        payment_method: forma,
        status: 'Aprovado',
        total,
      }),
    )
    .catch((err) => {
      throw new Error('Falha ao criar a venda: ' + getErrorMessage(err))
    })

  try {
    // 2) Título(s) a receber 'Pendente', sem conta/data de recebimento.
    for (let i = 0; i < numParcelas; i++) {
      const venc = addMonthsClamped(primeiro, i)
      await pb
        .collection('accounts_receivable')
        .create(
          withCompany({
            user_id,
            customer_id: quote.customer_id || undefined,
            sale_id: sale.id,
            category_id,
            description:
              'Venda de produto (orçamento nº ' +
              (Number(quote.number) || 0) +
              ')' +
              (numParcelas > 1 ? ' (' + (i + 1) + '/' + numParcelas + ')' : ''),
            amount: valores[i],
            status: 'Pendente',
            competence_date: toDateTime(quote.issue_date),
            due_date: toDateTime(venc || primeiro),
          }),
        )
        .catch((err) => {
          throw new Error('Falha ao criar o título a receber: ' + getErrorMessage(err))
        })
    }

    // 3) Itens da venda — item_kind='produto': o hook do servidor valida e
    //    baixa o estoque de cada produto (erro de estoque aborta tudo abaixo).
    const list = await pb.collection('quote_items').getFullList({
      filter: withCompanyFilter(`quote_id="${quote.id}"`),
      sort: 'created',
    })
    const itens = (list.items || []).map((r: any) => ({
      product_id: String(r.product_id || ''),
      description: String(r.description || ''),
      quantity: Number(r.quantity) || 1,
      unit_price: Number(r.unit_price) || 0,
      discount: Number(r.discount) || 0,
      total_price: Number(r.total_price) || 0,
    }))
    if (!itens.length) throw new Error('O orçamento não tem itens de produto.')
    for (const it of itens) {
      await pb
        .collection('sale_items')
        .create(
          withCompany({
            user_id,
            sale_id: sale.id,
            product_id: it.product_id || undefined,
            description: it.description || 'Produto',
            item_kind: 'produto',
            quantity: it.quantity,
            unit_price: it.unit_price,
            total_price: it.total_price,
          }),
        )
        .catch((err) => {
          throw new Error('Falha ao gravar os itens da venda: ' + getErrorMessage(err))
        })
    }

    // 4) Orçamento vira 'convertido' e guarda a venda gerada (Dashboard não
    //    conta duplicado — mesma marca do fluxo de serviços).
    await pb
      .collection('quotes')
      .update(quote.id, {
        status: 'convertido',
        converted_sale_id: sale.id,
      })
      .catch((err) => {
        throw new Error('Falha ao atualizar o orçamento: ' + getErrorMessage(err))
      })
  } catch (err) {
    // Desfaz venda + títulos + itens (o link do orçamento volta a 'aprovado'
    // dentro do deleteSaleCascade).
    await deleteSaleCascade(sale.id).catch(() => undefined)
    throw err
  }

  return sale.id
}
