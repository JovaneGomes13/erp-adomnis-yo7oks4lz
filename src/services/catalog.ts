import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany, getUserCompanyId } from '@/lib/company'
import { getMyCompany } from '@/services/companies'
import { getNfseEmitter } from '@/services/nfse'

/** Uma linha de "Impostos municipais": ISS devido em um município. */
export type ServicoIssCidade = {
  city: string
  rate: number
  retained: boolean
  responsible: 'Prestador' | 'Tomador'
}

/** Dados fiscais do SERVIÇO (item_kind = 'servico') — campos 0054 de products. */
export type ServicoFiscalData = {
  use_company_cnae: boolean
  cnae: string
  operation_nature: string
  service_code_municipal: string
  nbs_code: string
  complementary_municipal_code: string
  municipal_benefit_id: string
  operation_indicator: string
  lc116_code: string
  ibs_cbs_operation_code: string
  simples_activity_code: string
  tax_classification: string
  iss_cities: ServicoIssCidade[]
}

export const emptyServicoFiscal = (): ServicoFiscalData => ({
  use_company_cnae: false,
  cnae: '',
  operation_nature: '',
  service_code_municipal: '',
  nbs_code: '',
  complementary_municipal_code: '',
  municipal_benefit_id: '',
  operation_indicator: '',
  lc116_code: '',
  ibs_cbs_operation_code: '',
  simples_activity_code: '',
  tax_classification: '',
  iss_cities: [],
})

/**
 * Normaliza o fiscal_iss_cities cru do PocketBase (json field vem como bytes
 * interpretados pelo SDK — pode chegar array, string JSON ou null) para
 * ServicoIssCidade[]. null nunca crasheia; valores legados vêm com default.
 */
export const parseIssCities = (raw: any): ServicoIssCidade[] => {
  let rows: any = raw
  if (typeof rows === 'string') {
    try {
      rows = JSON.parse(rows)
    } catch {
      rows = []
    }
  }
  if (!Array.isArray(rows)) return []
  return rows.map((r) => ({
    city: String(r?.city ?? ''),
    rate: Number(r?.rate) || 0,
    retained: Boolean(r?.retained),
    responsible: r?.responsible === 'Tomador' ? 'Tomador' : 'Prestador',
  }))
}

/**
 * Guarda null-safe (padrão anti-crash do ERP): devolve SEMPRE um
 * ServicoFiscalData completo a partir de qualquer entrada (undefined/null/
 * objeto parcial/record cru do PocketBase) — sem lançar. É a função que os
 * modais e ServicoFiscalSections usam antes de renderizar/editar o fiscal.
 */
export const safeServicoFiscal = (fiscal?: ServicoFiscalData | null): ServicoFiscalData => {
  if (!fiscal || typeof fiscal !== 'object') return emptyServicoFiscal()
  return {
    ...emptyServicoFiscal(),
    ...(fiscal as ServicoFiscalData),
    // iss_cities SEMPRE array: json do PocketBase pode vir string/null/array.
    iss_cities: Array.isArray((fiscal as any).iss_cities)
      ? (fiscal.iss_cities as ServicoIssCidade[])
      : parseIssCities((fiscal as any).fiscal_iss_cities ?? (fiscal as any).iss_cities),
  }
}

/** Lê os dados fiscais de um registro de serviço (products, item_kind=servico). */
export const servicoFiscalOf = (record: any): ServicoFiscalData => ({
  use_company_cnae: Boolean(record?.fiscal_use_company_cnae),
  cnae: String(record?.fiscal_cnae || ''),
  operation_nature: String(record?.fiscal_operation_nature || ''),
  service_code_municipal: String(record?.fiscal_service_code_municipal || ''),
  nbs_code: String(record?.fiscal_nbs_code || ''),
  complementary_municipal_code: String(record?.fiscal_complementary_municipal_code || ''),
  municipal_benefit_id: String(record?.fiscal_municipal_benefit_id || ''),
  operation_indicator: String(record?.fiscal_operation_indicator || ''),
  lc116_code: String(record?.fiscal_lc116_code || ''),
  ibs_cbs_operation_code: String(record?.fiscal_ibs_cbs_operation_code || ''),
  simples_activity_code: String(record?.fiscal_simples_activity_code || ''),
  tax_classification: String(record?.fiscal_tax_classification || ''),
  iss_cities: parseIssCities(record?.fiscal_iss_cities),
})

