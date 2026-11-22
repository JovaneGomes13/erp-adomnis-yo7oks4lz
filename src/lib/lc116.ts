// Catálogo de códigos de serviço da LC 116/2003 — lista anexa da lei, conforme
// a tabela publicada pelo SPED/RFB. Somente os códigos mais usados; o usuário
// escolhe da lista, não digita livremente.

export type Lc116Service = { code: string; description: string }

export const LC116_SERVICES: Lc116Service[] = [
  { code: '1.01', description: 'Análise e desenvolvimento de sistemas' },
  { code: '1.03', description: 'Processamento de dados e congêneres' },
  {
    code: '1.05',
    description: 'Licenciamento ou cessão de direito de uso de programas de computação',
  },
  {
    code: '1.07',
    description: 'Suporte técnico em informática, inclusive instalação, configuração e manutenção',
  },
  {
    code: '1.08',
    description: 'Planejamento, confecção, manutenção e atualização de páginas eletrônicas',
  },
  { code: '2.01', description: 'Serviços de pesquisas e desenvolvimento de qualquer natureza' },
  { code: '3.02', description: 'Cessão de direito de uso de marcas e de sinais de propaganda' },
  { code: '4.01', description: 'Medicina e biomedicina' },
  { code: '6.01', description: 'Barbearia, cabeleireiros, manicuros, pedicuros e congêneres' },
  {
    code: '7.01',
    description: 'Engenharia, agronomia, agrimensura, arquitetura, geologia, urbanismo, paisagismo',
  },
  {
    code: '7.02',
    description:
      'Execução de obras de construção civil, hidráulica ou elétrica e outras obras semelhantes',
  },
  {
    code: '7.05',
    description:
      'Reparação, conservação e reforma de edifícios, estradas, pontes, portos e congêneres',
  },
  {
    code: '7.09',
    description:
      'Varrição, coleta, remoção, tratamento, reciclagem e destinação final de lixo e resíduos',
  },
  {
    code: '7.10',
    description:
      'Limpeza, manutenção e conservação de vias, imóveis, chaminés, piscinas, parques e jardins',
  },
  { code: '7.16', description: 'Florestamento, reflorestamento, semeadura, adubação e congêneres' },
  {
    code: '8.02',
    description:
      'Instrução, treinamento, orientação pedagógica e educacional, avaliação de conhecimentos',
  },
  { code: '9.01', description: 'Hospedagem de qualquer natureza em hotéis e congêneres' },
  {
    code: '10.05',
    description: 'Agenciamento, corretagem ou intermediação de bens móveis ou imóveis',
  },
  { code: '11.02', description: 'Vigilância, segurança ou monitoramento de bens e pessoas' },
  {
    code: '14.01',
    description:
      'Lubrificação, limpeza, revisão, conserto e manutenção de máquinas, veículos e equipamentos',
  },
  {
    code: '17.01',
    description:
      'Assessoria ou consultoria de qualquer natureza, análise e fornecimento de dados e informações',
  },
  {
    code: '17.06',
    description:
      'Propaganda e publicidade, inclusive promoção de vendas e planejamento de campanhas',
  },
  { code: '17.14', description: 'Advocacia' },
  { code: '17.19', description: 'Contabilidade, inclusive serviços técnicos e auxiliares' },
  {
    code: '17.24',
    description: 'Apresentação de palestras, conferências, seminários e congêneres',
  },
]

// Exigibilidade do ISS — Padrão Nacional NFS-e (NT 007 / CGNFS-e)
export type Exigibilidade = { code: string; label: string }
export const EXIGIBILIDADE_ISS: Exigibilidade[] = [
  { code: '1', label: 'Exigível' },
  { code: '2', label: 'Não incidência' },
  { code: '3', label: 'Isenção' },
  { code: '4', label: 'Exportação' },
  { code: '5', label: 'Imunidade' },
  { code: '6', label: 'Suspensão judicial' },
  { code: '8', label: 'Suspensão no cumprimento de requisitos' },
]

// Natureza da operação — Padrão Nacional NFS-e
export type NaturezaOperacao = { code: string; label: string }
export const NATUREZA_OPERACAO: NaturezaOperacao[] = [
  { code: '1', label: 'Tributação no município' },
  { code: '2', label: 'Tributação no município, com ISS retido pelo tomador' },
  { code: '3', label: 'Isenção / não incidência' },
  { code: '4', label: 'Imune' },
  { code: '5', label: 'Exportação' },
  { code: '6', label: 'Imunidade' },
]
