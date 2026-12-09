import pb from '@/lib/pocketbase/client'
import { companyFilter, withCompany, withCompanyFilter } from '@/lib/company'
import { getErrorMessage, extractFieldErrors } from '@/lib/pocketbase/errors'

/**
 * Modelo de caixas e sessões do PDV (padrão de varejo).
 * - pdv_caixas: cadastro dos terminais/caixas da loja (CRUD).
 * - pdv_sessions: sessão de caixa (abertura → sangria/suprimento → fechamento).
 * - pdv_session_moves: movimentos de sangria/suprimento da sessão.
 * Coleções novas apenas — nada de Financeiro/Bancos/saldos/títulos/estoque.
 */

export type PdvCaixa = {
  id: string
  nome: string
  descricao?: string
  ativo: boolean
  company?: string
  created: string
  updated: string
}

export type SessionStatus = 'aberta' | 'fechada'

export type PdvSession = {
  id: string
  caixa: string
  operador?: string
  status: SessionStatus
  fundo_troco: number
  aberto_em?: string
  fechado_em?: string
  valores_contados?: string | Record<string, number> | null
  diferenca?: number
  observacoes?: string
  company?: string
  created: string
  updated: string
  expand?: { caixa?: PdvCaixa; operador?: { name?: string; email?: string } }
}

export type SessionMoveType = 'sangria' | 'suprimento'

export type PdvSessionMove = {
  id: string
  session: string
  tipo: SessionMoveType
  valor: number
  motivo?: string
  created: string
  expand?: { user_id?: { name?: string; email?: string } }
}

export type MethodKey = 'dinheiro' | 'credito' | 'debito' | 'pix' | 'outros'

export const METHOD_KEYS: MethodKey[] = ['dinheiro', 'credito', 'debito', 'pix', 'outros']

export const METHOD_LABELS: Record<MethodKey, string> = {
  dinheiro: 'Dinheiro',
  credito: 'Cartão de crédito',
  debito: 'Cartão de débito',
  pix: 'PIX',
  outros: 'Outros / cartão sem tipo',
}

export type MethodTotals = Record<MethodKey, number>

export function emptyMethodTotals(): MethodTotals {
  return { dinheiro: 0, credito: 0, debito: 0, pix: 0, outros: 0 }
}

export const cent = (n: number) => Math.round(n * 100) / 100

/**
 * Data/hora AGORA no formato completo do PocketBase
 * ("yyyy-MM-dd HH:mm:ss.SSSZ" — com milissegundos). Datas sem ".SSS" podem
 * ser recusadas na gravação do campo date (400).
 */
export const pbNow = () => new Date().toISOString().replace('T', ' ')

/**
 * Mensagem amigável em português para erros do PocketBase em pdv_*.
 * Extrai err.response (corpo JSON: message + data campo a campo) em vez de
 * mostrar a string crua "Failed to create record". Trata também o caso do
 * índice único (caixa) WHERE status='aberta' — sessão já aberta para o caixa.
 */
export function friendlySessionError(err: unknown): string {
  const raw = getErrorMessage(err)
  const lower = raw.toLowerCase()
  if (lower.includes('sessão já aberta')) return raw
  const fieldMsgs = Object.values(extractFieldErrors(err)).join(' ')
  if (lower.includes('unique') || lower.includes('índice único')) {
    return 'Este caixa já possui uma sessão aberta. Feche a sessão antes de abrir novamente.'
  }
  const jaAberta =
    fieldMsgs.toLowerCase().includes('caixa') &&
    (lower.includes('já possui') || lower.includes('sessão aberta'))
  if (jaAberta) {
    return 'Este caixa já possui uma sessão aberta. Feche a sessão antes de abrir novamente.'
  }
  if (!fieldMsgs && /failed to (create|update) record/i.test(raw)) {
    return 'Não foi possível gravar o registro. Verifique os dados e tente novamente.'
  }
  return fieldMsgs || raw
}

/** Normaliza o JSON de valores contados (aceita string vinda do PocketBase). */
export function parseContados(raw: unknown): MethodTotals {
  const out = emptyMethodTotals()
  let obj: unknown = raw
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw)
    } catch {
      return out
    }
  }
  if (!obj || typeof obj !== 'object') return out
  const rec = obj as Record<string, unknown>
  for (const k of METHOD_KEYS) out[k] = Number(rec[k]) || 0
  return out
}

