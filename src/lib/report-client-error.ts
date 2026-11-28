/**
 * Reporte fire-and-forget de erros do client para o backend.
 *
 * POST {base}/backend/v1/log-client-error
 * O hook do PocketBase loga com prefixo "CLIENT_ERROR" nos logs do servidor.
 * Nunca bloqueia a UI nem lança: fetch com catch silencioso.
 *
 * BASE sempre ABSOLUTA: VITE_POCKETBASE_URL pode vir relativa/vazia no preview,
 * e `new URL('/backend/v1/...', baseRelativo)` resolu contra a origem errada
 * (causa histórica do reporte nunca chegar aos logs do servidor).
 */

const MAX_STACK_LINES = 10
const LOG_PATH = '/backend/v1/log-client-error'

/** Origem absoluta do backend PocketBase; cai para a própria origem da página. */
function backendBase(): string {
  if (typeof window === 'undefined') return ''
  const base = import.meta.env.VITE_POCKETBASE_URL as string | undefined
  if (base) {
    try {
      const u = new URL(base, window.location.origin)
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.origin
    } catch {
      /* base malformada — usa a origem da página */
    }
  }
  return window.location.origin
}

/** Envia o erro ao backend; falhas de rede são silenciosas por design. */
export function reportClientError(error: unknown, componentStack?: string) {
  try {
    if (typeof window === 'undefined') return

    const err = error instanceof Error ? error : new Error(String(error ?? 'Erro desconhecido'))
    const stackParts = [err.stack || '', componentStack || '']
      .filter(Boolean)
      .join('\n--- React component stack ---\n')
    const stack = stackParts.split('\n').slice(0, MAX_STACK_LINES).join('\n')

    const route = window.location.pathname + window.location.search

    const payload = {
      message: err.message || 'Erro sem mensagem',
      name: err.name || 'Error',
      stack,
      route,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      ts: new Date().toISOString(),
    }

    const post = (url: string) =>
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      })

    // Tenta {base}{path}; se a rota não existir nesse prefixo (404), tenta
    // {base}/api{path} — cobre as duas montagens de rotas custom do PocketBase.
    void post(backendBase() + LOG_PATH)
      .then((res) => {
        if (res.status === 404 || res.status === 405) {
          return post(backendBase() + '/api' + LOG_PATH).catch(() => {})
        }
        return undefined
      })
      .catch(() => {})
  } catch {
    /* idem — instrumentação de diagnóstico jamais pode derrubar a UI */
  }
}

/** Stack truncado para exibição na tela de erro (10 primeiras linhas). */
export function shortStack(stack: string | undefined, maxLines = MAX_STACK_LINES): string {
  if (!stack) return '(sem stack disponível)'
  const lines = stack.split('\n').filter((l) => l.trim().length > 0)
  const cut = lines.slice(0, maxLines)
  return (
    cut.join('\n') +
    (lines.length > maxLines ? `\n… (${lines.length - maxLines} linhas a mais)` : '')
  )
}
