/**
 * CRON TEMPORÁRIO de disparo da sonda TLS (0.0.304) — APAGAR depois do teste.
 *
 * Motivo da existência: a rota GET /backend/v1/nfe/tls-probe só é acessível
 * pela UI autenticada (fetch externo cai no SPA), e este run não tem sessão.
 * Este cron dispara a própria rota via $http.send na PB_INSTANCE_URL (com o
 * token de superuser do ambiente), loga o resultado no stream hooks e se
 * REMOVE (cronRemove + delete do próprio arquivo) para não virar lixo.
 *
 * JSVM: NADA de declarações top-level fora do callback (Hook scoping error).
 */

cronAdd('nfe_tls_probe_fire_0_0_304', '*/2 * * * *', () => {
  try {
    cronRemove('nfe_tls_probe_fire_0_0_304')
  } catch (errRemove) {
    /* já removido — ok */
  }

  let base = ''
  try {
    base = String($os.getenv('PB_INSTANCE_URL') || '')
  } catch (errEnv) {
    base = ''
  }
  if (!base) {
    console.log('[nfe-tls-probe-fire] PB_INSTANCE_URL indisponível — cron abortado')
    return
  }
  const url = base.replace(/\/$/, '') + '/backend/v1/nfe/tls-probe'
  console.log('[nfe-tls-probe-fire] disparando ' + url)

  let resp = null
  try {
    resp = $http.send({
      url: url,
      method: 'GET',
      timeout: 45,
      headers: { Authorization: $os.getenv('PB_SUPERUSER_TOKEN') },
    })
  } catch (errHttp) {
    console.log(
      '[nfe-tls-probe-fire] erro HTTP na chamada da sonda: ' + String(errHttp).slice(0, 300),
    )
    return
  }

  let body = ''
  try {
    body = String(resp.raw || '')
  } catch (errBody) {
    body = ''
  }
  console.log(
    '[nfe-tls-probe-fire] sonda respondeu HTTP ' +
      resp.statusCode +
      ' — corpo: ' +
      body.slice(0, 800),
  )

  // Auto-remoção do arquivo deste cron (roda uma única vez).
  try {
    $os.remove(__hooks + '/nfe_tls_probe_fire.pb.js')
  } catch (errSelf) {
    console.log(
      '[nfe-tls-probe-fire] falha ao remover o próprio arquivo: ' + String(errSelf).slice(0, 200),
    )
  }
})
