/**
 * Matching de títulos para a Conciliação Bancária e gravação dos ajustes.
 *
 * REGRA DE PRODUTO: o ajuste NÃO altera o valor do título nem o da
 * bank_transaction — o título é baixado pelo fluxo existente (status Recebido/
 * Pago via atualização direta, mesmo caminho da conciliação exata) e a
 * movimentação mantém o valor do banco. O ajuste fica registrado em
 * conciliation_adjustments para a DRE/relatórios, pela categoria escolhida.
 *
 * Direção do ajuste:
 * - Entrada: título > banco  → desconto concedido (favor_empresa)
 *            banco > título  → acréscimo recebido (favor_cliente)
 * - Saída:   banco > título  → juros/tarifa pagos a mais (favor_empresa)
 *            título > banco  → desconto obtido do fornecedor (favor_cliente)
 */
import pb from '@/lib/pocketbase/client'
import { withCompany } from '@/lib/company'
import { titleDateOf } from '@/services/period-filter'

export interface SuggestionScore {
  title: any
  /** diferença absoluta |título − movimentação| */
  diff: number
  /** exata (diff=0) > nome casado > valor próximo */
  reason: 'exata' | 'nome' | 'valor'
  /** true quando o título foi sugerido principalmente pelo nome */
  nameMatch: boolean
  /**
   * Critério de DATA (aditivo aos de valor/nome):
   * - 'mesma_data' → data do título = data de lançamento da movimentação (sugestão FORTE)
   * - 'proxima'     → mesmo mês ou até 7 dias de diferença (sugestão fraca)
   * - 'nenhuma'     → sem semelhança de data
   */
  dateMatch: 'mesma_data' | 'proxima' | 'nenhuma'
  /** Dias de diferença entre a data do título e a data da movimentação (absoluto) */
  dateDiffDays: number | null
}

const MAX_VALUE_DIFF_RATIO = 0.3 // tolerância: até 30% de diferença
const NAME_MIN_TOKENS = 4 // mínimo de caracteres de um nome para casar

/** Normaliza texto para comparação de nomes (acentos, caixa, pontuação). */
export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Tokens "significativos" do nome (ignora conectores comuns). */
const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'ltda', 'me', 'eireli', 's', 'a'])

function nameTokens(name: string): string[] {
  return normalizeName(name)
    .split(' ')
    .filter((t) => t.length >= 3 && !STOP.has(t))
}

/**
 * Casamento por nome: todos os tokens do nome (ou 2+, quando nome grande)
 * aparecem na descrição da movimentação. Ex.: "Pix recebido Lar de Crianças
 * Sara e Burton Davis" casa com o cliente "Lar de Crianças Sara e Burton Davis".
 */
export function descriptionMatchesName(description: string, name: string): boolean {
  const normDesc = normalizeName(description)
  const tokens = nameTokens(name)
  if (tokens.length === 0) return false
  const required = Math.min(tokens.length, Math.max(2, Math.ceil(tokens.length * 0.6)))
  const found = tokens.filter((t) => normDesc.includes(t)).length
  return found >= required
}

/** Extrai possíveis nomes citados numa descrição bancária (para debug/log). */
export function candidatePersonName(description: string): string {
  const words = normalizeName(description).split(' ').filter(Boolean)
  return words
    .filter((w) => w.length >= NAME_MIN_TOKENS)
    .slice(0, 6)
    .join(' ')
}

