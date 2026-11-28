/**
 * Rota de log de erros do cliente (diagnóstico).
 *
 * POST /backend/v1/log-client-error
 * Body: { message, stack, route, userAgent }
 *
 * NÃO escreve em nenhuma coleção — apenas loga com prefixo "CLIENT_ERROR"
 * para que o erro apareça nos logs do servidor (visíveis pela plataforma).
 * Rota pública de propósito: é justamente quando a sessão/auth está quebrada
 * que o erro precisa chegar até nós. Payload é limitado a 8 KB para não
 * virar vetor de abuso.
 */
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
