import pb from '@/lib/pocketbase/client'

/**
 * MODO MEI — serviços de convite, trial e perfil da empresa.
 *
 * A coleção mei_invites (migration 0067) tem regra de API que só permite
 * list/view ao dono (created_by = @request.auth.id) — o cliente MEI final
 * nunca lista convites (só usa o link público /convite/<token>).
 *
 * Nada aqui toca saldos, conciliação, títulos, PDV ou estoque: só dados NOVOS
 * (convites, profile/trial_started_at da própria empresa).
 */

export type MeiInvite = {
  id: string
  token: string
  company_name: string
  note: string
  active: boolean
  expires_at: string
  used_count: number
  used_at: string
  created: string
  /** Relation companies: id da empresa criada pelo convite ('' se pendente). */
  company: string
  /** Nome da empresa criada (via expand.company na listagem). */
  company_created_name: string
}

export type TrialStatus = {
  inTrial: boolean
  expired: boolean
  daysLeft: number
  totalDays: number
}

const TRIAL_DAYS = 30

const toInvite = (r: any): MeiInvite => ({
  id: r.id,
  token: String(r.token || ''),
  company_name: String(r.company_name || ''),
  note: String(r.note || ''),
  active: Boolean(r.active),
  expires_at: String(r.expires_at || ''),
  used_count: Number(r.used_count || 0),
  used_at: String(r.used_at || ''),
  created: String(r.created || ''),
  // Empresa criada pelo convite (relation companies — expandida quando pedida).
  company: r?.company?.id ?? r?.company ?? '',
  company_created_name: String(r?.expand?.company?.name || ''),
})

/** Token aleatório URL-safe (código do convite no link /convite/<token>). */
const randomToken = (): string => {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 32)
}

/** Lista os convites criados pelo usuário logado (dono do ERP). */
export const getMyInvites = async (): Promise<MeiInvite[]> => {
  const list = await pb.collection('mei_invites').getFullList({
    sort: '-created',
    filter: "created_by = '" + (pb.authStore.record?.id || '') + "'",
    expand: 'company',
  })
  return list.map(toInvite)
}

/**
 * Cria um convite novo (30 dias de validade do link). `note` identifica o
 * cliente no painel do dono — o nome da empresa do cliente pode ser digitado
 * depois, na página pública de aceite.
 */
export const createInvite = async (note: string): Promise<MeiInvite> => {
  const payload: Record<string, unknown> = {
    token: randomToken(),
    note: note.trim().slice(0, 300),
    active: true,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    used_count: 0,
    created_by: pb.authStore.record?.id,
  }
  const r = await pb.collection('mei_invites').create(payload)
  return toInvite(r)
}

/** Desativa um convite (o link deixa de aceitar cadastros). */
export const deactivateInvite = async (id: string): Promise<void> => {
  await pb.collection('mei_invites').update(id, { active: false })
}

/**
 * Estado do trial de 30 dias da empresa (leitura de companies.profile e
 * companies.trial_started_at — ambos opcionais: empresas 'completa' não têm
 * trial e o retorno é "sem trial", sem erro).
 */
export const getTrialStatus = (company: any): TrialStatus => {
  const profile = String(company?.profile || '')
  if (profile !== 'mei') {
    return { inTrial: false, expired: false, daysLeft: 0, totalDays: TRIAL_DAYS }
  }
  const startedAt = String(company?.trial_started_at || '')
  if (!startedAt) {
    return { inTrial: true, expired: false, daysLeft: TRIAL_DAYS, totalDays: TRIAL_DAYS }
  }
  const start = new Date(startedAt).getTime()
  if (isNaN(start)) {
    return { inTrial: true, expired: false, daysLeft: TRIAL_DAYS, totalDays: TRIAL_DAYS }
  }
  const elapsedMs = Date.now() - start
  const daysLeft = Math.ceil(((elapsedMs - 30 * 24 * 60 * 60 * 1000) / (24 * 60 * 60 * 1000)) * -1)
  return {
    inTrial: true,
    expired: daysLeft <= 0,
    daysLeft: Math.max(0, daysLeft),
    totalDays: TRIAL_DAYS,
  }
}

/** Perfil da empresa ('completa' | 'mei'; vazio = legado = completa). */
export const companyProfileOf = (company: any): 'completa' | 'mei' => {
  return String(company?.profile || '') === 'mei' ? 'mei' : 'completa'
}

/**
 * Perfil da empresa do usuário LOGADO, lido direto do registro companies
 * (users.company). 'completa' quando não há empresa ou falha de leitura —
 * nunca esconde menu por erro de rede.
 */
export const getMyCompanyProfile = async (): Promise<'completa' | 'mei'> => {
  const companyId = pb.authStore.record?.company
  if (!companyId || typeof companyId !== 'string') return 'completa'
  try {
    const r = await pb.collection('companies').getOne(companyId)
    return companyProfileOf(r)
  } catch {
    return 'completa'
  }
}

/** Link absoluto de convite (domínio atual do app + /convite/<token>). */
export const inviteUrlOf = (token: string): string =>
  `${window.location.origin}/convite/${encodeURIComponent(token)}`
