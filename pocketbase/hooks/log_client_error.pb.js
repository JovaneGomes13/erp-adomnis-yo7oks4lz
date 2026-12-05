/**
 * Rotas de log de erros do cliente (diagnóstico).
 *
 * POST /backend/v1/client-errors     — AUTENTICADA ($apis.requireAuth)
 * POST /backend/v1/log-client-error  — pública
 *
 * Prefixo /backend/v1/ é OBRIGATÓRIO para rotas custom novas nesta plataforma
 * (o namespace /api/ é reservado do PocketBase).
 * Body: { message, name, stack, route, userAgent, ts }
 *
 * NÃO escrevem em coleção alguma — apenas logam com prefixo "CLIENT_ERROR"
 * para que o erro apareça nos logs do servidor (stream hooks, visível pela
 * plataforma). A rota pública existe porque é justamente quando a sessão/auth
 * está quebrada que o erro precisa chegar até nós. Payload limitado para não
 * virar vetor de abuso.
 *
 * JSVM: todo o código fica inline no corpo dos callbacks (sem declarações
 * top-level referenciadas dentro de callbacks — requisito do deploy).
 */
routerAdd(
  'POST',
  '/backend/v1/client-errors',
  (e) => {
    const body = e.requestInfo().body || {}

    const str = (v, max) => {
      const s = typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v)
      return s.length > max ? s.slice(0, max) : s
    }

    const auth = e.auth
    const who = auth && auth.id ? auth.id + '/' + str(auth.email, 200) : 'sem-auth'

    const message = str(body.message, 2000)
    const stack = str(body.stack, 8000)
    const route = str(body.route, 500)
    const userAgent = str(body.userAgent, 500)
    const ts = str(body.ts, 60)

    if (!message) {
      return e.json(400, { error: 'message é obrigatório' })
    }

    console.log(
      'CLIENT_ERROR | user=' +
        who +
        ' | ts=' +
        (ts || '(sem ts)') +
        ' | route=' +
        (route || '(sem rota)') +
        ' | message=' +
        message +
        ' | stack=' +
        (stack || '(sem stack)') +
        ' | userAgent=' +
        (userAgent || '(sem user agent)'),
    )

    return e.json(200, { ok: true })
  },
  $apis.requireAuth(),
)

routerAdd('POST', '/backend/v1/log-client-error', (e) => {
  const body = e.requestInfo().body || {}

  const str = (v, max) => {
    const s = typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v)
    return s.length > max ? s.slice(0, max) : s
  }

  const message = str(body.message, 2000)
  const stack = str(body.stack, 8000)
  const route = str(body.route, 500)
  const userAgent = str(body.userAgent, 500)

  if (!message) {
    return e.json(400, { error: 'message é obrigatório' })
  }

  console.log(
    'CLIENT_ERROR | route=' +
      (route || '(sem rota)') +
      ' | message=' +
      message +
      ' | stack=' +
      (stack || '(sem stack)') +
      ' | userAgent=' +
      (userAgent || '(sem user agent)'),
  )

  return e.json(200, { ok: true })
})
