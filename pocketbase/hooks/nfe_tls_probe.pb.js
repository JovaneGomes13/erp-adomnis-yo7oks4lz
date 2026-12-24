/**
 * ROTA TEMPORÁRIA DE DIAGNÓSTICO TLS — GET /backend/v1/nfe/tls-probe
 *
 * Objetivo: descobrir qual nome de campo de $http.send(config) esta build do
 * PocketBase honra para desligar a verificação do certificado do SERVIDOR
 * (erro x509: certificate signed by unknown authority contra a SEFAZ SVRS).
 *
 * Faz uma chamada GET contra https://nfe-homologacao.svrs.rs.gov.br/ para cada
 * nome de campo candidato, sempre SEM tlsClientCert/tlsClientKey (o teste isola
 * só a verificação do certificado do servidor). Baseline sem campo nenhum e
 * uma chamada comparada ao env NFE_TLS_INSECURE completam a série.
 *
 * Público de propósito (diagnóstico): NÃO exige auth. Remover depois.
 * NÃO altera a rota de transmissão NFe nem qualquer outro hook.
 *
 * JSVM/goja: sem top-level (todo o código vive dentro do callback da rota),
 * sem arrow functions (usadas aqui só com cautela — manter function()), sem
 * template literals. $http.send lança em erro TLS — capturado por chamada.
 */
/// <reference path="../_pb_hooks/types.d.ts" />

routerAdd('GET', '/backend/v1/nfe/tls-probe', (e) => {
  const TARGET = 'https://nfe-homologacao.svrs.rs.gov.br/'
  const CANDIDATES = [
    'tlsInsecureSkipVerify',
    'skipTlsVerify',
    'tlsSkipVerify',
    'insecureSkipVerify',
    'tlsInsecure',
    'skipVerify',
    'insecure',
    'tlsNoVerify',
    'noVerify',
    'tlsSkVerify',
  ]

  const envRaw = $os.getenv('NFE_TLS_INSECURE') || ''
  const envTruthy = envRaw !== '' && envRaw !== '0' && envRaw !== 'false'

  function shortErr(err) {
    let msg = ''
    try {
      msg = String((err && err.message) || err || '')
    } catch (_) {
      msg = 'erro ilegível'
    }
    if (msg.length > 120) msg = msg.slice(0, 120)
    return msg
  }

  // Uma chamada $http.send por conjunto de campos extras. Retorna a linha
  // de log e o resultado estruturado; nunca lança.
  function probe(label, extras) {
    const config = {
      method: 'GET',
      url: TARGET,
      timeout: 20,
    }
    if (extras) {
      for (const k in extras) {
        config[k] = extras[k]
      }
    }
    let result
    try {
      const res = $http.send(config)
      const status =
        res && res.status_code !== undefined
          ? res.status_code
          : res && res.statusCode !== undefined
            ? res.statusCode
            : res && res.status !== undefined
              ? res.status
              : 'sem-status'
      result = { campo: label, ok: true, status: status }
      console.log('[tls-probe] campo=' + label + ' -> status=' + status)
    } catch (err) {
      const msg = shortErr(err)
      result = { campo: label, ok: false, erro: msg }
      console.log('[tls-probe] campo=' + label + ' -> erro: ' + msg)
    }
    return result
  }

  const resultados = []

  // 0) Baseline: SEM nenhum campo — deve dar o erro x509 conhecido.
  resultados.push(probe('(baseline, sem campo)', null))

  // 1..10) Um campo candidato por chamada.
  for (let i = 0; i < CANDIDATES.length; i++) {
    const nome = CANDIDATES[i]
    const extras = {}
    extras[nome] = true
    resultados.push(probe(nome, extras))
  }

  // 11) Espelho do env NFE_TLS_INSECURE (mesmo nome de campo do hook NFe).
  resultados.push(
    probe('NFE_TLS_INSECURE(env=' + envRaw + ')', { tlsInsecureSkipVerify: envTruthy }),
  )

  // 12) Controle positivo: tlsClientCA com o bundle do sistema — campo que o
  // hook NFS-e usa com sucesso nesta mesma build. Se passar, prova que o erro
  // x509 é cadeia incompleta (SVRS) e que tlsClientCA é honrado.
  resultados.push(
    probe('tlsClientCA(ca-certificates.crt)', {
      tlsClientCA: '/etc/ssl/certs/ca-certificates.crt',
    }),
  )

  return e.json(200, {
    ok: true,
    alvo: TARGET,
    env: {
      NFE_TLS_INSECURE: envRaw,
      interpretadoComo: envTruthy ? 'verificação DESLIGADA (truthy)' : 'verificação LIGADA (falsy)',
    },
    resultados: resultados,
  })
})
