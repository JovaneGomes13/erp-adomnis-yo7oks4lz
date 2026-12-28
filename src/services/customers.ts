import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'

export type CustomerRecord = {
  id: string
  user_id: string
  document: string
  name: string
  email: string
  phone: string
  zip_code: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  /** Código IBGE do município (7 dígitos) — usado pela NFe no cMun do destinatário. */
  ibge_code?: string
  status: 'Ativo' | 'Inativo'
  created: string
  updated: string
}

export const getCustomers = () =>
  pb.collection('customers').getFullList<CustomerRecord>({
    sort: '-created',
    filter: withCompanyFilter(),
  })

export const createCustomer = async (data: Partial<CustomerRecord>) => {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Usuário não autenticado')
  return pb.collection('customers').create<CustomerRecord>({
    ...withCompany(data as Record<string, any>),
    user_id,
  })
}

export const updateCustomer = (id: string, data: Partial<CustomerRecord>) =>
  pb.collection('customers').update<CustomerRecord>(id, data)

export const deleteCustomer = (id: string) => pb.collection('customers').delete(id)