/** "2026-10-19 12:00:00.000Z" → "2026-10-19"; nunca lança. */
function dayKey(value: any): string {
  const day = String(value ?? '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''
}

/** Nº de dias entre duas datas "yyyy-MM-dd" (null quando alguma é inválida). */
function daysBetween(a: string, b: string): number | null {
  if (!a || !b) return null
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  const da = new Date(ay, am - 1, ad).getTime()
  const db = new Date(by, bm - 1, bd).getTime()
  return Math.round(Math.abs(da - db) / 86_400_000)
}

/**
 * Critério de DATA: compara a data relevante do título (recebimento/pagamento,
 * com fallback ao vencimento) com a data de lançamento da movimentação.
 * - MESMA data → sugestão FORTE (selo "Mesma data" na UI)
 * - mesmo mês, ou até 7 dias de diferença → sugestão fraca
 */
function classifyDateMatch(titleDate: string, txDate: string) {
  if (!titleDate || !txDate) return { dateMatch: 'nenhuma' as const, dateDiffDays: null }
  const delta = daysBetween(titleDate, txDate)
  if (delta === 0) return { dateMatch: 'mesma_data' as const, dateDiffDays: 0 }
  if (delta !== null && delta <= 7) return { dateMatch: 'proxima' as const, dateDiffDays: delta }
  if (
    delta !== null &&
    titleDate.slice(0, 7) === txDate.slice(0, 7) // mesmo mês (ex.: venceu 30, caiu 5 do mês seguinte)
  )
    return { dateMatch: 'proxima' as const, dateDiffDays: delta }
  return { dateMatch: 'nenhuma' as const, dateDiffDays: delta }
}

/**
 * Sugere títulos (a pagar ou a receber, ambos Pendente) para a movimentação.
 * Critérios ADITIVOS (nenhum remove o outro):
 * 1. valor exato (diferença < 0,005) — comportamento atual preservado;
 * 2. nome do cliente/fornecedor casando com a descrição (qualquer diferença);
 * 3. valor próximo — diferença de até 30% do valor da movimentação;
 * 4. DATA: título com a MESMA data de lançamento da movimentação é sugestão
 *    FORTE (rank 0); data próxima (mesmo mês / até 7 dias) é sinal fraco.
 * Ordena: mesma data > exata > nome > valor; depois menor diferença.
 * A UI chama esta função com a lista já filtrada pelo lado (a pagar/a receber).
 */
export function scoreCandidates(
  titles: any[],
  tx: { amount: number; description: string; date?: string },
): SuggestionScore[] {
  const tolerance = Math.max(Number(tx.amount) * MAX_VALUE_DIFF_RATIO, 1)
  const txDate = dayKey(tx.date)
  const out: SuggestionScore[] = []
  for (const title of titles) {
    if (title.status && title.status !== 'Pendente') continue
    const diff = Math.abs(Number(title.amount) - Number(tx.amount))
    const exact = diff < 0.005
    const partyName = title.expand?.customer_id?.name || title.expand?.supplier_id?.name || ''
    const nameMatch = partyName ? descriptionMatchesName(tx.description, partyName) : false
    if (!exact && !nameMatch && diff > tolerance) continue
    const reason: SuggestionScore['reason'] = exact ? 'exata' : nameMatch ? 'nome' : 'valor'
    const { dateMatch, dateDiffDays } = classifyDateMatch(titleDateOf(title), txDate)
    out.push({ title, diff, reason, nameMatch, dateMatch, dateDiffDays })
  }
  const rank = { exata: 0, nome: 1, valor: 2 } as const
  // mesma_data primeiro; depois reason; depois menor diff de valor
  const dateRank = { mesma_data: 0, proxima: 1, nenhuma: 2 } as const
  return out.sort(
    (a, b) =>
      dateRank[a.dateMatch] - dateRank[b.dateMatch] ||
      rank[a.reason] - rank[b.reason] ||
      a.diff - b.diff,
  )
}

export interface AdjustmentInput {
  bankTransactionId: string
  receivableId?: string | null
  payableId?: string | null
  type: 'desconto' | 'juros' | 'multa' | 'tarifa' | 'outros'
  amount: number
  direction: 'favor_empresa' | 'favor_cliente'
  categoryId: string
  date: string
  notes?: string
}

/** Grava o ajuste da conciliação (conciliation_adjustments). */
export async function createAdjustment(input: AdjustmentInput): Promise<string> {
  const rec = await pb.collection('conciliation_adjustments').create(
    withCompany({
      user_id: pb.authStore.record?.id,
      bank_transaction: input.bankTransactionId,
      receivable_id: input.receivableId || null,
      payable_id: input.payableId || null,
      type: input.type,
      amount: input.amount,
      direction: input.direction,
      category_id: input.categoryId,
      date: input.date,
      notes: input.notes || '',
    }),
  )
  return rec.id
}

/** Ajustes já lançados para uma movimentação (idempotência da UI). */
export async function getAdjustmentForTransaction(bankTransactionId: string): Promise<any | null> {
  try {
    const list = await pb.collection('conciliation_adjustments').getList(1, 1, {
      filter: `bank_transaction = "${bankTransactionId}"`,
    })
    return list.items[0] ?? null
  } catch {
    return null
  }
}
