/**
 * CRON TEMPORÁRIO (0.0.306) — sonda de transporte TLS da NFe executada
 * IN-PROCESS a cada minuto, SEM hop HTTP (o disparo externo pela edge dá 404
 * nesta plataforma). Roda o MESMO corpo da rota GET /backend/v1/nfe/tls-probe
 * (nfe_tls_probe_route.pb.js) e loga o resultado com o prefixo
 * [nfe-tls-probe] no stream hooks. APAGAR junto com a rota quando a emissão
 * real autorizar.
 */
/// <reference path="../_pb_hooks/types.d.ts" />

cronAdd('nfe_tls_probe_0_0_306', '* * * * *', () => {
  console.log('[nfe-tls-probe] cron disparado — rodando sonda in-process (0.0.306)')

  const PROBE_URL = 'https://nfe-homologacao.svrs.rs.gov.br/nfe2/services/NfeStatusServico4?WSDL'
  const HOST = 'nfe-homologacao.svrs.rs.gov.br'

  // ---------- bundle CA extraído do arquivo da rota de transmissão ----------
  let certs = []
  try {
    const src = String($os.readFile(__hooks + '/nfe_transmit_route.pb.js') || '')
    const lines = src.split('\n')
    let cur = null
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line.indexOf('-----BEGIN CERTIFICATE-----') >= 0) {
        cur = []
        continue
      }
      if (line.indexOf('-----END CERTIFICATE-----') >= 0) {
        if (cur && cur.length > 0) certs.push(cur.join('\n'))
        cur = null
        continue
      }
      if (cur !== null) {
        const b64 = line.replace(/['",\s]/g, '')
        if (b64 && /^[A-Za-z0-9+/=]+$/.test(b64)) cur.push(b64)
      }
    }
  } catch (errRead) {
    console.log('[nfe-tls-probe] falha ao ler nfe_transmit_route.pb.js: ' + String(errRead))
  }
  const CA_PEM =
    certs
      .map((c) => '-----BEGIN CERTIFICATE-----\n' + c + '\n-----END CERTIFICATE-----')
      .join('\n') + '\n'
  console.log(
    '[nfe-tls-probe] bundle extraído: ' +
      certs.length +
      ' certs, ' +
      CA_PEM.length +
      ' chars (esperado >= 7 — 0.0.305)',
  )
  if (certs.length < 7) {
    console.log('[nfe-tls-probe] EXTRAÇÃO FALHOU — abortando rodada')
    return
  }

  // ---------- utilidades de processo (mesma técnica da NFS-e) ----------------
  const cmdBytesToString = (raw) => {
    if (raw == null) return ''
    if (typeof raw === 'string') return raw
    const n = typeof raw.length === 'number' ? raw.length : 0
    let s = ''
    for (let i = 0; i < n; i += 4096) {
      const chunk = []
      const end = Math.min(i + 4096, n)
      for (let j = i; j < end; j++) {
        const v = Number(raw[j])
        chunk.push(isNaN(v) ? 0 : v & 0xff)
      }
      s += String.fromCharCode.apply(null, chunk)
    }
    return s
  }
  const findBin = (candidates, label, tried) => {
    for (let i = 0; i < candidates.length; i++) {
      try {
        $os.stat(candidates[i])
        return candidates[i]
      } catch (errStat) {
        tried.push(label + ':' + candidates[i] + ' -> ' + String(errStat).slice(0, 60))
      }
    }
    return ''
  }
  const classify = (label, out, okPattern, failPattern) => {
    const flat = String(out).replace(/\s+/g, ' ')
    const erro = flat.match(failPattern)
    const ok = flat.match(okPattern)
    const resultado = ok ? 'OK' : erro ? 'FALHA: ' + erro[0].slice(0, 180) : 'INDEFINIDO'
    console.log('[nfe-tls-probe] ' + label + ' -> ' + resultado + ' | ' + flat.slice(0, 320))
    return { teste: label, resultado: resultado, saida: flat.slice(0, 600) }
  }

  // ---------- monta o bundle em pb_data (nome único por rodada) --------------
  const caPath = 'pb_data/nfe_tls_probe_ca_' + $security.randomString(8) + '.pem'
  $os.writeFile(caPath, CA_PEM)

  const testes = []
  const tried = []

  // ---------- 1) curl --cacert (decisivo: CA customizada) --------------------
  const curlBin = findBin(
    ['curl', '/usr/bin/curl', '/bin/curl', '/usr/local/bin/curl'],
    'curl',
    tried,
  )
  if (!curlBin) {
    testes.push({ teste: 'curl --cacert', resultado: 'BINÁRIO AUSENTE', saida: tried.join(' | ') })
    console.log('[nfe-tls-probe] curl não encontrado — ' + tried.join(' | '))
  } else {
    let out = ''
    try {
      out = cmdBytesToString(
        $os
          .cmd(
            curlBin,
            '-sS',
            '-o',
            '/dev/null',
            '-w',
            '%{http_code}',
            '--cacert',
            caPath,
            '--max-time',
            '30',
            PROBE_URL,
          )
          .combinedOutput(),
      )
    } catch (errCurl) {
      out = String(errCurl && errCurl.message ? errCurl.message : errCurl)
    }
    testes.push(
      classify(
        'curl --cacert (bundle 0.0.305)',
        out,
        /(2\d\d|<\?xml|<definitions|<wsdl:definitions)/i,
        /(SSL certificate problem|unable to get local issuer|signed by unknown|curl: \(\d+\)[^|]*)/i,
      ),
    )
    // ---------- 2) curl sem --cacert (controle do pacote do sistema) ----------
    let out2 = ''
    try {
      out2 = cmdBytesToString(
        $os
          .cmd(
            curlBin,
            '-sS',
            '-o',
            '/dev/null',
            '-w',
            '%{http_code}',
            '--max-time',
            '30',
            PROBE_URL,
          )
          .combinedOutput(),
      )
    } catch (errCurl2) {
      out2 = String(errCurl2 && errCurl2.message ? errCurl2.message : errCurl2)
    }
    testes.push(
      classify(
        'curl SEM --cacert (controle sistema)',
        out2,
        /(2\d\d|<\?xml|<definitions|<wsdl:definitions)/i,
        /(SSL certificate problem|unable to get local issuer|signed by unknown|curl: \(\d+\)[^|]*)/i,
      ),
    )
  }

  // ---------- 3) wget --ca-certificate ---------------------------------------
  const wgetBin = findBin(['wget', '/usr/bin/wget', '/bin/wget'], 'wget', tried)
  if (!wgetBin) {
    testes.push({ teste: 'wget --ca-certificate', resultado: 'BINÁRIO AUSENTE', saida: '' })
  } else {
    let out3 = ''
    try {
      out3 = cmdBytesToString(
        $os
          .cmd(wgetBin, '-q', '-O', '-', '--ca-certificate=' + caPath, '--timeout=30', PROBE_URL)
          .combinedOutput(),
      )
    } catch (errWget) {
      out3 = String(errWget && errWget.message ? errWget.message : errWget)
    }
    testes.push(
      classify(
        'wget --ca-certificate (bundle 0.0.305)',
        out3,
        /(<\?xml|<definitions|<wsdl:definitions)/i,
        /(certificate|SSL|Unable to locally verify|ERROR)[^\n]{0,160}/i,
      ),
    )
  }

  // ---------- 4) openssl s_client (Verify return code) -----------------------
  const shBin = findBin(['sh', '/bin/sh', '/usr/bin/sh'], 'sh', tried)
  const opensslBin = findBin(
    ['openssl', '/usr/bin/openssl', '/bin/openssl', '/usr/local/bin/openssl', '/usr/sbin/openssl'],
    'openssl',
    tried,
  )
  if (!shBin || !opensslBin) {
    testes.push({
      teste: 'openssl s_client',
      resultado: 'BINÁRIO AUSENTE',
      saida: tried.join(' | '),
    })
    console.log('[nfe-tls-probe] sh/openssl não encontrados — ' + tried.join(' | '))
  } else {
    const cmdline =
      'timeout 20 ' +
      opensslBin +
      ' s_client -connect ' +
      HOST +
      ':443 -servername ' +
      HOST +
      ' -CAfile ' +
      caPath +
      ' </dev/null 2>&1 | grep -E "Verify return code|Verify error|subject=|issuer="'
    let out4 = ''
    try {
      out4 = cmdBytesToString($os.cmd(shBin, '-c', cmdline).combinedOutput())
    } catch (errSc) {
      out4 = String(errSc && errSc.message ? errSc.message : errSc)
    }
    testes.push(
      classify(
        'openssl s_client -CAfile (bundle 0.0.305)',
        out4,
        /Verify return code: 0 \(ok\)/i,
        /Verify return code: \d+ \([^\)]*\)|Verify error[^\n]*/i,
      ),
    )
  }

  try {
    $os.remove(caPath)
  } catch (errRm) {}
  const algumOk = testes.some((t) => String(t.resultado).indexOf('OK') === 0)
  console.log('[nfe-tls-probe] RESULTADO FINAL — algum transporte OK: ' + algumOk)
})
