import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'

export type ProductRecord = {
  id: string
  user_id: string
  name: string
  sku: string
  price: number
  description: string
  stock: number
  ncm: string
  cost_price: number
  unit_of_measure: string
  status: 'Ativo' | 'Inativo'
  item_kind?: 'produto' | 'servico'
  created: string
  updated: string
}

export const getProducts = () =>
  pb.collection('products').getFullList<ProductRecord>({
    sort: '-created',
    filter: withCompanyFilter(),
  })

export const createProduct = async (data: Partial<ProductRecord>) => {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  return pb.collection('products').create<ProductRecord>({
    ...withCompany(data as Record<string, any>),
    user_id,
  })
}

export const updateProduct = (id: string, data: Partial<ProductRecord>) =>
  pb.collection('products').update<ProductRecord>(id, data)

export const deleteProduct = (id: string) => pb.collection('products').delete(id)

export type SellerRecord = {
  id: string
  user_id: string
  name: string
  email: string
  phone: string
  commission_percentage: number
  created: string
  updated: string
}

export const getSellers = () =>
  pb.collection('sellers').getFullList<SellerRecord>({
    sort: '-created',
    filter: withCompanyFilter(),
  })

export const createSeller = async (data: Partial<SellerRecord>) => {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  return pb.collection('sellers').create<SellerRecord>({
    ...withCompany(data as Record<string, any>),
    user_id,
  })
}

export const updateSeller = (id: string, data: Partial<SellerRecord>) =>
  pb.collection('sellers').update<SellerRecord>(id, data)

export const deleteSeller = (id: string) => pb.collection('sellers').delete(id)