/** Alias de leitura usado pelos modais de serviço. */
export const fiscalFromService = servicoFiscalOf

/**
 * Payload fiscal a partir do que o modal/página envia: aceita tanto
 * { fiscal: ServicoFiscalData } (NovoProdutoModal) quanto o record cru do
 * PocketBase (clonagem na tela Serviços). null = nada a salvar.
 */
export const fiscalFieldsOfService = (data: any): Record<string, any> | null => {
  if (!data) return null
  if (data.fiscal && typeof data.fiscal === 'object') {
    return fiscalFieldsOf(data.fiscal as ServicoFiscalData)
  }
  if (
    data.fiscal_cnae !== undefined ||
    data.fiscal_lc116_code !== undefined ||
    data.fiscal_iss_cities !== undefined
  ) {
    return fiscalFieldsOf(servicoFiscalOf(data))
  }
  return null
}

/**
 * Payload de products com os campos de 0054. Null-safe por construção:
 * nenhum campo pode chegar null/undefined do PocketBase — todo acesso é
 * String(x || '').trim() / Boolean(x) / ?? [] (padrão anti-crash do ERP).
 */
export const fiscalFieldsOf = (f?: ServicoFiscalData | null) => ({
  fiscal_use_company_cnae: Boolean(f?.use_company_cnae),
  fiscal_cnae: String(f?.cnae || '').trim(),
  fiscal_operation_nature: String(f?.operation_nature || '').trim(),
  fiscal_service_code_municipal: String(f?.service_code_municipal || '').trim(),
  fiscal_nbs_code: String(f?.nbs_code || '').trim(),
  fiscal_complementary_municipal_code: String(f?.complementary_municipal_code || '').trim(),
  fiscal_municipal_benefit_id: String(f?.municipal_benefit_id || '').trim(),
  fiscal_operation_indicator: String(f?.operation_indicator || '').trim(),
  fiscal_lc116_code: String(f?.lc116_code || '').trim(),
  fiscal_ibs_cbs_operation_code: String(f?.ibs_cbs_operation_code || '').trim(),
  fiscal_simples_activity_code: String(f?.simples_activity_code || '').trim(),
  fiscal_tax_classification: String(f?.tax_classification || '').trim(),
  fiscal_iss_cities: Array.isArray(f?.iss_cities) ? f.iss_cities : [],
})

/**
 * CNAE principal + município da empresa logada para o toggle
 * 'Utilizar o CNAE principal — Dados Empresa'. Fonte: emissor NFS-e da
 * empresa (campo cnae, que o usuário mantém em Configurações fiscais) com
 * fallback ao endereço/município da empresa. Falha é silenciosa: o formulário
 * segue editável sem CNAE.
 */
export const getCompanyCnaePrincipal = async (): Promise<{ cnae: string; city: string }> => {
  try {
    const emitter = await getNfseEmitter()
    let cnae = String(emitter?.cnae || '').trim()
    let city = ''
    if (!cnae) {
      const company = await getMyCompany(getUserCompanyId())
      city = String(company?.endereco || '').trim()
    }
    // CNAE pode estar salvo '0000000' ou com máscara; devolve como está.
    return { cnae, city }
  } catch (e) {
    console.error('Falha ao buscar CNAE principal da empresa', e)
    return { cnae: '', city: '' }
  }
}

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
  /** CFOP padrão de venda (4 dígitos), usado pela revisão pré-transmissão da NFe. */
  nfe_cfop?: string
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
