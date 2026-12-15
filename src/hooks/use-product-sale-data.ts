import { useCallback, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, strictCompanyFilter } from '@/lib/company'
import type { ProductRecord } from '@/services/catalog'
import type { CustomerRecord } from '@/services/customers'

/**
 * Cargas comuns das telas de VENDA DE PRODUTO: produtos (com estoque), clientes
 * e categorias de receita (para a condição de pagamento). Filtro de empresa
 * (withCompanyFilter) igual ao resto do projeto. Realtime nas três coleções —
 * padrão do projeto (use-realtime.ts).
 */
export function useProductSaleData() {
  const [produtos, setProdutos] = useState<ProductRecord[]>([])
  const [clientes, setClientes] = useState<CustomerRecord[]>([])
  const [categoriasReceita, setCategoriasReceita] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')

  const reload = useCallback(async () => {
    try {
      const [prods, custs, cats] = await Promise.all([
        pb.collection('products').getFullList({
          sort: 'name',
          filter: withCompanyFilter("item_kind != 'servico'"),
        }),
        pb.collection('customers').getFullList({
          sort: 'name',
          filter: withCompanyFilter(),
        }),
        pb.collection('financial_categories').getFullList({
          sort: 'name',
          filter: strictCompanyFilter("type = 'Receita'"),
        }),
      ])
      // Normaliza a resposta do SDK: getFullList devolve ARRAY direto na versão
      // atual do pocketbase (0.26) — ler `.items` de um array dá undefined e o
      // `.map` do render derruba a página inteira no ErrorBoundary.
      const asArray = <T>(r: T[] | { items?: T[] } | undefined): T[] =>
        Array.isArray(r) ? r : ((r as { items?: T[] })?.items ?? [])
      setProdutos(asArray<ProductRecord>(prods as never))
      setClientes(asArray<CustomerRecord>(custs as never))
      setCategoriasReceita(
        asArray<Record<string, unknown>>(cats as never).map((c) => ({
          id: String(c.id ?? ''),
          name: String(c.name ?? ''),
        })),
      )
      setErro('')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao carregar dados.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  return { produtos, clientes, categoriasReceita, loading, erro, reload }
}
