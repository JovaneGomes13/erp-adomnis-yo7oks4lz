import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

/**
 * SDK pocketbase ~0.26.8: getFullList() devolve ARRAY direto, mas parte do
 * código consome o resultado como ListResult antigo (r.items) — `.items` dá
 * undefined e `.map` lança "Cannot read properties of undefined", derrubando a
 * rota no ErrorBoundary (causa raiz dos crashes 0.0.231/0.0.232).
 * Normalização no PONTO ÚNICO do cliente: o array devolvido ganha `items`
 * (não enumerável) e `totalItems`, cobrindo os DOIS padrões de consumo —
 * r.map(...) (array puro) e r.items.map(...). Cobertura global: vale para
 * todos os serviços/páginas/modais sem editar cada chamada.
 * Somente leitura: não altera requisições nem dados.
 */
type ListResultLike<T> = { items: T[]; totalItems: number }

const withItems = <T>(arr: T[]): T[] & ListResultLike<T> => {
  const out = arr as T[] & ListResultLike<T>
  try {
    Object.defineProperty(out, 'items', { value: arr, enumerable: false, configurable: true })
  } catch {
    ;(out as unknown as ListResultLike<T>).items = arr
  }
  ;(out as unknown as ListResultLike<T>).totalItems = arr.length
  return out
}

// O prototype é compartilhado por todas as instâncias de pb.collection(...):
// um único patch cobre todas as coleções.
const collectionProto = Object.getPrototypeOf(pb.collection('__probe__')) as unknown as Record<
  string,
  unknown
>
const origGetFullList = collectionProto.getFullList as (
  this: unknown,
  ...args: unknown[]
) => Promise<unknown>
collectionProto.getFullList = async function (this: unknown, ...args: unknown[]) {
  const res = await origGetFullList.apply(this, args)
  return Array.isArray(res) ? withItems(res) : res
}

export default pb

export { pb }
