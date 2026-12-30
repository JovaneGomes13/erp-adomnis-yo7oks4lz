import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'

/**
 * EMISSOR NFe (modelo 55) — configuração fiscal da empresa + certificado A1.
 *
 * Coleção nfe_emitters (migration 0082): regras vazias no banco, por isso a
 * leitura/escrita vai sempre pela ROTA /backend/v1/nfe/emitter (hook
 * nfe_emitter_route.pb.js) — NUNCA direto por pb.collection('nfe_emitters').
 *
 * O certificado A1 reutiliza nfse_certificates com kind='nfe' (mesma coleção da
 * NFS-e): password_plain é campo DESCARTÁVEL — o hook do backend cifra e grava
 * em password_enc, que nunca volta ao frontend (senha jamais em texto puro).
 */

export type NfeEmitter = {
  id?: string
  company: string
  ambiente: 'homologacao' | 'producao'
  serie: number
  proximo_numero: number
  regime_tributario: string
  crt: string
  ie: string
  cst_padrao: string
  csosn_padrao: string
  origem_padrao: string
  cfop_padrao: string
  ncm_padrao: string
  aliquota_icms_padrao: number
  // preenchidos a partir de companies (somente leitura, exibição):
  razao_social?: string
  cnpj?: string
}

export type NfeEmitterCert = {
  id: string
  cert_filename: string
  cert_expires_at?: string
  parse_ok?: boolean
  /** 0.0.375 — dados lidos do .pfx pelo backend (parse JS puro, sem openssl). */
  titular?: string
  cnpj?: string
  /** Validade formatada dd/mm/aaaa, já pronta para exibição. */
  validade?: string
  /** Aviso discreto quando o parse falhou ou ficou parcial. */
  aviso?: string
  updated: string
}

export const emptyNfeEmitter = (company: string): NfeEmitter => ({
  company,
  ambiente: 'homologacao',
  serie: 1,
  proximo_numero: 1,
  regime_tributario: '1',
  crt: '1',
  ie: '',
  cst_padrao: '',
  csosn_padrao: '102',
  origem_padrao: '0',
  cfop_padrao: '5102',
  ncm_padrao: '',
  aliquota_icms_padrao: 0,
})

async function authHeaders(): Promise<Record<string, string>> {
  const token = pb.authStore.token
  if (!token) throw new Error('Sessão expirada — faça login novamente.')
  return { Authorization: token }
}

async function backendJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(await authHeaders()),
      ...(init?.headers || {}),
    },
  })
  let data: any = null
  try {
    data = await res.json()
  } catch {
    /* corpo vazio */
  }
  if (!res.ok || (data && data.ok === false)) {
    throw new Error(data?.error || data?.message || `Erro ${res.status} ao chamar ${url}`)
  }
  return data as T
}

function backendUrl(path: string): string {
  const base = (import.meta.env.VITE_POCKETBASE_URL || '').replace(/\/$/, '')
  return `${base}${path}`
}

/** Carrega emissor + empresa + estado do certificado numa única chamada. */
export const getNfeEmitterBundle = () =>
  backendJson<{
    ok: boolean
    emitter: NfeEmitter | null
    company: { razao_social?: string; cnpj?: string } | null
    certificate: NfeEmitterCert | null
    certificate_saved_password: boolean
  }>(backendUrl('/backend/v1/nfe/emitter'))

export type NfeEmitterSave = {
  emitter: Partial<NfeEmitter>
  certificate?: { file: File; password: string } | null
}

/**
 * Salva emissor e (opcionalmente) o certificado .pfx + senha.
 * A senha vai como password_plain (campo descartável) quando há novo arquivo;
 * sem arquivo novo, a senha salva antes é reaproveitada pelo backend.
 */
export const saveNfeEmitter = (data: NfeEmitterSave) =>
  backendJson<{ ok: boolean; emitter: NfeEmitter; certificate: NfeEmitterCert | null }>(
    backendUrl('/backend/v1/nfe/emitter'),
    { method: 'POST', body: JSON.stringify(data) },
  )

