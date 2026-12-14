import pb from '@/lib/pocketbase/client'
import { withCompany } from '@/lib/company'
import { getQuoteItems, type QuoteRecord } from '@/services/quotes'
import { todayISO } from '@/lib/format'

/**
 * Conversão de orçamento aprovado em venda de serviço.
 *
 * IMPACTO (regra permanente do usuário): replica EXATAMENTE o caminho da
 * criação manual de venda de serviço (NovaVendaServicoModal.handleSubmit):
 *   1) sales.create (numeração automática do hook on_sale_create_number);
 *   2) sale_items com item_kind='servico' (nunca baixa estoque);
 *   3) UM título em accounts_receivable com status 'Recebido', receipt_date
 *      e recebimento na data da conversão (à vista) — o hook
 *      on_title_settlement cria a bank_transaction e eleva o saldo da conta
 *      bancária; aqui NUNCA se mexe em saldo diretamente.
 * Nenhum caminho paralelo é aberto.
 *
 * Campos gravados em sales são EXATAMENTE os que a coleção tem (schema.json):
 * user_id, total, payment_method, status, seller_id, natureza_operacao,
 * observacoes_fiscais, company. sales NÃO tem customer_id/obs/quote_id —
 * o vínculo com o cliente e a origem do orçamento ficam no título
 * (accounts_receivable.customer_id + description).
 */
export async function createQuoteSale(quote: QuoteRecord): Promise<string> {
  const items = await getQuoteItems(quote.id)
  const userId = pb.authStore.record?.id

  const sale = await pb.collection('sales').create(
    withCompany({
      total: Number(quote.total) || 0,
      payment_method: 'Dinheiro',
      status: 'Finalizado',
      user_id: userId,
      observacoes_fiscais: quote.notes || undefined,
    }),
  )

  for (const it of items) {
    await pb.collection('sale_items').create(
      withCompany({
        sale_id: sale.id,
        user_id: userId,
        item_kind: 'servico',
        product_id: it.product_id || undefined,
        quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_price) || 0,
        total_price: Number(it.total_price) || 0,
      }),
    )
  }

  // Título a receber à vista, nascendo "Recebido" na data da conversão —
  // mesmo comportamento de uma venda manual à vista em dinheiro.
  const hoje = todayISO()
  await pb.collection('accounts_receivable').create(
    withCompany({
      user_id: userId,
      sale_id: sale.id,
      customer_id: quote.customer_id || undefined,
      description: `Venda de orçamento nº ${quote.number}`,
      amount: Number(quote.total) || 0,
      due_date: hoje,
      competence_date: hoje,
      status: 'Recebido',
      receipt_date: hoje,
    }),
  )

  return sale.id
}
