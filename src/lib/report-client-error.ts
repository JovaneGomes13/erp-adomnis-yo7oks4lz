/**
 * Reporte fire-and-forget de erros do client para o backend.
 *
 * 1º POST {base}/backend/v1/client-errors — AUTENTICADO (header Authorization
 *    com o token da sessão PocketBase; rota com $apis.requireAuth() no hook,
 *    prefixo /backend/v1/ obrigatório para rotas custom nesta plataforma).
 *    Se o servidor recusar o token (401/403 — sessão expirada, token antigo
 *    após troca de senha), cai para a rota pública:
 * 2º POST {base}/backend/v1/log-client-error — pública, sem auth.
 *
 * O hook do PocketBase loga com prefixo "CLIENT_ERROR" nos logs do servidor.
 * Nunca bloqueia a UI nem lança: fetch com catch silencioso.
 *
 * BASE sempre ABSOLUTA: VITE_POCKETBASE_URL pode vir relativa/vazia no preview,
 * e `new URL('/backend/v1/...', baseRelativo)` resolu contra a origem errada
 * (causa histórica do reporte nunca chegar aos logs do servidor).
 */
import pb from '@/lib/pocketbase/client'

const MAX_STACK_LINES = 10
const AUTH_LOG_PATH = '/backend/v1/client-errors'
const PUBLIC_LOG_PATH = '/backend/v1/log-client-error'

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

    const post = (url: string, withAuth: boolean) =>
      fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(withAuth ? { Authorization: authHeader() } : {}),
        },
        body: JSON.stringify(payload),
        keepalive: true,
      })

    /**
     * Tenta a rota AUTENTICADA; só se recusar (401/403 — token recusado, ou
     * 404/405 — hook ainda não deployado) cai para a rota pública, que
     * garante que o stack chegue aos logs de todo jeito. Qualquer falha de
     * rede é silenciosa.
     */
    const tryAuth = async (): Promise<boolean> => {
      try {
        const r1 = await post(backendBase() + AUTH_LOG_PATH, true)
        if (r1.ok) return true
        if (r1.status !== 404 && r1.status !== 405 && r1.status !== 401 && r1.status !== 403)
          return true
      } catch {
        /* rede/recusa — cai para a rota pública */
      }
      return false
    }

    void tryAuth()
      .then(async (ok) => {
        if (ok) return
        try {
          await post(backendBase() + PUBLIC_LOG_PATH, false)
        } catch {
          /* silencioso por design */
        }
      })
      .catch(() => {})
  } catch {
    /* idem — instrumentação de diagnóstico jamais pode derrubar a UI */
  }
}

/** Header Authorization da sessão PocketBase atual (ou string vazia). */
function authHeader(): string {
  try {
    const token = pb.authStore.token
    return token ? `Bearer ${token}` : ''
  } catch {
    return ''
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
