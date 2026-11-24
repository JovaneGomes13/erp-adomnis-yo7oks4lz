import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'
import type { CompanyInfo } from '@/hooks/use-auth'

/**
 * MULTI-EMPRESA — dados da empresa do usuário (coleção companies).
 * A API só permite ler/escrever a própria empresa (rules checam
 * @request.auth.company), então estas funções são seguras por natureza.
 */

const toInfo = (r: any): CompanyInfo => ({
  id: r.id,
  name: r.name || '',
  cnpj: r.cnpj || '',
  email: r.email || undefined,
  phone: r.phone || undefined,
  endereco: r.endereco || undefined,
  im: r.im || undefined,
})

export const getMyCompany = async (): Promise<CompanyInfo | null> => {
  try {
    const cid = pb.authStore.record?.company
    if (!cid || typeof cid !== 'string') return null
    return toInfo(await pb.collection('companies').getOne(cid))
  } catch (e) {
    console.error('Falha ao carregar a empresa do usuário', e)
    return null
  }
}

export const updateMyCompany = async (id: string, data: Partial<CompanyInfo>) => {
  const r = await pb.collection('companies').update(id, {
    name: data.name,
    cnpj: data.cnpj,
    email: data.email ?? '',
    phone: data.phone ?? '',
    endereco: data.endereco ?? '',
    im: data.im ?? '',
  })
  return toInfo(r)
}
