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

export interface SuggestionScore {
  title: any
  /** diferença absoluta |título − movimentação| */
  diff: number
  /** exata (diff=0) > nome casado > valor próximo */
  reason: 'exata' | 'nome' | 'valor'
  /** true quando o título foi sugerido principalmente pelo nome */
  nameMatch: boolean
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

/**
 * Sugere títulos (a pagar ou a receber, ambos Pendente) para a movimentação:
 * 1. valor exato (diferença < 0,005) — comportamento atual preservado;
 * 2. nome do cliente/fornecedor casando com a descrição (qualquer diferença);
 * 3. valor próximo — diferença de até 30% do valor da movimentação.
 * Ordena: exata > nome > valor; depois menor diferença.
 * A UI chama esta função com a lista já filtrada pelo lado (a pagar/a receber).
 */
export function scoreCandidates(
  titles: any[],
  tx: { amount: number; description: string },
): SuggestionScore[] {
  const tolerance = Math.max(tx.amount * MAX_VALUE_DIFF_RATIO, 1)
  const out: SuggestionScore[] = []
  for (const title of titles) {
    if (title.status && title.status !== 'Pendente') continue
    const diff = Math.abs(Number(title.amount) - Number(tx.amount))
    const exact = diff < 0.005
    const partyName = title.expand?.customer_id?.name || title.expand?.supplier_id?.name || ''
    const nameMatch = partyName ? descriptionMatchesName(tx.description, partyName) : false
    if (!exact && !nameMatch && diff > tolerance) continue
    const reason: SuggestionScore['reason'] = exact ? 'exata' : nameMatch ? 'nome' : 'valor'
    out.push({ title, diff, reason, nameMatch })
  }
  const rank = { exata: 0, nome: 1, valor: 2 } as const
  return out.sort((a, b) => rank[a.reason] - rank[b.reason] || a.diff - b.diff)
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