/** Envia o .pfx (multipart) mantendo a senha já salva no backend. */
export const uploadNfeCertificate = async (file: File, password?: string): Promise<void> => {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Sessão expirada — faça login novamente.')

  const form = new FormData()
  form.append('cert_file', file)
  form.append('cert_filename', file.name)
  form.append('kind', 'nfe')
  form.append('user_id', user_id)
  if (password) {
    form.append('password_plain', password)
  }

  let companyId: string | undefined = undefined
  const rawComp = pb.authStore.record?.company
  if (typeof rawComp === 'string' && rawComp) companyId = rawComp
  if (companyId) form.append('company', companyId)

  // 0.0.377 (bug kind): o registro da empresa pode já existir com kind='nfse'
  // (legado NFS-e ou gravação antiga da tela do Emissor NFe que não trocava o
  // tipo no update). Como a empresa usa ESTE certificado para NFe, o update
  // PASSA A TROCAR kind para 'nfe' — sem exigir reenvio do .pfx. A busca de
  // registro existente é por empresa (fallback user), SEM filtro de kind.
  const filter = companyId
    ? `company = "${companyId}"`
    : `user_id = "${user_id}"`

  const rows = await pb.collection('nfse_certificates').getList(1, 1, { filter, sort: '-updated' })
  if (rows.items.length > 0) {
    await pb.collection('nfse_certificates').update(rows.items[0].id, form)
  } else {
    await pb.collection('nfse_certificates').create(form)
  }
}

export const setNfeCertificatePassword = async (password: string): Promise<void> => {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Sessão expirada — faça login novamente.')

  let companyId: string | undefined = undefined
  const rawComp = pb.authStore.record?.company
  if (typeof rawComp === 'string' && rawComp) companyId = rawComp

  // 0.0.377 (bug kind): sem filtro de kind — o registro da empresa pode ter
  // ficado kind='nfse' (legado) e precisa ser encontrado para trocar a senha.
  const filter = companyId
    ? `company = "${companyId}"`
    : `user_id = "${user_id}"`

  const rows = await pb.collection('nfse_certificates').getList(1, 1, { filter, sort: '-updated' })
  if (rows.items.length === 0) {
    throw new Error('Certificado A1 (.pfx) não encontrado. Faça o upload do arquivo primeiro.')
  }
  const form = new FormData()
  form.append('password_plain', password)
  await pb.collection('nfse_certificates').update(rows.items[0].id, form)
}

// ---------------------------------------------------------------------------
// Emissão da NFe de uma venda (rota /backend/v1/nfe/transmit, hook existente)
// ---------------------------------------------------------------------------

export type NfeEmitResult = {
  ok: boolean
  /** 'montado' — resposta da rota v2 (passo 4): envelope montado, SEFAZ ainda não. */
  status?: 'montado' | 'autorizada' | 'rejeitada' | 'gerada' | 'erro'
  protocolo?: string
  motivo?: string
  chave?: string
  numero?: string
  serie?: string
  ambiente?: string
  message?: string
  note_id?: string
  /** 0.0.344 — corpo bruto (trecho) da resposta da SEFAZ em rejeição. */
  sefaz_raw?: string
  /** 0.0.346 — lint do leiaute 4.00 rodado no hook antes da transmissão. */
  lint?: { ok: boolean; violations?: string[] }
}

/** Cria (ou reutiliza) a nota da venda e transmite à SEFAZ em homologação. */
export const emitirNfeDaVenda = async (
  saleId: string,
  certPassword?: string,
): Promise<NfeEmitResult> => {
  return backendJson<NfeEmitResult>(backendUrl('/backend/v1/nfe/transmit'), {
    method: 'POST',
    body: JSON.stringify({
      sale_id: saleId,
      ...(certPassword ? { cert_password: certPassword } : {}),
    }),
  })
}

/**
 * Transmite a NFe da venda (rota /backend/v1/nfe/transmit).
 * O backend devolve chave / protocolo / numero / motivo — NÃO access_key /
 * protocol / number / rejection_reason (nomes que a UI antiga lia errado e
 * mostrava "—" mesmo com a nota autorizada).
 */
export type NfeTransmitResponse = NfeEmitResult & {
  already?: boolean
  cStat?: string
  /** 0.0.358 — lista completa da revisão pré-transmissão (status:'revisao'). */
  pendencias?: NfePendencia[]
}

/**
 * 0.0.358 — REVISÃO PRÉ-TRANSMISSÃO: quando o envelope tem pendências, a rota
 * NÃO transmite e devolve a lista COMPLETA (emitente, destinatário, itens,
 * totais) — um item por campo faltante, cada um indicando ONDE completar
 * (Minha Empresa, cadastro do cliente, Emissor NFe ou dados da venda).
 */
