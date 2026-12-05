import { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { reportClientError, shortStack } from '@/lib/report-client-error'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
  count: number
}

const MAX_RESETS = 3

/**
 * ErrorBoundary global: uma tela quebrada (ex.: data inválida em filtro)
 * mostra a tela de erro em vez de apagar o app inteiro (tela branca sem volta).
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
 *
 * Diagnóstico: o erro também é reportado ao backend — POST autenticado em
 * /backend/v1/client-errors (hook pocketbase/hooks/log_client_error.pb.js,
 * middleware $apis.requireAuth()), caindo para a rota pública
 * /backend/v1/log-client-error se a sessão/token for recusado — e aparece
 * nos logs do servidor com o prefixo "CLIENT_ERROR". A tela de erro exibe
 * mensagem, nome e stack em texto monoespaçado ABERTO e SELECIONÁVEL, para o
 * usuário copiar/tirar print sem precisar abrir o console.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null, count: 0 }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro renderizando a tela:', error, info.componentStack)
    // Fire-and-forget: o erro chega aos logs do servidor com prefixo CLIENT_ERROR
    reportClientError(error, info.componentStack)
  }

  /** Guarda contra re-agendamento duplo dentro do mesmo ciclo de render. */
  private resetQueued = false

  render() {
    if (!this.state.hasError) return this.props.children
    // Tenta re-montar até MAX_RESETS vezes antes de desistir — evita que
    // um crash transitório derrube a rota inteira para o usuário. A re-montagem
    // é AGENDADA (queueMicrotask pós-commit), nunca setState durante o render:
    // chamar setState aqui derrubava o próprio React no caminho do erro ("Cannot
    // update a component while rendering a different component") e apagava
    // o erro real do console — a rota ficava presa na boundary.
    if (this.state.count < MAX_RESETS && !this.resetQueued) {
      this.resetQueued = true
      this.queueReset()
    }
    return <ErrorScreen error={this.state.error} onReload={() => window.location.reload()} />
  }

  private queueReset() {
    // Encaixa a re-montagem no pós-commit: cada children remontado é o mesmo
    // elemento, o React reconcilia em vez de recarregar a página.
    queueMicrotask(() => {
      this.resetQueued = false
      this.setState({ hasError: false, error: null, count: this.state.count + 1 })
    })
  }
}

function ErrorScreen({ error, onReload }: { error: Error | null; onReload: () => void }) {
  const name = error?.name || 'Error'
  const message = error?.message || 'Erro inesperado (sem mensagem)'
  const stack = shortStack(error?.stack)

  return (
    <div
      role="alert"
      className="flex min-h-[60vh] flex-col items-start justify-center gap-4 p-4 md:p-8"
    >
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-10 w-10 shrink-0 text-amber-500" aria-hidden="true" />
        <div>
          <h1 className="text-lg font-bold text-[#024756]">Algo deu errado nesta tela</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Detalhes técnicos abaixo — copie ou tire um print para o suporte.
          </p>
        </div>
      </div>

      <div className="w-full max-w-3xl rounded-lg border border-amber-300 bg-amber-50 p-4 text-left">
        <dl className="space-y-2 text-sm">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
            <dt className="font-semibold text-[#024756] sm:w-24 sm:shrink-0">Erro:</dt>
            <dd className="font-mono text-xs break-words select-text">{name}</dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
            <dt className="font-semibold text-[#024756] sm:w-24 sm:shrink-0">Mensagem:</dt>
            <dd className="font-mono text-xs break-words select-text">{message}</dd>
          </div>
        </dl>

        <div className="mt-3">
          <p className="mb-1 text-sm font-semibold text-[#024756]">
            Stack (10 primeiras linhas) — selecione e copie:
          </p>
          <pre
            tabIndex={0}
            aria-label="Stack do erro, selecione e copie com Ctrl+C"
            className="max-h-64 overflow-auto rounded-md bg-[#024756]/95 p-3 font-mono text-[11px] leading-relaxed text-white whitespace-pre-wrap break-words select-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            {stack}
          </pre>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void copyError(name, message, stack)}>
            Copiar detalhes
          </Button>
          <Button size="sm" onClick={onReload}>
            Recarregar
          </Button>
        </div>
      </div>
    </div>
  )
}

async function copyError(name: string, message: string, stack: string) {
  const text = `Erro: ${name}\nMensagem: ${message}\nStack:\n${stack}`
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Clipboard pode ser negado (http/permissão) — seleção manual segue possível
    console.info('Copie manualmente o texto da tela de erro.')
  }
}
