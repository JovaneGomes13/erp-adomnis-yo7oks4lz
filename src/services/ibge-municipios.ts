/**
 * MUNICÍPIOS IBGE — busca de município do emitente (Minha Empresa).
 * Fonte: BrasilAPI (GET https://brasilapi.com.br/api/ibge/municipios/v1/{UF}),
 * a MESMA fonte que o hook NFe usa no servidor (ibgeMunicipioCodeOf) — a lista
 * bate com a "tabela IBGE" do backend, sem coleção nova no PocketBase.
 * Cache por UF na sessão do browser: a UF raramente muda dentro do formulário.
 */

export type MunicipioIBGE = {
  /** Nome oficial do município (ex.: "Fortaleza"). */
  nome: string
  /** Código IBGE de 7 dígitos (ex.: "2304400"). */
  codigo_ibge: string
}

const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const

export const UF_OPTIONS: { value: string; label: string }[] = UFS.map((uf) => ({
  value: uf,
  label: uf,
}))

const cache = new Map<string, MunicipioIBGE[]>()

/**
 * Lista os municípios da UF informada. Falha de rede/UF vazia → [] (o campo
 * deixa de sugerir e vira digitação livre — nunca bloqueia o cadastro).
 */
export const getMunicipios = async (uf: string): Promise<MunicipioIBGE[]> => {
  const ufKey = (uf || '').trim().toUpperCase()
  if (!ufKey) return []
  const cached = cache.get(ufKey)
  if (cached) return cached
  try {
    const res = await fetch(
      `https://brasilapi.com.br/api/ibge/municipios/v1/${ufKey}?dados=basicos`,
      {
        headers: { Accept: 'application/json' },
      },
    )
    if (!res.ok) return []
    const data = (await res.json()) as unknown
    if (!Array.isArray(data)) return []
    const list = data
      .map((m: any) => ({
        nome: String(m?.nome || '').trim(),
        codigo_ibge: String(m?.codigo_ibge || '')
          .replace(/\D/g, '')
          .slice(0, 7),
      }))
      .filter((m) => m.nome && m.codigo_ibge.length === 7)
    cache.set(ufKey, list)
    return list
  } catch {
    return []
  }
}
