import { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

/**
 * ErrorBoundary global: uma tela quebrada (ex.: data inválida em filtro)
 * mostra mensagem e botão "Recarregar" em vez de apagar o app inteiro
 * (tela branca sem volta).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Erro inesperado' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro renderizando a tela:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-500" aria-hidden="true" />
        <div>
          <h1 className="text-lg font-bold text-[#024756]">Algo deu errado nesta tela</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">{this.state.message}</p>
        </div>
        <Button onClick={() => window.location.reload()}>Recarregar</Button>
      </div>
    )
  }
}
