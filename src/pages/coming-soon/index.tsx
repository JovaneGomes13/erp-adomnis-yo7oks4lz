import { FileText, FileSignature, ClipboardList, Search } from 'lucide-react'
import { ComingSoonPage } from '@/components/shared/ComingSoonPage'

export function OrcamentosPage() {
  return (
    <ComingSoonPage
      title="Orçamentos"
      description="Aqui você poderá criar orçamentos de serviços, convertê-los em vendas e acompanhar seu status. Este módulo ainda será desenvolvido."
      icon={FileText}
      iconColor="violet"
    />
  )
}

export function ContratosPage() {
  return (
    <ComingSoonPage
      title="Contratos"
      description="Gestão de contratos de prestação de serviços com recorrência e vínculo com cobranças. Este módulo ainda será desenvolvido."
      icon={FileSignature}
      iconColor="slate"
    />
  )
}

export function OrdensServicoPage() {
  return (
    <ComingSoonPage
      title="Ordens de serviço"
      description="Abertura e acompanhamento de ordens de serviço, com execução e faturamento. Este módulo ainda será desenvolvido."
      icon={ClipboardList}
      iconColor="cyan"
    />
  )
}

export function ConsultaSerasaPage() {
  return (
    <ComingSoonPage
      title="Consulta Serasa"
      description="Consulta de score e histórico de crédito de clientes e fornecedores diretamente na base do Serasa."
      icon={Search}
      iconColor="blue"
      externalNotice="Integração externa: a consulta ao Serasa depende de credenciamento e credenciais próprias, que não estão disponíveis nesta plataforma. Quando o acesso for liberado, este módulo poderá ser ativado."
    />
  )
}