export type NfePendencia = {
  /** Campo técnico do leiaute, ex.: "emitente.xBairro", "itens[0].ncm". */
  campo: string
  /** Onde completar: "Minha Empresa" | "Cadastro do cliente" | "Emissor NFe" | "Dados da venda". */
  onde: string
  /** Mensagem legível com a orientação de correção. */
  mensagem: string
}

export type NfeAviso = NfePendencia

/**
 * Extrai a mensagem REAL de uma resposta da rota de transmissão: os erros da
 * rota vêm SEMPRE com HTTP 200 e ok:false, com o motivo em `motivo` (erros da
 * SEFAZ / comunicação) ou em `error`/`message` (validações). O handler antigo
 * só olhava data.error/data.message — um corpo {ok:false, motivo} caía no
 * fallback genérico "Erro 200 ao chamar …" e o motivo real da SEFAZ se perdia.
 */
export function nfeTransmitErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    const motivo = typeof d.motivo === 'string' ? d.motivo.trim() : ''
    const error = typeof d.error === 'string' ? d.error.trim() : ''
    const message = typeof d.message === 'string' ? d.message.trim() : ''
    const real = motivo || error || message
    if (real) return real
  }
  return fallback
}

export const transmitirNfe = async (
  saleId: string,
  certPassword?: string,
): Promise<NfeTransmitResponse> => {
  // UM POST por chamada — o caminho antigo (backendJson + catch) reenviava a
  // requisição SEM o header Authorization para "resgatar" o motivo de um corpo
  // ok:false, gerando o segundo POST (401) e o toast falso "Sessão expirada"
  // por cima do resultado real da SEFAZ.
  const url = backendUrl('/backend/v1/nfe/transmit')
  const token = pb.authStore.token
  if (!token) throw new Error('Sessão expirada — faça login novamente.')

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token,
    },
    body: JSON.stringify({
      sale_id: saleId,
      ...(certPassword ? { cert_password: certPassword } : {}),
    }),
  })

  let data: NfeTransmitResponse | null = null
  try {
    data = (await res.json()) as NfeTransmitResponse
  } catch {
    /* corpo vazio */
  }

  // "Sessão expirada" SÓ aqui: resposta 401 da rota (token realmente inválido).
  if (res.status === 401) {
    throw new Error(nfeTransmitErrorMessage(data, 'Sessão expirada. Faça login novamente.'))
  }
  if (!res.ok) {
    // Erros de transmissão vêm com HTTP 200 + ok:false; qualquer outro status
    // mostra o motivo/error do corpo quando existir (nunca "sessão").
    // 0.0.358 — a revisão pré-transmissão responde HTTP 400 + pendencias[]:
    // a lista completa viaja anexada ao Error para o checklist do modal.
    const errRev = new Error(
      nfeTransmitErrorMessage(data, `Erro ${res.status} ao chamar a rota de transmissão NFe.`),
    ) as Error & { pendencias?: NfePendencia[]; status?: string }
    if (Array.isArray(data?.pendencias) && data.pendencias.length > 0) {
      errRev.pendencias = data.pendencias
    }
    if (
      data &&
      typeof data === 'object' &&
      typeof (data as Record<string, unknown>).status === 'string'
    ) {
      errRev.status = String((data as Record<string, unknown>).status)
    }
    throw errRev
  }
  // HTTP 200: a rota responde com o corpo completo (ok:true autorizada, ou
  // ok:false + motivo da SEFAZ/erro de comunicação) — o modal trata o corpo
  // e mostra o resultado REAL; nunca reinterpretamos 200 como erro de sessão.
  return data || { ok: false, status: 'erro', motivo: 'Resposta vazia da rota de transmissão.' }
}

/** Baixa o XML autorizado da nota (armazenado em nfe_notes.xml_autorizado). */
export const nfeXmlDownloadUrl = (noteId: string): string => {
  const base = (import.meta.env.VITE_POCKETBASE_URL || '').replace(/\/$/, '')
  return `${base}/api/files/nfe_notes/${noteId}/xml_autorizado`
}

export const getNfeEmitterStatus = async (): Promise<{
  emitter: boolean
  certificate: boolean
}> => {
  try {
    const bundle = await getNfeEmitterBundle()
    return { emitter: !!bundle.emitter, certificate: !!bundle.certificate }
  } catch {
    return { emitter: false, certificate: false }
  }
}

export { withCompanyFilter }
