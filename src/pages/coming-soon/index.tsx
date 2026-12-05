import {
  FileText,
  Wrench,
  Search,
  ClipboardList,
  FileSignature,
  type LucideIcon,
} from 'lucide-react'
import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

type StaticPageConfig = {
  title: string
  description: string
  icon: LucideIcon
  iconColor?: 'violet' | 'slate' | 'cyan' | 'blue'
  externalNotice?: string
}

function makeStaticPage(config: StaticPageConfig) {
  return function StaticCadastroPage() {
    return <ComingSoonPage {...config} />
  }
}

export const OrcamentosPage = makeStaticPage({
  title: 'Orçamentos',
  description:
    'Emissão e acompanhamento de orçamentos para clientes (produtos e serviços). Este módulo ainda será desenvolvido.',
  icon: ClipboardList,
  iconColor: 'slate',
})

export const ContratosPage = makeStaticPage({
  title: 'Contratos',
  description:
    'Gestão de contratos recorrentes e seus ciclos de faturamento. Este módulo ainda será desenvolvido.',
  icon: FileSignature,
  iconColor: 'violet',
})

export const OrdensServicoPage = makeStaticPage({
  title: 'Ordens de serviço',
  description:
    'Abertura e acompanhamento de ordens de serviço vinculadas a clientes e técnicos. Este módulo ainda será desenvolvido.',
  icon: Wrench,
  iconColor: 'cyan',
})

export const TransportadorasPage = makeStaticPage({
  title: 'Transportadoras',
  description:
    'Cadastro de transportadoras para vinculação a vendas e notas fiscais de produtos. Este módulo ainda será desenvolvido.',
  icon: FileText,
  iconColor: 'slate',
})

export const ConsultaSerasaPage = makeStaticPage({
  title: 'Consulta Serasa',
  description:
    'Consulta de score e histórico de crédito de clientes e fornecedores diretamente na base do Serasa.',
  icon: Search,
  iconColor: 'blue',
  externalNotice:
    'Integração externa: a consulta ao Serasa depende de credenciamento e credenciais próprias, que não estão disponíveis nesta plataforma. Quando o acesso for liberado, este módulo poderá ser ativado.',
})