export const brl = (n: number) =>
  (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// ---------------------------------------------------------------- caixas

export async function listCaixas(): Promise<PdvCaixa[]> {
  const res = await pb.collection('pdv_caixas').getList(1, 200, {
    filter: companyFilter() || undefined,
    sort: 'nome',
  })
  let items = res.items as unknown as PdvCaixa[]
  if (!items.length) {
    // Fallback: se o filtro de empresa vier malformado/vazio (ex.: auth ainda
    // não restaurada), refaz sem filtro e mantém só caixas da empresa do
    // usuário (ou sem empresa) — nunca deixa o combo vazio por filtro errado.
    const res2 = await pb.collection('pdv_caixas').getList(1, 200, { sort: 'nome' })
    const myCompany = String(pb.authStore.record?.company ?? '')
    items = (res2.items as unknown as PdvCaixa[]).filter(
      (c) => !myCompany || !c.company || c.company === myCompany,
    )
  }
  return items
}

export async function createCaixa(input: { nome: string; descricao: string; ativo: boolean }) {
  try {
    return await pb.collection('pdv_caixas').create(
      withCompany({
        user_id: pb.authStore.record?.id,
        nome: input.nome.trim(),
        descricao: input.descricao.trim(),
        ativo: input.ativo,
      }),
    )
  } catch (err) {
    throw new Error(friendlySessionError(err))
  }
}

export async function updateCaixa(
  id: string,
  input: { nome: string; descricao: string; ativo: boolean },
) {
  return pb.collection('pdv_caixas').update(id, {
    nome: input.nome.trim(),
    descricao: input.descricao.trim(),
    ativo: input.ativo,
  })
}

// ---------------------------------------------------------------- sessões

/** Sessão aberta de UM caixa (ou null). */
export async function openSessionOf(caixaId: string): Promise<PdvSession | null> {
  const filter = withCompanyFilter(`caixa = "${caixaId}"`, `status = "aberta"`)
  const res = await pb.collection('pdv_sessions').getList(1, 1, {
    filter: filter || undefined,
    sort: '-created',
  })
  return (res.items[0] as unknown as PdvSession) ?? null
}

/** Sessões abertas da empresa, com o caixa expandido (para o PDV escolher). */
export async function listOpenSessions(): Promise<PdvSession[]> {
  const res = await pb.collection('pdv_sessions').getFullList({
    filter: withCompanyFilter('status = "aberta"') || undefined,
    sort: '-created',
    expand: 'caixa',
  })
  const items = res.items as unknown as PdvSession[]
  return Array.isArray(items) ? items : []
}

/**
 * FONTE ÚNICA DE VERDADE da sessão ativa: sessões abertas dos caixas
 * informados, INDEPENDENTE da data de abertura (sem filtro "só hoje" — uma
 * sessão aberta ontem continua ativa hoje). Usada IGUAL pelo chip do PDV
 * (carregamento da sessão atual) e pela pré-checagem do modal de abertura,
 * para os dois nunca discordarem de novo.
 */
export async function listActiveSessionsByCaixa(caixaIds: string[]): Promise<PdvSession[]> {
  const ids = (Array.isArray(caixaIds) ? caixaIds : []).filter(Boolean)
  if (!ids.length) return []
  const inList = `(${ids.map((id) => `caixa = "${id}"`).join(' || ')})`
  const filter = withCompanyFilter(inList, `status = "aberta"`)
  const res = await pb.collection('pdv_sessions').getList(1, 100, {
    filter: filter || undefined,
    sort: '-created',
    expand: 'caixa,operador',
  })
  const items = res.items as unknown as PdvSession[]
  return Array.isArray(items) ? items : []
}

/** Sessões fechadas de um dia local (YYYY-MM-DD), para o fechamento diário. */
export async function listSessionsOfDay(day: string): Promise<PdvSession[]> {
  const start = new Date(day + 'T00:00:00').toISOString().replace('T', ' ')
  const end = new Date(new Date(day + 'T00:00:00').getTime() + 86400000)
    .toISOString()
    .replace('T', ' ')
  const cond = `created >= "${start}" && created < "${end}"`
  const filter = withCompanyFilter(cond) || undefined
  const res = await pb.collection('pdv_sessions').getFullList({
    filter,
    sort: 'created',
    expand: 'caixa',
  })
  const items = (res.items ?? []) as unknown as PdvSession[]
  return Array.isArray(items) ? items : []
}

export async function createSession(input: {
  caixaId: string
  fundo: number
  operadorId?: string
}) {
  // Pré-checagem do índice único (caixa) WHERE status='aberta': o PocketBase
  // responde "Failed to create record." SEM detalhe de campo na violação de
  // índice único, então detectamos aqui com mensagem amigável garantida.
  const jaAberta = await openSessionOf(input.caixaId)
  if (jaAberta) {
    throw new Error(
      'Este caixa já possui uma sessão aberta. Feche a sessão antes de abrir novamente.',
    )
  }
  try {
    const rec = await pb.collection('pdv_sessions').create(
      withCompany({
        // pdv_sessions NÃO tem campo user_id (diferente de pdv_caixas e
        // pdv_session_moves) — enviá-lo recusa o create com 400.
        caixa: input.caixaId,
        operador: input.operadorId || pb.authStore.record?.id,
        status: 'aberta',
        fundo_troco: Number(input.fundo) || 0,
        aberto_em: pbNow(),
      }),
    )
    return rec as unknown as PdvSession
  } catch (err) {
    throw new Error(friendlySessionError(err))
  }
}

export async function closeSession(input: {
  sessionId: string
  contados: MethodTotals
  esperado: MethodTotals
  observacoes: string
}) {
  const totalContado = cent(
    METHOD_KEYS.reduce((acc, k) => acc + (Number(input.contados[k]) || 0), 0),
  )
  const esperadoTotal = cent(
    METHOD_KEYS.reduce((acc, k) => acc + (Number(input.esperado[k]) || 0), 0),
  )
  try {
    return await pb.collection('pdv_sessions').update(input.sessionId, {
      status: 'fechada',
      fechado_em: pbNow(),
      valores_esperados: JSON.stringify(input.esperado),
      valores_contados: JSON.stringify(input.contados),
      total_contado: totalContado,
      diferenca: cent(totalContado - esperadoTotal),
      observacoes: input.observacoes.trim(),
    })
  } catch (err) {
    throw new Error(friendlySessionError(err))
  }
}

// ------------------------------------------------- sangria / suprimento

export async function listMovesOf(sessionId: string): Promise<PdvSessionMove[]> {
  const res = await pb.collection('pdv_session_moves').getFullList({
    filter: `session = "${sessionId}"`,
    sort: 'created',
  })
  // Normalização à prova de falha: res.items pode chegar undefined/objeto
  // (resposta inesperada do SDK/servidor) — devolve SEMPRE um array, senão o
  // consumidor quebra com "moves is not iterable" ao iterar.
  const items = (res?.items ?? []) as unknown as PdvSessionMove[]
  return Array.isArray(items) ? items : []
}

export async function createMove(input: {
  sessionId: string
  tipo: SessionMoveType
  valor: number
  motivo: string
}) {
  try {
    return await pb.collection('pdv_session_moves').create(
      withCompany({
        user_id: pb.authStore.record?.id,
        session: input.sessionId,
        tipo: input.tipo,
        valor: Number(input.valor) || 0,
        motivo: input.motivo.trim(),
      }),
    )
  } catch (err) {
    throw new Error(friendlySessionError(err))
  }
}

// ------------------------------------------------- esperado da sessão

export type SessionEsperado = {
  vendas: MethodTotals
  moves: { sangrias: number; suprimentos: number }
  esperado: MethodTotals
  esperadoTotal: number
  /** true quando a busca das sangrias/suprimentos falhou (esperado parcial). */
  movesErro?: boolean
}

/**
 * Esperado da sessão: fundo de troco + vendas (por forma) + suprimentos −
 * sangrias. Só "dinheiro" recebe fundo/movimentos de troco — cartões/PIX
 * liquidam na conta da adquirente.
 *
 * À PROVA DE FALHA (0.0.205): se a busca das vendas ou dos movimentos
 * falhar, calcula o esperado com o que tiver (mínimo: fundo de troco) e
 * marca movesErro — NUNCA lança exceção que impeça o fechamento do caixa.
 */
export async function expectedOfSession(
  session: PdvSession,
  sales: SaleLike[],
): Promise<SessionEsperado> {
  const vendas = emptyMethodTotals()
  const salesArr = Array.isArray(sales) ? sales : []
  for (const s of salesArr) {
    if (!isPdvSaleLike(s)) continue
    const k = methodKeyOfLike(s.payment_method)
    vendas[k] = cent(vendas[k] + (Number(s.total) || 0))
  }
  let sangrias = 0
  let suprimentos = 0
  let movesErro = false
  try {
    const moves = await listMovesOf(session.id)
    for (const m of Array.isArray(moves) ? moves : []) {
      if (m?.tipo === 'sangria') sangrias = cent(sangrias + (Number(m.valor) || 0))
      else suprimentos = cent(suprimentos + (Number(m.valor) || 0))
    }
  } catch (e) {
    // Sangrias/suprimentos indisponíveis: segue com fundo + vendas (o chip
    // mostra o valor parcial e o operador confere o contado).
    console.error('Erro ao buscar movimentos da sessão (pdv_session_moves):', e)
    movesErro = true
  }
  const esperado = emptyMethodTotals()
  for (const k of METHOD_KEYS) esperado[k] = vendas[k]
  esperado.dinheiro = cent(
    esperado.dinheiro + (Number(session.fundo_troco) || 0) + suprimentos - sangrias,
  )
  let total = 0
  for (const k of METHOD_KEYS) total = cent(total + esperado[k])
  return {
    vendas,
    moves: { sangrias, suprimentos },
    esperado,
    esperadoTotal: total,
    movesErro,
  }
}

export type SaleLike = {
  id: string
  total?: unknown
  payment_method?: unknown
  status?: unknown
  natureza_operacao?: unknown
  session_id?: unknown
  created: string
}

const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export function methodKeyOfLike(paymentMethod: unknown): MethodKey {
  const s = semAcento(String(paymentMethod ?? ''))
  if (s.includes('dinheiro')) return 'dinheiro'
  if (s.includes('pix')) return 'pix'
  if (s.includes('credito')) return 'credito'
  if (s.includes('debito')) return 'debito'
  return 'outros'
}

export function isPdvSaleLike(s: SaleLike): boolean {
  if (semAcento(String(s.status ?? '')).includes('cancel')) return false
  if (semAcento(String(s.natureza_operacao ?? '')).includes('servi')) return false
  return true
}
