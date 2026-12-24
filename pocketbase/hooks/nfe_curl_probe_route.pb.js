/**
 * TEMPORÁRIO (0.0.309) — SONDA curl-probe: prova se o curl da VM consegue
 * (a) ler o bundle CA gravado pelo hook de transmissão e (b) falar TLS com a
 * SVRS. NÃO usa certificado do cliente (só --cacert + GET no WSDL).
 *
 * Como o hook de transmissão grava o bundle na pasta gravável dos PEMs
 * (pbDataAbsDir + toAbsPath, padrão 0.0.308), a sonda reaproveita o ÚLTIMO
 * bundle gravado pela transmissão — por isso ela só faz sentido após uma
 * tentativa real de transmissão. Se não houver bundle gravado, responde
 * ok:false com a lista do que procurou.
 *
 * REMOVER no próximo ciclo, junto com o cron nfe_curl_probe_0_0_309.
 *
 * Rota:  GET /backend/v1/nfe/curl-probe   (roda a sonda sob demanda)
 * Cron:  nfe_curl_probe_0_0_309           (disparo único, ~2 min após o boot)
 */
/router/add('GET /backend/v1/nfe/curl-probe', (e) => {
  const logs = []
  const log = (m) => {
    logs.push(m)
    console.log('[nfe-curl-probe] ' + m)
  }
  try {
    // Mesma pasta gravável usada pelo soapSend (0.0.308): pbDataAbsDir.
    let base = ''
    try {
      base = $os.pbDataAbsDir ? $os.pbDataAbsDir() : String($os.dirAbs || '')
    } catch (err) {
      base = ''
    }
    if (!base) {
      // fallback documentado: hooks vivem em <pbData>/../pb_hooks
      base = String(__hooks || '')
        .replace(/pb_hooks\/?$/, '')
        .replace(/\/$/, '')
    }
    log('base gravável derivada: ' + (base || '<vazio>'))

    // Encontra o bundle CA mais recente gravado pela transmissão real.
    let caPath = ''
    try {
      const names = $os.readDir ? $os.readDir(base) : []
      let bestMtime = 0
      for (const name of names || []) {
        if (!/^icp_brasil_ca_bundle_.*\.pem$/.test(name)) continue
        const p = base + '/' + name
        let st = null
        try {
          st = $os.stat(p)
        } catch (err) {
          st = null
        }
        const mtime = st && typeof st === 'object' ? Number(st.mtime || 0) : 0
        if (mtime >= bestMtime) {
          bestMtime = mtime
          caPath = p
        }
      }
    } catch (err) {
      log('readDir falhou: ' + (err && err.message ? err.message : String(err)))
    }

    if (!caPath) {
      return e.json(200, {
        ok: false,
        motivo: 'Nenhum bundle icp_brasil_ca_bundle_*.pem encontrado em ' + base + ' — faça uma tentativa de transmissão antes da sonda.',
        logs,
      })
    }

    let caSize = 0
    try {
      const st = $os.stat(caPath)
      caSize = st && typeof st === 'object' && typeof st.size === 'number' ? st.size : 0
    } catch (err) {
      log('stat do bundle falhou: ' + (err && err.message ? err.message : String(err)))
    }
    log('bundle CA: ' + caPath + ' (stat size: ' + caSize + ')')

    const url = 'https://nfe-homologacao.svrs.rs.gov.br/nfe2/services/NfeStatusServico4?WSDL'
    const cmd = ['/usr/bin/curl', '-sS', '--connect-timeout', '25', '--max-time', '40', '--cacert', caPath, url]
    log('comando: ' + cmd.join(' '))

    let out = ''
    let exitCode = -1
    try {
      const res = $os.cmd.apply(null, cmd)
      out = String(res || '')
      exitCode = 0
      log('exec OK (exit 0), stdout: ' + out.slice(0, 2000))
    } catch (err) {
      const msg = err && err.message ? err.message : String(err)
      // pocketbase_jsvm exec devolve {exitCode, stdout, stderr} na exceção
      exitCode = err && typeof err.exitCode === 'number' ? err.exitCode : -1
      log('exec FALHOU — exitCode: ' + exitCode + ' — stdout: ' + String(err.stdout || '').slice(0, 2000) + ' — stderr: ' + String(err.stderr || msg).slice(0, 2000))
      out = String(err.stdout || '')
    }

    return e.json(200, {
      ok: exitCode === 0,
      base,
      caPath,
      caSize,
      exitCode,
      stdout: out.slice(0, 2000),
      logs,
    })
  } catch (err) {
    return e.json(200, {
      ok: false,
      motivo: 'exceção da sonda: ' + (err && err.message ? err.message : String(err)),
      logs,
    })
  }
})

// Disparo único in-process (padrão das sondas 0.0.306): ~2 min após o boot,
// chama a própria rota via $http.send para o log do hooks ficar com a prova.
cronAdd('nfe_curl_probe_0_0_309', '*/2 * * * *', () => {
  cronRemove('nfe_curl_probe_0_0_309') // disparo único
  try {
    $http.send({
      method: 'GET',
      url: 'http://127.0.0.1:8090/backend/v1/nfe/curl-probe',
      timeout: 60,
    })
  } catch (err) {
    console.log('[nfe-curl-probe] disparo do cron falhou: ' + (err && err.message ? err.message : String(err)))
  }
})
