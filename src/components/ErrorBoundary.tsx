import { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
  count: number
}

const MAX_RESETS = 3

/**
 * ErrorBoundary global: uma tela quebrada (ex.: data inválida em filtro)
 * mostra mensagem e botão "Recarregar" em vez de apagar o app inteiro
 * (tela branca sem volta).
 *
 * Ao contrário de um reload simples, tenta RE-MONTAR o children no lugar
 * (reset do estado interno da própria boundary) até MAX_RESETS vezes —
 * isso preserva a rota atual (sem voltar ao início) e evita loop infinito.
 * Só na 4ª falha seguida mostra a tela de erro fixa com "Recarregar".
 *
 * O caso clássico que isso resolve: módulo carregado com export ausente
 * (ex.: `{ pb }` de client.ts) — o erro acontece na 1ª montagem da rota;
 * um reset re-importa/monta e, se o módulo já corrigido está no bundle,
 * a tela abre normalmente.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '', count: 0 }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, message: error?.message || 'Erro inesperado' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro renderizando a tela:', error, info.componentStack)
  }

  /** Guarda contra re-agendamento duplo dentro do mesmo ciclo de render. */
  private resetQueued = false

  render() {
    if (!this.state.hasError) return this.props.children
    // Tenta re-montar até MAX_RESETS vezes antes de desistir — evita que
    // um crash transitório derrube a rota inteira para o usuário. A re-montagem
    // é AGENDADA (useEffect pós-commit), nunca setState durante o render: chamar
    // setState aqui derrubava o próprio React no caminho do erro ("Cannot
    // update a component while rendering a different component") e apagava o
    // erro real do console — a rota ficava presa na boundary.
    if (this.state.count < MAX_RESETS && !this.resetQueued) {
      this.resetQueued = true
      // Encaixa a re-montagem no pós-commit: cada children remontado é o mesmo
      // elemento, o React reconcilia em vez de recarregar a página.
      queueMicrotask(() => {
        this.resetQueued = false
        this.setState({ hasError: false, message: '', count: this.state.count + 1 })
      })
    }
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
