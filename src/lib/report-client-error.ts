/**
 * Reporte fire-and-forget de erros do client para o backend.
 *
 * POST {VITE_POCKETBASE_URL}/backend/v1/log-client-error
 * O hook do PocketBase loga com prefixo "CLIENT_ERROR" nos logs do servidor.
 * Nunca bloqueia a UI nem lança: fetch com catch silencioso.
 */

const MAX_STACK_LINES = 10

/** Envia o erro ao backend; falhas de rede são silenciosas por design. */
export function reportClientError(error: unknown, componentStack?: string) {
  try {
    const base = import.meta.env.VITE_POCKETBASE_URL
    if (!base) return

    const err = error instanceof Error ? error : new Error(String(error ?? 'Erro desconhecido'))
    const stackParts = [err.stack || '', componentStack || '']
      .filter(Boolean)
      .join('\n--- React component stack ---\n')
    const stack = stackParts.split('\n').slice(0, MAX_STACK_LINES).join('\n')

    const route =
      typeof window !== 'undefined' ? window.location.pathname + window.location.search : ''

    const payload = {
      message: err.message || 'Erro sem mensagem',
      name: err.name || 'Error',
      stack,
      route,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      ts: new Date().toISOString(),
    }

    void fetch(new URL('/backend/v1/log-client-error', base).toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      /* fire-and-forget: nunca bloquear a UI por falha de log */
    })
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
