// Tabela de correspondência CNAE → LC 116 → código municipal (padrão
// nacional) → NBS, usada para SUGERIR os códigos seguintes quando o usuário
// escolhe o CNAE principal do serviço (comportamento do Conta Azul). Qualquer
// sugestão pode ser sobrescrita campo a campo — nada aqui é obrigatório.
//
// Formato dos códigos (padrão nacional NFS-e):
//  - lc116: '17.19' (item da lista anexa da Lei Complementar 116/2003)
//  - municipal: '171901' (código de serviço municipal, LC + sequência)
//  - nbs: '1.1302.21.00' (Nomenclatura Brasileira de Serviços, seção 1)
//
// O usuário pode ter outra correspondência na prefeitura dele: os campos
// continuam editáveis e a edição de um campo não mexe nos outros.

export type CnaeServicoEntry = {
  /** CNAE sem máscara (só dígitos), ex.: '69206001' para 6920-6/01. */
  cnae: string
  /** Rótulo completo exibido no combo: '6920-6/01 - Atividades de contabilidade'. */
  label: string
  lc116: string
  municipal: string
  nbs: string
}

export type CnaeServicoSuggestion = {
  cnae: string
  label: string
  lc116: string
  municipal: string
  nbs: string
}

// CNAEs de serviços mais comuns nos clientes do ERP (contabilidade, TI,
// consultoria, medicina, engenharia, educação, advocacia, etc.).
export const CNAE_SERVICOS: CnaeServicoEntry[] = [
  {
    cnae: '69206001',
    label: '6920-6/01 - Atividades de contabilidade',
    lc116: '17.19',
    municipal: '171901',
    nbs: '1.1302.21.00',
  },
  {
    cnae: '69206002',
    label: '6920-6/02 - Atividades de cobrança e informações cadastrais',
    lc116: '17.19',
    municipal: '171901',
    nbs: '1.1302.21.00',
  },
  {
    cnae: '6911701',
    label: '6911-7/01 - Serviços advocatícios',
    lc116: '17.14',
    municipal: '171401',
    nbs: '1.1302.20.00',
  },
  {
    cnae: '6201501',
    label: '6201-5/01 - Desenvolvimento de programas de computador sob encomenda',
    lc116: '1.01',
    municipal: '10101',
    nbs: '1.1301.01.00',
  },
  {
    cnae: '6202300',
    label: '6202-3/00 - Desenvolvimento e licenciamento de programas customizáveis',
    lc116: '1.05',
    municipal: '10501',
    nbs: '1.1301.10.00',
  },
  {
    cnae: '6204000',
    label: '6204-0/00 - Consultoria em tecnologia da informação',
    lc116: '1.01',
    municipal: '10101',
    nbs: '1.1301.01.00',
  },
  {
    cnae: '6209100',
    label: '6209-1/00 - Suporte técnico, manutenção e outros serviços em TI',
    lc116: '1.07',
    municipal: '10701',
    nbs: '1.1301.17.00',
  },
  {
    cnae: '6311900',
    label: '6311-9/00 - Tratamento de dados, hospedagem na internet e afins',
    lc116: '1.03',
    municipal: '10301',
    nbs: '1.1301.05.00',
  },
  {
    cnae: '6209140',
    label: '6209-1/40 - Suporte técnico em TI (remoto)',
    lc116: '1.07',
    municipal: '10701',
    nbs: '1.1301.17.00',
  },
  {
    cnae: '7020400',
    label: '7020-4/00 - Atividades de consultoria em gestão empresarial',
    lc116: '17.01',
    municipal: '170101',
    nbs: '1.1302.11.00',
  },
  {
    cnae: '7111100',
    label: '7111-1/00 - Atividades de arquitetura e urbanismo',
    lc116: '7.01',
    municipal: '70101',
    nbs: '1.1102.01.00',
  },
  {
    cnae: '7112000',
    label: '7112-0/00 - Atividades de engenharia',
    lc116: '7.01',
    municipal: '70101',
    nbs: '1.1102.01.00',
  },
  {
    cnae: '8610101',
    label: '8610-1/01 - Atividades de atendimento hospitalar',
    lc116: '4.01',
    municipal: '40101',
    nbs: '1.0701.01.00',
  },
  {
    cnae: '8630502',
    label:
      '8630-5/02 - Atividade médica ambulatorial com recursos para realização de procedimentos cirúrgicos',
    lc116: '4.01',
    municipal: '40101',
    nbs: '1.0701.01.00',
  },
  {
    cnae: '8630503',
    label: '8630-5/03 - Atividade médica ambulatorial restrita a consultas',
    lc116: '4.01',
    municipal: '40101',
    nbs: '1.0701.01.00',
  },
  {
    cnae: '8650003',
    label: '8650-0/03 - Atividades de psicologia e psicanálise',
    lc116: '4.07',
    municipal: '40701',
    nbs: '1.0701.04.00',
  },
  {
    cnae: '8650004',
    label: '8650-0/04 - Atividades de fisioterapia',
    lc116: '4.07',
    municipal: '40701',
    nbs: '1.0701.04.00',
  },
  {
    cnae: '8599604',
    label: '8599-6/04 - Treinamento em desenvolvimento profissional e gerencial',
    lc116: '8.02',
    municipal: '80201',
    nbs: '1.0902.01.00',
  },
  {
    cnae: '8592999',
    label: '8592-9/99 - Ensino de arte e cultura não especificado anteriormente',
    lc116: '8.02',
    municipal: '80201',
    nbs: '1.0902.01.00',
  },
  {
    cnae: '8513900',
    label: '8513-9/00 - Ensino fundamental',
    lc116: '8.02',
    municipal: '80201',
    nbs: '1.0902.01.00',
  },
  {
    cnae: '7319002',
    label: '7319-0/02 - Promoção de vendas',
    lc116: '17.06',
    municipal: '170601',
    nbs: '1.1102.01.00',
  },
  {
    cnae: '7311400',
    label: '7311-4/00 - Agências de publicidade',
    lc116: '17.06',
    municipal: '170601',
    nbs: '1.1102.01.00',
  },
  {
    cnae: '6821800',
    label: '6821-8/00 - Gestão e aluguel de imóveis próprios',
    lc116: '10.05',
    municipal: '100501',
    nbs: '1.0102.01.00',
  },
  {
    cnae: '8011101',
    label: '8011-1/01 - Atividades de vigilância e segurança privada',
    lc116: '11.02',
    municipal: '110201',
    nbs: '1.0601.01.00',
  },
  {
    cnae: '8121400',
    label: '8121-4/00 - Limpeza em prédios e domicílios',
    lc116: '7.10',
    municipal: '71001',
    nbs: '1.0502.01.00',
  },
  {
    cnae: '8020002',
    label: '8020-0/02 - Outras atividades de serviços prestados principalmente às empresas',
    lc116: '17.01',
    municipal: '170101',
    nbs: '1.1302.11.00',
  },
  {
    cnae: '9602501',
    label: '9602-5/01 - Cabeleireiros, manicure e pedicure',
    lc116: '6.01',
    municipal: '60101',
    nbs: '1.1302.01.00',
  },
  {
    cnae: '8599605',
    label: '8599-6/05 - Formação de condutores',
    lc116: '8.02',
    municipal: '80201',
    nbs: '1.0902.01.00',
  },
]

