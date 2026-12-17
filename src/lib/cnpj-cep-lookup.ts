/**
 * Consultas públicas brasileiras de CNPJ e CEP, com múltiplas fontes e fallback.
 *
 * CNPJ: BrasilAPI → Minha Receita → ReceitaWS
 * CEP:  ViaCEP → BrasilAPI (cep v2)
 *
 * Todas as fontes são CORS-liberadas para uso direto do navegador. Cada chamada
 * tem timeout próprio; se uma fonte falhar (rede/429/404), tenta a próxima.
 */

export type CnpjLookupData = {
  source: string
  legal_name: string
  trade_name: string
  zip_code: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  phone: string
  email: string
}

export type CepLookupData = {
  source: string
  street: string
  neighborhood: string
  city: string
  state: string
}

export type LookupOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; reason: 'not_found' | 'network' }

const FETCH_TIMEOUT_MS = 8000

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const digits = (v: unknown): string => String(v ?? '').replace(/\D/g, '')

// ---------------------------------------------------------------------------
// CNPJ
// ---------------------------------------------------------------------------

type CnpjSource = {
  name: string
  fetch: (cnpj: string) => Promise<CnpjLookupData>
}

const CNPJ_SOURCES: CnpjSource[] = [
  {
    // https://brasilapi.com.br/api/cnpj/v1/{cnpj}
    name: 'BrasilAPI',
    fetch: async (cnpj) => {
      const d: any = await fetchJson(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`)
      return {
        source: 'BrasilAPI',
        legal_name: str(d.razao_social),
        trade_name: str(d.nome_fantasia),
        zip_code: digits(d.cep),
        street: str(d.logradouro),
        number: str(d.numero),
        complement: str(d.complemento),
        neighborhood: str(d.bairro),
        city: str(d.municipio),
        state: str(d.uf),
        phone: digits(d.ddd_telefone_1 || d.ddd_telefone),
        email: str(d.email),
      }
    },
  },
  {
    // https://minhareceita.org/{cnpj} — espelho aberto da Receita Federal
    name: 'Minha Receita',
    fetch: async (cnpj) => {
      const d: any = await fetchJson(`https://minhareceita.org/${cnpj}`)
      if (!d || d.erro) throw new Error('não encontrado')
      return {
        source: 'Minha Receita',
        legal_name: str(d.razao_social),
        trade_name: str(d.nome_fantasia),
        zip_code: digits(d.cep),
        street: str(d.logradouro),
        number: str(d.numero),
        complement: str(d.complemento),
        neighborhood: str(d.bairro),
        city: str(d.municipio),
        state: str(d.uf),
        phone: digits(d.ddd_telefone_1 || d.ddd_telefone),
        email: str(d.email),
      }
    },
  },
  {
    // https://receitaws.com.br/v1/cnpj/{cnpj} (plano free: 3 consultas/minuto)
    name: 'ReceitaWS',
    fetch: async (cnpj) => {
      const d: any = await fetchJson(`https://receitaws.com.br/v1/cnpj/${cnpj}`)
      if (d.status === 'ERROR' || d.erro) throw new Error('não encontrado')
      return {
        source: 'ReceitaWS',
        legal_name: str(d.nome),
        trade_name: str(d.fantasia),
        zip_code: digits(d.cep),
        street: str(d.logradouro),
        number: str(d.numero),
        complement: str(d.complemento),
        neighborhood: str(d.bairro),
        city: str(d.municipio),
        state: str(d.uf),
        phone: digits(`${d.ddd || ''}${d.telefone || ''}`),
        email: str(d.email),
      }
    },
  },
]

/** Consulta o CNPJ (apenas dígitos) nas fontes públicas, com fallback. */
export async function lookupCnpj(cnpjDigits: string): Promise<LookupOutcome<CnpjLookupData>> {
  const cnpj = digits(cnpjDigits)
  if (cnpj.length !== 14) return { ok: false, reason: 'not_found' }

  let anyFailure = false
  for (const source of CNPJ_SOURCES) {
    try {
      const data = await source.fetch(cnpj)
      const hasAnything =
        data.legal_name ||
        data.trade_name ||
        data.zip_code ||
        data.street ||
        data.city ||
        data.phone
      if (!hasAnything) throw new Error('resposta vazia')
      return { ok: true, data }
    } catch {
      anyFailure = true
    }
  }
  return { ok: false, reason: anyFailure ? 'network' : 'not_found' }
}

// ---------------------------------------------------------------------------
// CEP
// ---------------------------------------------------------------------------

type CepSource = {
  name: string
  fetch: (cep: string) => Promise<CepLookupData>
}

const CEP_SOURCES: CepSource[] = [
  {
    // https://viacep.com.br/ws/{cep}/json/
    name: 'ViaCEP',
    fetch: async (cep) => {
      const d: any = await fetchJson(`https://viacep.com.br/ws/${cep}/json/`)
      if (d.erro) throw new Error('não encontrado')
      return {
        source: 'ViaCEP',
        street: str(d.logradouro),
        neighborhood: str(d.bairro),
        city: str(d.localidade),
        state: str(d.uf),
      }
    },
  },
  {
    // https://brasilapi.com.br/api/cep/v2/{cep}
    name: 'BrasilAPI',
    fetch: async (cep) => {
      const d: any = await fetchJson(`https://brasilapi.com.br/api/cep/v2/${cep}`)
      return {
        source: 'BrasilAPI',
        street: str(d.street),
        neighborhood: str(d.neighborhood),
        city: str(d.city),
        state: str(d.state),
      }
    },
  },
]

/** Consulta o CEP (apenas dígitos) nas fontes públicas, com fallback. */
export async function lookupCep(cepDigits: string): Promise<LookupOutcome<CepLookupData>> {
  const cep = digits(cepDigits)
  if (cep.length !== 8) return { ok: false, reason: 'not_found' }

  let anyFailure = false
  for (const source of CEP_SOURCES) {
    try {
      const data = await source.fetch(cep)
      if (!data.street && !data.city && !data.neighborhood) throw new Error('resposta vazia')
      return { ok: true, data }
    } catch {
      anyFailure = true
    }
  }
  return { ok: false, reason: anyFailure ? 'network' : 'not_found' }
}
