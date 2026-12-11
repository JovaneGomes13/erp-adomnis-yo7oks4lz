import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'

/**
 * FORNECEDORES — serviço de cadastro, mesmo padrão de src/services/customers.ts
 * (escopo por empresa do usuário logado via lib/company; PocketBase client
 * importado de lib/pocketbase/client).
 */
export type SupplierRecord = {
  id: string
  user_id: string
  document: string
  name: string
  email: string
  phone: string
  contact_name: string
  zip_code: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  address: string
  notes: string
  status: 'Ativo' | 'Inativo'
  created: string
  updated: string
}

export const emptySupplier: Partial<SupplierRecord> = {
  document: '',
  name: '',
  email: '',
  phone: '',
  contact_name: '',
  zip_code: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  address: '',
  notes: '',
  status: 'Ativo',
}

export const getSuppliers = () =>
  pb.collection('suppliers').getFullList<SupplierRecord>({
    sort: '-created',
    filter: withCompanyFilter(),
  })

export const getSupplier = (id: string) => pb.collection('suppliers').getOne<SupplierRecord>(id)

export const createSupplier = async (data: Partial<SupplierRecord>) => {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  return pb.collection('suppliers').create<SupplierRecord>({
    ...withCompany(data as Record<string, any>),
    user_id,
  })
}

export const updateSupplier = (id: string, data: Partial<SupplierRecord>) =>
  pb.collection('suppliers').update<SupplierRecord>(id, data)

export const deleteSupplier = (id: string) => pb.collection('suppliers').delete(id)
