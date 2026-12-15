import pb from '@/lib/pocketbase/client'
import { withCompany, withCompanyFilter, strictCompanyFilter } from '@/lib/company'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { deleteSaleCascade } from '@/services/sales'

/**
 * Conversão de orçamento em venda de serviço — espelha o caminho da venda
 * manual PARCELADA (NovaVendaServicoModal), mas com as escolhas do usuário
 * feitas no modal ConversaoVendaModal ANTES de criar qualquer registro:
 *   1. sales (status 'Aprovado', payment_method = forma de recebimento escolhida)
 *   2. accounts_receivable — À vista: 1 título EM ABERTO; A prazo: 1 título por
 *      parcela (valores rateados, última absorve o centavdo; vencimentos
 *      mensais sequenciais a partir do 1º vencimento). Todo título nasce
 *      'Pendente', SEM bank_account_id e SEM receipt_date: o recebimento é um
 *      passo EXPLÍCITO do usuário no Contas a Receber (escolha da conta +
 *      data) → hook on_receivable_update cria a movimentação bancária de
 *      Entrada e on_bank_transaction_balance sobe o saldo. A DRE soma o título
 *      pelo regime de competência (competence_date/due_date), então continua
 *      refletindo a receita.
 *   3. sale_items (item_kind='servico', product_id + description + valores)
 *
 * Histórico: numa rodada anterior o título ia pré-recebido ('Recebido' +
 * bank_account_id na 1ª conta) para disparar o settlement de uma vez — o
 * usuário reportou que isso pulava o fluxo de recebimento e o caixa nunca se
 * movia. Depois passou a nascer em aberto, mas com categoria e vencimento
 * escolhidos automaticamente (silencioso). Agora o modal pergunta forma de
 * recebimento, condição (à vista/a prazo), categoria e parcelas.
 */
export type QuoteSalePayment = {
  /** Forma de recebimento gravada em sales.payment_method (Dinheiro, PIX, Débito, Crédito…). */
  forma: string
  /** false = À vista (1 título); true = A prazo (N títulos). */
  parcelado: boolean
  /** Número de parcelas quando parcelado (ignorado quando à vista). */
  parcelas: number
  /** 1º vencimento 'YYYY-MM-DD' (à vista: o vencimento do título único). */
  primeiroVencimento: string
  /** Categoria de Receita ESCOLHIDA pelo usuário no modal (obrigatória). */
  categoryId: string
}

/** Divide o total em N parcelas em centavos; a última absorve o arredondamento. */
export function splitParcelas(total: number, parcelas: number): number[] {
  const totalCents = Math.round((Number(total) || 0) * 100)
  const count = Math.max(1, Math.floor(Number(parcelas) || 1))
  const base = Math.floor(totalCents / count)
  const last = totalCents - base * (count - 1)
  const out: number[] = []
  for (let i = 0; i < count; i++) out.push((i === count - 1 ? last : base) / 100)
  return out
}

/** Soma N meses ao 'YYYY-MM-DD' clampando o dia (31/jan + 1 mês → 28/fev). */
export function addMonthsClamped(iso: string, months: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  if (!m) return ''
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const anchor = new Date(Date.UTC(y, mo - 1 + months, 1))
  const lastDay = new Date(
    Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0),
  ).getUTCDate()
  const day = Math.min(d, lastDay)
  return (
    String(anchor.getUTCFullYear()) +
    '-' +
    String(anchor.getUTCMonth() + 1).padStart(2, '0') +
    '-' +
    String(day).padStart(2, '0')
  )
}

export async function createQuoteSale(
  quote: {
    id: string
    number?: number
    customer_id: string
    total: number
    issue_date: string
    notes?: string
  },
  pay: QuoteSalePayment,
): Promise<string> {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')

  const total = Math.round((Number(quote.total) || 0) * 100) / 100
  const forma = (pay.forma || '').trim()
  if (!forma) throw new Error('Escolha a forma de recebimento da venda.')

  // Categoria ESCOLHIDA no modal — obrigatória (o dropdown do modal já pré-
  // preenche com a primeira de Receita; aqui só garantimos que veio algo).
  const category_id = (pay.categoryId || '').trim()
  if (!category_id) {
    throw new Error('Cadastre uma categoria de receita antes de converter o orçamento.')
  }

  // Parcelas: à vista = 1 título; a prazo = N títulos com o 1º vencimento e os
  // seguintes somando 1 mês (dia clampado). Primeiro vencimento obrigatório.
  const primeiro = (pay.primeiroVencimento || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(primeiro)) {
    throw new Error('Informe a data do primeiro vencimento.')
  }
  const numParcelas = pay.parcelado ? Math.floor(Number(pay.parcelas) || 1) : 1
  if (numParcelas < 1) throw new Error('Informe o número de parcelas.')
  const valores = splitParcelas(total, numParcelas)

  // 1) Venda de serviço — status 'Aprovado' (SITUACOES do módulo). payment_method
  // = forma de recebimento escolhida no modal (antes era 'Dinheiro' fixo).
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

  // Se qualquer passo abaixo falhar, a venda já criada é desfeita (sem venda
  // órfã em Vendas de Serviços para um orçamento que não foi convertido).
  try {
    // 2) Título(s) a receber EM ABERTO (status 'Pendente', SEM bank_account_id e
    // SEM receipt_date) — o recebimento é um passo explícito do usuário no
    // Contas a Receber: lá ele escolhe a conta bancária/caixa e a data, e o hook
    // on_receivable_update cria a movimentação bancária de Entrada (o caixa/
    // banco se move só nesse momento). Nenhum bank_transaction nasce aqui —
    // conciliação e saldos ficam limpos.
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
              'Venda de serviço (orçamento nº ' +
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
  } catch (err) {
    await deleteSaleCascade(sale.id).catch(() => undefined)
    throw err
  }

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
