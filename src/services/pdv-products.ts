/**
 * Normalização de produtos para o PDV (coleção `products`).
 *
 * Registros criados ANTES da coluna item_kind existir (0.0.153) chegam do
 * banco com item_kind VAZIO (""). Eles são PRODUTOS: o PDV nunca pode escondê-
 * los (lista/busca vazia apesar de estoque existente). Aqui o valor vazio vira
 * 'produto' uma única vez, no carregamento — assim o restante da tela
 * (filtro, carrinho, gravação de sale_items.item_kind) não precisa repetir a
 * checagem. Nada é alterado no banco (regra do projeto: sem data fix).
 */

export type PdvProduct = {
  id: string
  name?: string
  sku?: string
  ean?: string
  price?: number | string
  stock?: number | string
  item_kind?: string
  unit_of_measure?: string
  [key: string]: unknown
}

/**
 * item_kind vazio/undefined = 'produto' (legado pré-0.0.153).
 * Valor inesperado (nem produto nem servico) também cai como produto —
 * conservador: aparece na lista e baixa estoque, como sempre fez.
 */
export function normalizeItemKind(kind: unknown): 'produto' | 'servico' {
  return String(kind ?? '').trim() === 'servico' ? 'servico' : 'produto'
}

/**
 * Normaliza a lista de produtos do banco para o PDV: item_kind preenchido
 * sempre ('produto' quando vazio) e campos numéricos blindados com
 * Number(x) || 0 — render e carrinho nunca veem undefined/NaN.
 */
export function normalizePdvProducts(input: unknown): PdvProduct[] {
  const rows = Array.isArray(input) ? input : []
  return rows.map((p: any) => ({
    ...(p ?? {}),
    id: String(p?.id ?? ''),
    name: String(p?.name ?? ''),
    sku: String(p?.sku ?? ''),
    ean: String(p?.ean ?? ''),
    price: Number(p?.price) || 0,
    stock: Number(p?.stock) || 0,
    item_kind: normalizeItemKind(p?.item_kind),
  }))
}

/** Verdade única do PDV: serviço só quando o item_kind normalizado diz isso. */
export function isServiceItem(p: { item_kind?: unknown } | null | undefined): boolean {
  return normalizeItemKind(p?.item_kind) === 'servico'
}
