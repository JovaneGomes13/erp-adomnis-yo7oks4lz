/**
 * ROTA TEMPORÁRIA /backend/v1/nfe/tls-probe — transporte alternativo real para
 * o SOAP da SEFAZ (0.0.306) — APAGAR depois que a emissão real autorizar.
 *
 * O controle 0.0.305 está CORRETO e provado ao vivo (5 rodadas nos logs):
 * tlsClientCA é IGNORADO pelo $http.send desta build (SVRS dá x509 COM o
 * campo setado; google.com passa com o bundle ICP como CA estranha). Como os
 * campos TLS de ARQUIVO do mesmo sendConfig funcionam (mTLS da NFS-e lê os
 * PEMs de pb_data), a verificação do servidor do $http.send fica presa ao
 * pacote de CAs do sistema — que não tem a cadeia SERPRO da SVRS.
 *
 * Esta sonda testa transporte alternativo DE VERDADE via $os.cmd (o mesmo
 * mecanismo pelo qual a NFS-e roda openssl nesta VM), SEM copiar os PEMs
 * (o write de blocos de cert verbatim foi truncado nesta VM): o bundle CA
 * 0.0.305 é EXTRAÍDO DO ARQUIVO da rota de transmissão
 * (__hooks/nfe_transmit_route.pb.js — linha a linha, blocos
 * BEGIN/END CERTIFICATE + linhas base64), garantindo o MESMO bundle byte a
 * byte. Testes contra o MESMO host/caminho do SOAP da transmissão:
 *   1. curl --cacert <bundle> — o teste decisivo (CA customizada);
 *   2. curl sem --cacert — controle do pacote do sistema;
 *   3. wget --ca-certificate <bundle> — terceiro binário, redundância;
 *   4. sh -c "timeout 20 openssl s_client -CAfile <bundle> … </dev/null" —
 *      segunda ferramenta, mostra o Verify return code.
 * SEM certificado cliente (o x509 acontece ANTES do mTLS). Devolve JSON
 * { ok, testes: [...] } e loga '[nfe-tls-probe] …' no stream hooks.
 */
/// <reference path="../_pb_hooks/types.d.ts" />

routerAdd('GET', '/backend/v1/nfe/tls-probe', (e) => {
  const PROBE_URL = 'https://nfe-homologacao.svrs.rs.gov.br/nfe2/services/NfeStatusServico4?WSDL'
  const HOST = 'nfe-homologacao.svrs.rs.gov.br'

  // ---------- bundle CA extraído do arquivo da rota de transmissão ----------
  function extractCaBundle() {
    const src = String($os.readFile(__hooks + '/nfe_transmit_route.pb.js') || '')
    const lines = src.split('\n')
    const certs = []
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
    return certs
  }

  // ---------- utilidades de processo (mesma técnica da NFS-e) ----------------
  // $os.cmd(...args) variádica; o resultado é um struct Cmd cujo
  // combinedOutput() (lowerCamelCase) roda o processo e devolve stdout+stderr.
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

  function findBin(candidates, label, tried) {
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

  function classify(label, out, okPattern, failPattern) {
    const head = String(out).slice(0, 400).replace(/\s+/g, ' ')
    const erro = String(out).match(failPattern)
    const ok = String(out).match(okPattern)
    const resultado = ok ? 'OK' : erro ? 'FALHA_TLS: ' + erro[0].slice(0, 160) : 'INDEFINIDO'
    console.log('[nfe-tls-probe] ' + label + ' -> ' + resultado + ' | ' + head.slice(0, 280))
    return { teste: label, resultado: resultado, saida: head }
  }

  // ---------- monta o bundle em pb_data (nome único por request) -------------
  const certs = extractCaBundle()
  const CA_PEM =
    certs
      .map((c) => '-----BEGIN CERTIFICATE-----\n' + c + '\n-----END CERTIFICATE-----')
      .join('\n') + '\n'
  console.log(
    '[nfe-tls-probe] bundle extraído de nfe_transmit_route.pb.js: ' +
      certs.length +
      ' certs, ' +
      CA_PEM.length +
      ' chars (esperado >= 7 — 0.0.305)',
  )
  if (certs.length < 7) {
    return e.json(200, {
      ok: false,
      erro:
        'extração do bundle falhou: só ' +
        certs.length +
        ' certs encontrados no arquivo da rota de transmissão',
      testes: [],
    })
  }
  const caPath = 'pb_data/nfe_tls_probe_ca_' + $security.randomString(8) + '.pem'
  $os.writeFile(caPath, CA_PEM)

  const testes = []
  const tried = []

  // ---------- 1) curl --cacert (decisivo) -------------------------------------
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
            '/dev/stderr',
            '-w',
            '',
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
        /<definitions|<wsdl:definitions|<?xml|\b2\d\d\b/i,
        /(SSL certificate problem|unable to get local issuer|signed by unknown|curl: \(\d+\)[^|]*)/i,
      ),
    )
    // ---------- 2) curl sem --cacert (controle do sistema) --------------------
    let out2 = ''
    try {
      out2 = cmdBytesToString(
        $os
          .cmd(curlBin, '-sS', '-o', '/dev/stderr', '-w', '', '--max-time', '30', PROBE_URL)
          .combinedOutput(),
      )
    } catch (errCurl2) {
      out2 = String(errCurl2 && errCurl2.message ? errCurl2.message : errCurl2)
    }
    testes.push(
      classify(
        'curl SEM --cacert (controle sistema)',
        out2,
        /<definitions|<wsdl:definitions|<?xml/i,
        /(SSL certificate problem|unable to get local issuer|signed by unknown|curl: \(\d+\)[^|]*)/i,
      ),
    )
  }

  // ---------- 3) wget --ca-certificate ----------------------------------------
  const wgetBin = findBin(
    ['wget', '/usr/bin/wget', '/bin/wget', '/usr/local/bin/wget'],
    'wget',
    tried,
  )
  if (!wgetBin) {
    testes.push({ teste: 'wget --ca-certificate', resultado: 'BINÁRIO AUSENTE', saida: '' })
    console.log('[nfe-tls-probe] wget não encontrado')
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
        /<definitions|<wsdl:definitions|<\?xml/i,
        /(certificate|SSL|certification authority|Unable to locally verify|ERROR)[^\n]{0,160}/i,
      ),
    )
  }

  // ---------- 4) openssl s_client (Verify return code) ------------------------
  const shBin = findBin(['sh', '/bin/sh', '/usr/bin/sh'], 'sh', tried)
  const opensslBin = findBin(
    ['openssl', '/usr/bin/openssl', '/bin/openssl', '/usr/local/bin/openssl'],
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
  console.log('[nfe-tls-probe] resultado final — algum transporte OK: ' + algumOk)
  return e.json(200, {
    ok: algumOk,
    certs_no_bundle: certs.length,
    testes: testes,
  })
})
