import { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { reportClientError, shortStack } from '@/lib/report-client-error'

type Props = { children: ReactNode }
type State = { error: Error | null }

/**
 * ErrorBoundary LOCAL da seção fiscal do cadastro de serviço: se
 * ServicoFiscalSections/ServicoDadosFiscais crashar, o aviso fica INLINE
 * (texto monoespaçado, selecionável) e o RESTO do formulário segue aberto —
 * nada de derrubar a página inteira nem perder o que o usuário digitou.
 *
 * O erro também é reportado ao backend (mesma rota do ErrorBoundary global,
 * prefixo CLIENT_ERROR nos logs do servidor) para diagnóstico.
 *
 * NÃO reseta automaticamente: o crash do fiscal é determinístico no estado
 * corrente — remontar sem mudar nada só gastaria o ciclo de render. O
 * "Tentar novamente" fica na mão do usuário (o pai remonta ao trocar de aba
 * ou reabrir o modal).
 */
export default class FiscalErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro na seção fiscal do serviço:', error, info.componentStack)
    reportClientError(error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    const name = this.state.error?.name || 'Error'
    const message = this.state.error?.message || 'Erro inesperado (sem mensagem)'
    const stack = shortStack(this.state.error?.stack)

    return (
      <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-2">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
          <p className="text-sm font-medium text-[#024756]">Erro nos dados fiscais: {message}</p>
        </div>
        <p className="text-xs text-muted-foreground">
          O restante do formulário continua editável e nada do que você digitou foi perdido. Copie
          os detalhes abaixo para o suporte se o problema persistir.
        </p>
        <pre
          tabIndex={0}
          aria-label="Detalhes do erro nos dados fiscais, selecione e copie com Ctrl+C"
          className="max-h-40 overflow-auto rounded-md bg-[#024756]/95 p-3 font-mono text-[11px] leading-relaxed text-white whitespace-pre-wrap break-words select-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          {`${name}: ${message}\n${stack}`}
        </pre>
      </div>
    )
  }
}