/**
 * Normaliza o CNAE digitado/escolhido para a chave da tabela: só dígitos,
 * sem zeros à esquerda — '6920-6/01', '692060/01' e '69206001' batem na
 * mesma entrada.
 */
export const normalizeCnaeKey = (raw: string): string => {
  const digits = String(raw || '').replace(/\D/g, '')
  return digits ? String(Number(digits)) : ''
}

/** Entrada da tabela pelo CNAE (aceita mascarado ou não); null se não houver. */
export const cnaeEntryOf = (raw: string): CnaeServicoEntry | null => {
  const key = normalizeCnaeKey(raw)
  if (!key) return null
  return CNAE_SERVICOS.find((e) => e.cnae === key) ?? null
}

/**
 * Sugestão de { lc116, municipal, nbs } para o CNAE escolhido. null quando o
 * CNAE não está na tabela (o usuário digita os códigos como sempre).
 */
export const suggestForCnae = (
  raw: string,
): { lc116: string; municipal: string; nbs: string } | null => {
  const entry = cnaeEntryOf(raw)
  if (!entry) return null
  return { lc116: entry.lc116, municipal: entry.municipal, nbs: entry.nbs }
}

/** Opções do combo buscável de CNAE principal (rótulo completo). */
export const cnaeOptions = (): { value: string; label: string }[] =>
  CNAE_SERVICOS.map((e) => ({ value: e.cnae, label: e.label }))

/** '6920-6/01 - Atividades de contabilidade' a partir do CNAE salvo. */
export const cnaeLabelOf = (raw: string): string => cnaeEntryOf(raw)?.label ?? String(raw || '')
