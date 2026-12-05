// Opções do "Código indicador de operação" (cIndOp) — IBS/CBS da NFS-e,
// conforme a tabela oficial da Receita Federal (calculadora RTC v1.7.3 /
// Anexo VIII NFS-e). Formato do rótulo igual ao da referência Conta Azul:
// '100301 - Demais serviços, em operações onerosas | Local do domicílio
// principal do adquirente (3)'. Valor salvo em products.fiscal_operation_indicator
// (migration 0056) é o código de 6 dígitos.
//
// Lista curada: as situações mais usuais na emissão de serviços. O campo
// continua sendo texto no banco — um valor salvo fora da lista volta na
// edição como opção extra (ver opIndicatorOptions()).

export type CindopOption = { code: string; label: string }

const CINDOP_BASE: CindopOption[] = [
  {
    code: '100301',
    label:
      '100301 - Demais serviços, em operações onerosas | Local do domicílio principal do adquirente (3)',
  },
  {
    code: '100302',
    label:
      '100302 - Demais serviços, em operações onerosas | Local do domicílio principal do destinatário (4)',
  },
  {
    code: '100401',
    label:
      '100401 - Demais serviços, em operações não onerosas | Local do domicílio principal do destinatário',
  },
  {
    code: '100101',
    label:
      '100101 - Cessão de espaço para serviços publicitários, onerosa | Domicílio principal do adquirente',
  },
  {
    code: '100201',
    label:
      '100201 - Cessão de espaço para serviços publicitários, não onerosa | Domicílio principal do destinatário',
  },
  {
    code: '020101',
    label:
      '020101 - Operação com bem imóvel/imaterial relacionada a bem imóvel | Localidade do imóvel',
  },
  {
    code: '020201',
    label: '020201 - Serviço prestado fisicamente sobre bem imóvel | Localidade do imóvel',
  },
  {
    code: '020301',
    label: '020301 - Administração e intermediação de bem imóvel | Localidade do imóvel',
  },
  {
    code: '030101',
    label: '030101 - Serviço presencial a pessoa física | Estabelecimento do fornecedor',
  },
  {
    code: '030102',
    label:
      '030102 - Serviço presencial a pessoa física, local diverso | Local da prestação do serviço',
  },
  {
    code: '050101',
    label:
      '050101 - Serviço prestado fisicamente sobre bem móvel material | Estabelecimento do fornecedor',
  },
  {
    code: '050102',
    label:
      '050102 - Serviço sobre bem móvel material, local diverso | Local da prestação do serviço',
  },
  {
    code: '040101',
    label: '040101 - Feiras, exposições, congressos e congêneres | Local do evento',
  },
  {
    code: '050201',
    label: '050201 - Serviços portuários | Local do porto',
  },
  {
    code: '060101',
    label: '060101 - Transporte de passageiros | Local de início do transporte',
  },
  {
    code: '070101',
    label: '070101 - Transporte de carga | Endereço fornecido para entrega do bem',
  },
  {
    code: '070102',
    label: '070102 - Transporte de carga | Local da retirada do bem',
  },
  {
    code: '080101',
    label: '080101 - Exploração de via | Extensão da via explorada, proporcional por ente',
  },
  {
    code: '100501',
    label: '100501 - Demais bens, em operações onerosas | Domicílio principal do adquirente',
  },
  {
    code: '100601',
    label: '100601 - Demais bens, em operações não onerosas | Domicílio principal do destinatário',
  },
]

/** Opções do select; um valor salvo fora da lista entra como opção extra. */
export const opIndicatorOptions = (saved?: string): CindopOption[] => {
  const value = String(saved || '').trim()
  const list = [...CINDOP_BASE]
  if (value && !list.some((o) => o.code === value)) {
    list.unshift({ code: value, label: value })
  }
  return list
}

/** Rótulo do código salvo ('100301 - ...'), ou o código puro se desconhecido. */
export const opIndicatorLabelOf = (saved?: string): string => {
  const value = String(saved || '').trim()
  if (!value) return ''
  return CINDOP_BASE.find((o) => o.code === value)?.label ?? value
}

// Natureza de operação do serviço (referência Conta Azul: 'Operação
// tributável'). Valor salvo em products.fiscal_operation_nature (0054).
export type NaturezaOption = { value: string }

const NATUREZA_BASE: NaturezaOption[] = [
  { value: 'Operação tributável' },
  { value: 'Não incidência' },
  { value: 'Isenção' },
  { value: 'Imunidade' },
  { value: 'Exportação' },
  { value: 'Suspensão judicial' },
  { value: 'Suspensão no cumprimento de requisitos' },
]

/** Opções do select de natureza; valor salvo fora da lista entra como extra. */
export const naturezaOptions = (saved?: string): NaturezaOption[] => {
  const value = String(saved || '').trim()
  const list = [...NATUREZA_BASE]
  if (value && !list.some((o) => o.value === value)) {
    list.unshift({ value })
  }
  return list
}
