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
export const uploadNfeCertificate = async (file: File): Promise<void> => {
  const token = pb.authStore.token
  if (!token) throw new Error('Sessão expirada — faça login novamente.')
  const form = new FormData()
  form.append('cert_file', file)
  form.append('kind', 'nfe')
  form.append('cert_filename', file.name)
  form.append('user_id', pb.authStore.record?.id || '')
  const base = (import.meta.env.VITE_POCKETBASE_URL || '').replace(/\/$/, '')
  const res = await fetch(`${base}/backend/v1/nfe/certificate`, {
    method: 'POST',
    headers: { Authorization: token },
    body: form,
  })
  let data: any = null
  try {
    data = await res.json()
  } catch {
    /* ignore */
  }
  if (!res.ok || (data && data.ok === false)) {
    throw new Error(data?.error || `Erro ${res.status} ao enviar o certificado`)
  }
}

export const setNfeCertificatePassword = (password: string) =>
  backendJson<{ ok: boolean }>(backendUrl('/backend/v1/nfe/certificate/password'), {
    method: 'POST',
    body: JSON.stringify({ password }),
  })

// ---------------------------------------------------------------------------
// Emissão da NFe de uma venda (rota /backend/v1/nfe/transmit, hook existente)
// ---------------------------------------------------------------------------

export type NfeEmitResult = {
  ok: boolean
  status?: 'autorizada' | 'rejeitada' | 'gerada' | 'erro'
  protocolo?: string
  motivo?: string
  chave?: string
  numero?: string
  serie?: string
  ambiente?: string
  message?: string
  note_id?: string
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
