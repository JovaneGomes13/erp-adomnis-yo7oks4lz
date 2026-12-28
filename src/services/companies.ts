import pb from '@/lib/pocketbase/client'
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
  city: r.city || undefined,
  state: r.state || undefined,
  ibge_code: r.ibge_code || undefined,
  neighborhood: r.neighborhood || undefined,
  address_number: r.address_number || undefined,
  zip: r.zip || undefined,
})

/**
 * Resolve o id da empresa do usuário. Aceita tanto string (forma crua da
 * relação) quanto objeto (relação expandida) — evita depender do formato
 * exato em que o PocketBase devolve users.company.
 */
export const resolveCompanyId = (record: any): string | undefined => {
  const raw = record?.company
  if (typeof raw === 'string' && raw) return raw
  if (raw && typeof raw === 'object' && typeof raw.id === 'string') return raw.id
  return undefined
}

export const toCompanyInfo = toInfo

/**
 * Busca a empresa do usuário logado. O id pode vir por parâmetro (auth
 * context, que já passou pelo auto-login) ou é resolvido do authStore.
 *
 * Sem id resolúvel (sessão antiga sem users.company), cai no getList: a regra
 * de list da coleção só devolve @request.auth.company = id (a própria empresa
 * do usuário), então é seguro. Erros NÃO são silenciados em sucesso falso: a
 * tela distingue "carregando" de "sem empresa vinculada".
 */
export const getMyCompany = async (companyId?: string): Promise<CompanyInfo | null> => {
  const cid = companyId || resolveCompanyId(pb.authStore.record)
  try {
    if (cid) return toInfo(await pb.collection('companies').getOne(cid))
    const list = await pb.collection('companies').getList(1, 1)
    return list.items.length > 0 ? toInfo(list.items[0]) : null
  } catch (e: any) {
    console.error(`Falha ao carregar a empresa ${cid ?? '(sem id)'}`, e)
    throw new Error(e?.message || 'Não foi possível carregar a empresa')
  }
}

/**
 * Atualiza a empresa do usuário. Envia apenas os campos definidos —
 * um update parcial (ex.: só telefone) nunca zera os demais dados.
 */
export const updateMyCompany = async (id: string, data: Partial<CompanyInfo>) => {
  const payload: Record<string, string> = {}
  if (data.name !== undefined) payload.name = data.name
  if (data.cnpj !== undefined) payload.cnpj = data.cnpj
  if (data.email !== undefined) payload.email = data.email
  if (data.phone !== undefined) payload.phone = data.phone
  if (data.endereco !== undefined) payload.endereco = data.endereco
  if (data.im !== undefined) payload.im = data.im
  // MUNICÍPIO DO EMITENTE (NFe cMunFG/cMun): city/state/ibge_code gravados na
  // empresa — o hook nfe_transmit_route.pb.js lê companies.city/state como
  // último recurso (0.0.351) e o ibge_code antecipa o código resolvido.
  if (data.city !== undefined) payload.city = data.city
  if (data.state !== undefined) payload.state = data.state
  if (data.ibge_code !== undefined) payload.ibge_code = data.ibge_code
  // ENDEREÇO DO EMITENTE (NFe enderEmit): bairro/número/CEP — migration 0088.
  // zip grava SÓ DÍGITOS (padrão dos clientes: hook NFe faz onlyDigits); a
  // máscara 00000-000 fica na UI (formatCep).
  if (data.neighborhood !== undefined) payload.neighborhood = data.neighborhood
  if (data.address_number !== undefined) payload.address_number = data.address_number
  if (data.zip !== undefined) payload.zip = data.zip
  const r = await pb.collection('companies').update(id, payload)
  return toInfo(r)
}
