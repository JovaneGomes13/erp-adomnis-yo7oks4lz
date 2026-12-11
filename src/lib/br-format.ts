/**
 * Máscaras brasileiras para formulários de cadastro (CPF/CNPJ, telefone, CEP).
 * Formatação progressiva: enquanto o usuário digita, o valor já aparece mascarado.
 */

const digitsOf = (v: unknown) => String(v ?? '').replace(/\D/g, '')

/** CPF (até 11 dígitos → 000.000.000-00) ou CNPJ (12+ dígitos → 00.000.000/0000-00). */
export function formatCpfCnpj(value: unknown): string {
  const d = digitsOf(value).slice(0, 14)
  if (d.length <= 11) {
    let s = d.slice(0, 3)
    if (d.length > 3) s += '.' + d.slice(3, 6)
    if (d.length > 6) s += '.' + d.slice(6, 9)
    if (d.length > 9) s += '-' + d.slice(9, 11)
    return s
  }
  let s = d.slice(0, 2)
  s += '.' + d.slice(2, 5)
  s += '.' + d.slice(5, 8)
  s += '/' + d.slice(8, 12)
  s += '-' + d.slice(12, 14)
  return s
}

/** Telefone: (00) 00000-0000 (celular) ou (00) 0000-0000 (fixo). */
export function formatPhone(value: unknown): string {
  const d = digitsOf(value).slice(0, 11)
  if (d.length <= 2) return d
  const ddd = d.slice(0, 2)
  const rest = d.slice(2)
  const cut = rest.length > 8 ? 5 : 4
  const head = rest.slice(0, cut)
  const tail = rest.slice(cut)
  return `(${ddd}) ${head}${tail ? '-' + tail : ''}`
}

/** CEP: 00000-000. */
export function formatCep(value: unknown): string {
  const d = digitsOf(value).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

/** Aplica a máscara conforme o nome do campo do formulário. */
export function formatBrazilianField(name: string, value: string): string {
  switch (name) {
    case 'document':
      return formatCpfCnpj(value)
    case 'phone':
      return formatPhone(value)
    case 'zip_code':
      return formatCep(value)
    default:
      return value
  }
}

/** Mascara um registro vindo do banco para exibição no formulário de edição. */
export function withBrMasks<T extends object>(data: T): T {
  const r = data as Record<string, unknown>
  const out: Record<string, unknown> = { ...r }
  if (typeof r.document === 'string') out.document = formatCpfCnpj(r.document)
  if (typeof r.phone === 'string') out.phone = formatPhone(r.phone)
  if (typeof r.zip_code === 'string') out.zip_code = formatCep(r.zip_code)
  return out as T
}
