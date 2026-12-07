import { parseIssCities, type ServicoIssCidade } from '@/services/catalog'

/**
 * Origem da alíquota de ISS usada na nota — gravada no dps_payload
 * (servico.issOrigem/issCidade/issCidadeEncontrada) e logada pelo backend como
 * "nfse/transmit: ISS_ESCOLHIDO ... origem=...".
 */
export type IssPickSource =
  | 'municipio_emissor' // linha de fiscal_iss_cities do município do emissor
  | 'unica_cidade_cadastrada' // emissor fora da tabela, mas só há 1 cidade
  | 'padrao_emissor' // fallback: alíquota geral do emissor (iss_rate) ou 2%

export type IssPick = {
  city: string
  rate: number
  retained: boolean
  responsible: 'Prestador' | 'Tomador'
  source: IssPickSource
  /** true quando a cidade do emissor foi encontrada na tabela do serviço. */
  cityFound: boolean
}

/** Normaliza nome de município para comparação (minúsculas, sem acento, 1 espaço). */
export const normalizeCityName = (v: string): string =>
  String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

/**
 * Extrai o MUNICÍPIO do emissor (prestador) do campo endereco do emissor NFS-e
 * (texto livre "Logradouro, número, bairro, cidade/UF, CEP"). Aceita também
 * "cidade - UF" e "cidade UF" no último segmento. Vazio quando não há cidade
 * identificável — nesse caso o fallback de alíquota é usado e o log mostra.
 */
export const parseEmitterCity = (endereco: string): string => {
  const parts = String(endereco || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  for (let i = parts.length - 1; i >= 0; i--) {
    const m = parts[i].match(/^(.*\S)\s*\/\s*([A-Za-z]{2})\b/)
    if (m && m[1]) return m[1].trim()
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const m = parts[i].match(/^(.*\S)\s*[-–\s]\s*([A-Za-z]{2})$/)
    if (m && m[1] && m[1].length > 2) return m[1].trim()
  }
  return ''
}

/**
 * Escolhe a alíquota de ISS do SERVIÇO para a nota (Padrão Nacional: ISS devido
 * no município do PRESTADOR). Ordem:
 *   1. linha de fiscal_iss_cities do MUNICÍPIO DO EMISSOR (compara nomes
 *      normalizados — acento/caixa não importam), funcione para qualquer
 *      município do emissor/tomador;
 *   2. cidade do emissor fora da tabela + exatamente UMA cidade cadastrada →
 *      essa única opção do cadastro;
 *   3. fallback sensato: alíquota geral do emissor (nfse_emitters.iss_rate) e,
 *      se zerada, 2% — com source='padrao_emissor' para o log dizer o que usou.
 * null-safe por construção: raw pode vir string JSON/array/null (convenção dos
 * campos json do PocketBase).
 */
export const pickIssForService = (
  issCitiesRaw: unknown,
  emitterCity: string,
  emitterRate: number,
): IssPick => {
  const cities: ServicoIssCidade[] = parseIssCities(issCitiesRaw)
  const wanted = normalizeCityName(emitterCity)
  if (wanted) {
    const hit = cities.find((c) => normalizeCityName(c.city) === wanted)
    if (hit) return { ...hit, source: 'municipio_emissor', cityFound: true }
  }
  if (cities.length === 1) {
    return { ...cities[0], source: 'unica_cidade_cadastrada', cityFound: false }
  }
  return {
    city: emitterCity || '',
    rate: Number(emitterRate) > 0 ? Number(emitterRate) : 2,
    retained: false,
    responsible: 'Prestador',
    source: 'padrao_emissor',
    cityFound: false,
  }
}
