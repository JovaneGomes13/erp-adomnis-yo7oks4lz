/**
 * COERÇÃO DEFENSIVA DE DADOS DO XML (Compras → Importar XML).
 *
 * O parser do XML pode entregar valores não-primitivos (ex.: array de tags
 * repetidas, objeto quando CPF e CNPJ vieram juntos) e qualquer shape não
 * textual em um campo text do PocketBase estoura validação 400
 * ("Failed to create record") mesmo com fallback `||` — porque objeto é truthy.
 * TUDO que vai para suppliers/products/accounts_payable passa por aqui.
 */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Texto seguro: só string/array-de-string/number viram texto; resto vira ''. */
export function normalizeText(value: unknown): string {
  if (value === null || value === undefined || typeof value === 'boolean') return ''
  if (Array.isArray(value)) {
    return value
      .filter((v) => v !== null && v !== undefined && typeof v !== 'object')
      .map((v) => String(v).trim())
      .filter(Boolean)
      .join(' ')
  }
  if (isRecord(value)) return ''
  const s = String(value).trim()
  return s === 'null' || s === 'undefined' ? '' : s
}

/** Número seguro a partir de qualquer shape (objeto/array → 0). */
export function normalizeNumber(value: unknown): number {
  if (isRecord(value) || Array.isArray(value) || typeof value === 'boolean') return 0
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Deixa entrar só o que pode ir num campo text do PocketBase (com fallback). */
export function sanitizeTextField(value: unknown, fallback = ''): string {
  const t = normalizeText(value)
  return t || fallback
}

/** Deixa entrar só número finito (fallback 0). */
export function sanitizeNumberField(value: unknown, fallback = 0): number {
  const n = normalizeNumber(value)
  return Number.isFinite(n) ? n : fallback
}

/** Texto em maiúsculas sem acento — para chaves e comparações. */
export function normalizeKey(value: unknown): string {
  return normalizeText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim()
}

/** ISO válido ou fallback (datas vazias/malformadas do XML não podem quebrar). */
export function safeIsoDate(value: unknown, fallbackIso: string): string {
  const raw = normalizeText(value)
  if (!raw) return fallbackIso
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? fallbackIso : d.toISOString()
}

/** Inteiro ≥ 0 (defaults de estoque/parcela). */
export function safePositiveInt(value: unknown): number {
  const n = normalizeNumber(value)
  return n > 0 ? Math.floor(n) : 0
}
