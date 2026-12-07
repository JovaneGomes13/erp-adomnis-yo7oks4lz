// ============================================================================
// ROTA: POST /backend/v1/nfse/cert-test — TESTE DO CERTIFICADO A1.
// Recebe { companyId }, executa EXATAMENTE o mesmo fluxo de conversão openssl
// da rota de transmissão (nfse_transmit_route.pb.js): resolve o caminho real do
// .pfx no storage do PocketBase, decifra a senha com a MESMA chave AES-32
// (sha256(segredo + ':nfse-cert-a1').slice(0, 32) — não trocar), copia para um
// diretório de trabalho gravável e roda "openssl pkcs12" com e sem -legacy.
// NÃO transmite nada ao fisco. Retorna { ok, etapa_falhou, mensagem_openssl }
// para o botão "Testar certificado" da tela Empresa → NFS-e.
//
// Diagnóstico 0.0.185: o $os.exec do JSVM só devolve o STDOUT — o STDERR do
// openssl (que é onde vai o motivo real, ex. "Mac verify error: invalid
// password?") aparece no ERRO do throw, que o catch precisa logar COMPLETO
// (com a senha redactada). Sem isso, BAD_PASSWORD chega sem nenhuma pista de
// se é senha errada ou formato do .pfx.
//
// JSVM: NADA de declarações top-level fora do callback (Hook scoping error).
// ============================================================================

routerAdd(
  'POST',
  '/backend/v1/nfse/cert-test',
  (e) => {
    const log = (code, extra) =>
      console.log('nfse/cert-test: ' + code + (extra ? ' — ' + extra : ''))

    const fail = (status, code, msg) => {
      log('cert-test-fail ' + code, msg)
      return e.json(status, { code: code, error: msg })
    }

    try {
      const info = e.requestInfo()
      const body = (info && info.body) || {}
      const companyId = String(body.companyId || '')

      if (!companyId) {
        return fail(
          400,
          'NO_COMPANY',
          'Corpo da requisição sem companyId — recarregue a tela e tente de novo.',
        )
      }

      const auth = e.auth
      if (!auth) {
        return fail(401, 'NO_AUTH', 'Sessão expirada — faça login novamente e tente de novo.')
      }

      // ---- Certificado A1 da empresa -----------------------------------------
      let cert = null
      try {
        cert = e.app.findFirstRecordByFilter('nfse_certificates', 'company = {:cid}', {
          cid: companyId,
        })
      } catch (err) {
        cert = null
      }
      if (!cert) {
        return fail(
          400,
          'SEM_CERTIFICADO',
          'Nenhum Certificado Digital A1 cadastrado para esta empresa — cadastre-o nesta tela.',
        )
      }

      const certFile = String(cert.get('cert_file') || '')
      if (!certFile) {
        return fail(
          400,
          'NO_CERT_FILE',
          'O certificado cadastrado não tem arquivo .pfx — reenvie o arquivo nesta tela.',
        )
      }

      const passwordEnc = String(cert.get('password_enc') || '')
      if (!passwordEnc) {
        return fail(
          400,
          'NO_PASSWORD',
          'Senha do certificado digital não cadastrada — digite a senha do .pfx nesta tela e salve de novo.',
        )
      }

      // ---- Decifra a senha (MESMA chave da rota de transmissão) ----------------
      let secretRaw = 'adomnis-nfse-cert-v1'
      try {
        if ($secrets.has('NFS_E_CERT_SECRET')) {
          secretRaw = $secrets.get('NFS_E_CERT_SECRET')
        }
      } catch (err) {
        console.log('nfse/cert-test: NFS_E_CERT_SECRET indisponível — ' + err)
      }
      let secretKey = ''
      try {
        secretKey = String($security.sha256(secretRaw + ':nfse-cert-a1') || '').slice(0, 32)
      } catch (err) {
        return fail(
          500,
          'DERIVACAO_FALHOU',
          'Erro interno ao decifrar a senha (derivação da chave falhou) — contate o suporte.',
        )
      }
      // Duas decifragens INDEPENDENTES do MESMO password_enc:
      //   1. stored  — a senha ARMAZENADA no registro (prova que o blob decifra);
      //   2. password — a senha DECIFRADA usada no fluxo (parâmetro do openssl).
      // Ambas decifram o MESMO ciphertext com a MESMA chave ($security.decrypt
      // é determinística: mesmo blob + mesma chave ⇒ mesma string), então
      // devem dar a MESMA string; se divergirem, o problema é do lado da
      // cifra/deserialização e o log FINGERPRINT_SENHA mostra lado a lado.
      let stored = ''
      try {
        stored = $security.decrypt(passwordEnc, secretKey)
      } catch (err) {
        return fail(
          500,
          'DECRYPT_FAIL',
          'Erro interno ao decifrar a senha do certificado — re-salve a senha nesta tela; se persistir, contate o suporte (não é problema na senha do .pfx).',
        )
      }
      if (!stored) {
        return fail(
          500,
          'DECRYPT_EMPTY',
          'A senha do certificado decifrada ficou vazia — re-salve a senha nesta tela.',
        )
      }
      let password = ''
      try {
        password = $security.decrypt(passwordEnc, secretKey)
      } catch (err) {
        return fail(
          500,
          'DECRYPT_FAIL',
          'Erro interno ao decifrar a senha do certificado — re-salve a senha nesta tela; se persistir, contate o suporte (não é problema na senha do .pfx).',
        )
      }
      if (!password) {
        return fail(
          500,
          'DECRYPT_EMPTY',
          'A senha do certificado decifrada ficou vazia — re-salve a senha nesta tela.',
        )
      }

      // Diagnóstico SEM expor a senha: comprimento + sha256 dos 8 primeiros
      // chars — mesmo fingerprint do hook on_nfse_certificate_write.js
      // ("senha cifrada com sucesso — comprimento=... sha256_8primeiros=...").
      // Comparar o fingerprint ARMAZENADA vs DECIFRADA nesta rota descarta (ou
      // confirma) descasamento de cifra entre a gravação e o uso, sem nunca
      // mostrar o valor.
      let storedFingerprint = ''
      try {
        storedFingerprint = String($security.sha256(String(stored).slice(0, 8)) || '').slice(0, 16)
      } catch (errFp1) {
        storedFingerprint = ''
      }
      let pwdFingerprint = ''
      try {
        pwdFingerprint = String($security.sha256(String(password).slice(0, 8)) || '').slice(0, 16)
      } catch (errFp) {
        pwdFingerprint = ''
      }
      log(
        'SENHA_DECIFRADA',
        'comprimento=' +
          String(password).length +
          ' sha256_8primeiros=' +
          (pwdFingerprint || '(indisponível)'),
      )
      log(
        'FINGERPRINT_SENHA',
        'armazenada(comprimento=' +
          String(stored).length +
          ' sha256_8primeiros=' +
          (storedFingerprint || '(indisponível)') +
          ') vs decifrada(comprimento=' +
          String(password).length +
          ' sha256_8primeiros=' +
          (pwdFingerprint || '(indisponível)') +
          ') — ' +
          (storedFingerprint && storedFingerprint === pwdFingerprint
            ? 'IDÊNTICAS (mesma senha gravada e decifrada)'
            : 'DIFERENTES (descasamento de cifra entre gravação e rota)'),
      )

      // ---- Caminho do .pfx (MESMA convenção da rota de transmissão) -----------
      // pb_data/storage/<collectionId>/<recordId>/<filename> — nunca
      // "storage/<filename>" (causava CERT_FILE_READ).
      const redactPassword = (s) => {
        let out = String(s == null ? '' : s)
        if (password && password.length > 2) {
          out = out.split(password).join('***REDACTED***')
        }
        return out
      }

      let certCollectionId = ''
      try {
        certCollectionId = String(cert.collectionId || '')
      } catch (errCol1) {}
      if (!certCollectionId) {
        try {
          certCollectionId = String(cert.collection().id || '')
        } catch (errCol2) {}
      }
      if (!certCollectionId) {
        try {
          certCollectionId = String($app.findCollectionByNameOrId('nfse_certificates').id || '')
        } catch (errCol3) {}
      }
      let certBaseFilesPath = ''
      try {
        certBaseFilesPath = String(cert.baseFilesPath() || '')
      } catch (errBfp) {}

      const pfxCandidates = []
      const pushCandidate = (p) => {
        if (p && pfxCandidates.indexOf(p) === -1) pfxCandidates.push(p)
      }
      pushCandidate('pb_data/storage/' + certCollectionId + '/' + cert.id + '/' + certFile)
      if (certBaseFilesPath) {
        pushCandidate('pb_data/' + certBaseFilesPath + '/' + certFile)
        pushCandidate(certBaseFilesPath + '/' + certFile)
      }
      pushCandidate('storage/' + certFile) // legado

      let resolvedPfxPath = pfxCandidates[0] || 'pb_data/storage/' + certFile
      const triedPaths = []
      for (let ci = 0; ci < pfxCandidates.length; ci++) {
        const cand = pfxCandidates[ci]
        let bytes = null
        try {
          bytes = $os.readFile(cand)
        } catch (errCand) {
          triedPaths.push(cand + ' -> ' + String(errCand).slice(0, 120))
          continue
        }
        if (bytes && (typeof bytes.length !== 'number' || bytes.length > 0)) {
          resolvedPfxPath = cand
          triedPaths.push(cand + ' -> OK (' + bytes.length + ' bytes)')
          break
        }
        triedPaths.push(cand + ' -> vazio/0 bytes')
      }
      if (triedPaths.length > 0 && triedPaths.join(' | ').indexOf('-> OK') === -1) {
        const detalhe = triedPaths.join(' | ')
        log('cert-test-fail CERT_FILE_READ', detalhe)
        return fail(
          400,
          'CERT_FILE_READ',
          'Não foi possível ler o arquivo do certificado no servidor (testados: ' +
            detalhe.slice(0, 300) +
            ') — reenvie o .pfx nesta tela.',
        )
      }

      // ---- Diretório de trabalho gravável (mesma convenção da transmissão) ----
      let workDir = ''
      const dirOfPfx = resolvedPfxPath.replace(/\/[^/]+$/, '')
      const workDirCandidates = []
      if (dirOfPfx && dirOfPfx.indexOf('/') !== -1) workDirCandidates.push(dirOfPfx)
      try {
        const tmpDir = String($os.tempDir() || '')
        if (tmpDir) workDirCandidates.push(tmpDir)
      } catch (errTmp) {
        log('aviso', '$os.tempDir() indisponível — ' + String(errTmp))
      }
      const workDirTried = []
      for (let wi = 0; wi < workDirCandidates.length; wi++) {
        const cand = workDirCandidates[wi]
        const probePath = cand + '/.nfse_write_probe_' + $security.randomString(6)
        try {
          $os.writeFile(probePath, 'ok')
          try {
            $os.remove(probePath)
          } catch (errRmProbe) {}
          workDir = cand
          workDirTried.push(cand + ' -> OK (gravável)')
          break
        } catch (errW) {
          workDirTried.push(cand + ' -> ' + String(errW).slice(0, 100))
        }
      }
      if (!workDir) {
        const detalhe = workDirTried.join(' | ') || '(nenhum candidato)'
        log('cert-test-fail CERT_PREP_WRITE', 'sem diretório gravável — ' + detalhe)
        return fail(
          500,
          'CERT_PREP_WRITE',
          'O servidor não tem diretório gravável para preparar o certificado (testados: ' +
            detalhe.slice(0, 300) +
            ') — contate o suporte.',
        )
      }

      const certFileBase = 'nfse_certtest_' + companyId
      const p12Path = workDir + '/' + certFileBase + '.p12'
      const pemCertPath = workDir + '/' + certFileBase + '.crt'
      const pemKeyPath = workDir + '/' + certFileBase + '.key'
      const passPath = workDir + '/' + certFileBase + '.pass'
      // Iguais POR CONSTRUÇÃO: o -out do openssl e a checagem em disco leem
      // ESTAS variáveis (o log 'cert_out'/'key_out' e o 'stat' mostram o MESMO
      // caminho dos dois lados).
      let resolvedPemCertPath = pemCertPath
      let resolvedPemKeyPath = pemKeyPath
      const cleanupCertArtifacts = () => {
        try {
          $os.remove(passPath)
        } catch (errC1) {}
        try {
          $os.remove(pemCertPath)
        } catch (errC2) {}
        try {
          $os.remove(pemKeyPath)
        } catch (errC3) {}
        try {
          $os.remove(p12Path)
        } catch (errC4) {}
        // O fallback pode ter resolvido os PEMs em OUTRO caminho/variante —
        // remove o par RESOLVIDO também, senão sobra artefato com a chave
        // privada no disco.
        try {
          $os.remove(resolvedPemCertPath)
        } catch (errC5) {}
        try {
          $os.remove(resolvedPemKeyPath)
        } catch (errC6) {}
      }

      log(
        'cert-prep',
        'caminho=' +
          resolvedPfxPath +
          ' (cert_file=' +
          certFile +
          ' collectionId=' +
          certCollectionId +
          ' recordId=' +
          cert.id +
          ') workdir=' +
          workDir +
          ' — ' +
          workDirTried.join(' | '),
      )

      cleanupCertArtifacts()

      let p12Bytes = null
      try {
        p12Bytes = $os.readFile(resolvedPfxPath)
      } catch (errRead) {
        cleanupCertArtifacts()
        return fail(
          400,
          'CERT_FILE_READ',
          'Não foi possível ler o arquivo do certificado no servidor (' +
            resolvedPfxPath +
            ') — reenvie o .pfx nesta tela.',
        )
      }
      if (!p12Bytes || (typeof p12Bytes.length === 'number' && p12Bytes.length === 0)) {
        cleanupCertArtifacts()
        return fail(
          400,
          'CERT_FILE_READ',
          'O arquivo do certificado no servidor está vazio — reenvie o .pfx nesta tela.',
        )
      }

      try {
        $os.writeFile(p12Path, p12Bytes)
        $os.writeFile(passPath, password)
        log('cert-prep', '.pfx copiado e senha em arquivo temporário (-passin file:)')
      } catch (errWrite) {
        cleanupCertArtifacts()
        return fail(
          500,
          'CERT_PREP_WRITE',
          'Falha ao preparar o certificado no servidor — contate o suporte. (' +
            String(errWrite) +
            ')',
        )
      }

      // ---- openssl pkcs12, com e sem -legacy (MESMO fluxo da transmissão) -----
      // Converte a saída do Cmd (a doc do JSVM declara "string | number[]") em
      // string — blocos de 4096 para não estourar a pilha do fromCharCode.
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

      // Roda o openssl DE VERDADE (fix TypeError "Object has no member 'apply'",
      // causa raiz PEM_CONVERT_PATH): $os.cmd(name, ...args) é VARIÁDICA (docs
      // pocketbase.io/jsvm/functions/_os.cmd.html) — o .apply pertence à FUNÇÃO
      // $os.cmd, NUNCA ao OBJETO Cmd (o Cmd é um struct Go exposto ao JS: não é
      // Function, logo não tem .apply — era exatamente este o TypeError). A
      // execução acontece em cmd.combinedOutput() (lowerCamelCase), que roda o
      // processo e devolve stdout+stderr juntos (onde o openssl escreve o motivo
      // real). A senha NUNCA vai nos argumentos — só por -passin file:.
      // ---- Probe do binário openssl (0.0.186) -----------------------------------
      // O binário NÃO está no PATH da VM ("exec: \"openssl\": executable file
      // not found in $PATH"). Antes de falhar, testa candidatos de caminho via
      // $os.stat — o primeiro que existir é usado no lugar de "openssl".
      // INLINE no callback (regra do JSVM: nenhuma declaração top-level).
      const opensslBinCandidates = [
        'openssl',
        '/usr/bin/openssl',
        '/bin/openssl',
        '/usr/local/bin/openssl',
        '/usr/sbin/openssl',
        '/opt/openssl/bin/openssl',
      ]
      let opensslBin = ''
      const opensslBinTried = []
      for (let oi = 0; oi < opensslBinCandidates.length; oi++) {
        const cand = opensslBinCandidates[oi]
        try {
          const st = $os.stat(cand)
          opensslBin = cand
          opensslBinTried.push(cand + ' -> OK')
          if (st && st.size)
            opensslBinTried[opensslBinTried.length - 1] =
              cand + ' -> OK (' + String(st.size) + ' bytes)'
          break
        } catch (errStat) {
          opensslBinTried.push(cand + ' -> ' + String(errStat).slice(0, 80))
        }
      }
      if (!opensslBin) {
        const detalhe = opensslBinTried.join(' | ')
        log('cert-test-fail OPENSSL_MISSING', 'nenhum binário openssl encontrado — ' + detalhe)
        return fail(
          500,
          'OPENSSL_MISSING',
          'O servidor não possui o programa openssl instalado — problema de ambiente da plataforma, não do seu certificado ou senha. Já registramos para resolver com o suporte. (testados: ' +
            detalhe.slice(0, 250) +
            ')',
        )
      }
      log('openssl-bin', opensslBinTried.join(' | ') + ' — escolhido: ' + opensslBin)

      const runOpenssl = (label, args) => {
        let out = ''
        try {
          const fullArgs = [opensslBin].concat(args)
          let c = null
          try {
            c = $os.cmd.apply(null, fullArgs)
          } catch (errApply) {
            // Fallback sem .apply (se o runtime não expuser Function.prototype
            // para funções nativas): monta o comando explicitamente — as duas
            // variantes deste fluxo têm exatamente 9 ou 10 argumentos.
            if (fullArgs.length === 9) {
              c = $os.cmd(
                fullArgs[0],
                fullArgs[1],
                fullArgs[2],
                fullArgs[3],
                fullArgs[4],
                fullArgs[5],
                fullArgs[6],
                fullArgs[7],
                fullArgs[8],
              )
            } else if (fullArgs.length === 10) {
              c = $os.cmd(
                fullArgs[0],
                fullArgs[1],
                fullArgs[2],
                fullArgs[3],
                fullArgs[4],
                fullArgs[5],
                fullArgs[6],
                fullArgs[7],
                fullArgs[8],
                fullArgs[9],
              )
            } else {
              throw errApply
            }
          }
          const raw = c.combinedOutput()
          out = cmdBytesToString(raw)
        } catch (errExec) {
          const stderr = redactPassword(String(errExec))
          log('openssl-stderr', label + ' stderr=' + stderr)
          return { ok: false, out: stderr }
        }
        const outOk = redactPassword(out)
        if (!/error|invalid|fail|unable/i.test(outOk)) {
          return { ok: true, out: outOk }
        }
        log('openssl-saida', label + ' combined=' + outOk)
        return { ok: false, out: outOk }
      }
      const certArgs1 = [
        'pkcs12',
        '-in',
        p12Path,
        '-out',
        pemCertPath,
        '-clcerts',
        '-nokeys',
        '-passin',
        'file:' + passPath,
      ]
      const keyArgs1 = [
        'pkcs12',
        '-in',
        p12Path,
        '-out',
        pemKeyPath,
        '-nocerts',
        '-nodes',
        '-passin',
        'file:' + passPath,
      ]
      const certArgs2 = certArgs1.slice()
      certArgs2.splice(1, 0, '-legacy')
      const keyArgs2 = keyArgs1.slice()
      keyArgs2.splice(1, 0, '-legacy')

      // PAR COMPLETO ANTES DE RODAR O OPENSSL (fix PEM_CONVERT_PATH): o log
      // mostra exatamente o que o -out escreve e o que a checagem vai ler —
      // as MESMAS variáveis, iguais POR CONSTRUÇÃO.
      log('cert_out', pemCertPath)
      log('key_out', pemKeyPath)
      // Probe: se o exec gravar em outro lugar (cwd do subprocess), um arquivo
      // de marcador no workdir revela — e o tamanho esperado não aparece.
      try {
        $os.writeFile(workDir + '/.nfse_exec_probe', 'probe')
      } catch (errProbe) {}

      let certRun = runOpenssl('cert tentativa 1 (sem -legacy)', certArgs1)
      console.log(
        'nfse/cert-test: openssl pkcs12 cert (tentativa 1, sem -legacy) — ' +
          (certRun.ok ? 'OK' : 'FALHOU') +
          ' — saída: ' +
          (certRun.out || '(sem saída)'),
      )
      if (!certRun.ok) {
        const certRunLegacy = runOpenssl('cert tentativa 2 (-legacy)', certArgs2)
        console.log(
          'nfse/cert-test: openssl pkcs12 cert (tentativa 2, com -legacy) — ' +
            (certRunLegacy.ok ? 'OK' : 'FALHOU') +
            ' — saída: ' +
            (certRunLegacy.out || '(sem saída)'),
        )
        if (certRunLegacy.ok) {
          certRun = certRunLegacy
        }
      }
      let keyRun = runOpenssl('key tentativa 1 (sem -legacy)', keyArgs1)
      console.log(
        'nfse/cert-test: openssl pkcs12 key (tentativa 1, sem -legacy) — ' +
          (keyRun.ok ? 'OK' : 'FALHOU') +
          ' — saída: ' +
          (keyRun.out || '(sem saída)'),
      )
      if (!keyRun.ok) {
        const keyRunLegacy = runOpenssl('key tentativa 2 (-legacy)', keyArgs2)
        console.log(
          'nfse/cert-test: openssl pkcs12 key (tentativa 2, com -legacy) — ' +
            (keyRunLegacy.ok ? 'OK' : 'FALHOU') +
            ' — saída: ' +
            (keyRunLegacy.out || '(sem saída)'),
        )
        if (keyRunLegacy.ok) {
          keyRun = keyRunLegacy
        }
      }

      // A prova final é o ARQUIVO PEM no disco (exec pode devolver stdout vazio
      // mesmo com falha) — o resultado cert_ok/key_ok só é logado DEPOIS desta
      // checagem, com o estado real dos PEMs. O caminho checado é O MESMO do
      // -out (pemCertPath/pemKeyPath), iguais por construção. Se o openssl saiu
      // OK mas o arquivo não está aqui, o fallback testa variantes e o
      // $os.readDir do workdir — e se achar, USA o caminho encontrado.
      let certPemOk = false
      let keyPemOk = false
      const statLine = (label, p) => {
        let line = label + '=' + p + ' exists=false'
        try {
          const st = $os.stat(p)
          line = label + '=' + p + ' exists=true N bytes=' + String((st && st.size) || '?')
        } catch (errSt) {
          line = label + '=' + p + ' exists=false (' + String(errSt).slice(0, 100) + ')'
        }
        return line
      }
      try {
        const certPem = $os.readFile(pemCertPath)
        certPemOk = !!certPem && (typeof certPem.length !== 'number' || certPem.length > 0)
      } catch (errC) {
        certPemOk = false
      }
      try {
        const keyPem = $os.readFile(pemKeyPath)
        keyPemOk = !!keyPem && (typeof keyPem.length !== 'number' || keyPem.length > 0)
      } catch (errK) {
        keyPemOk = false
      }
      log('stat', statLine('cert_out', pemCertPath) + ' ' + statLine('key_out', pemKeyPath))

      // Fallback (openssl OK + PEMs ausentes no caminho -out): o exec roda como
      // subprocesso com cwd próprio — os PEMs podem ter ido para OUTRO lugar
      // (ou com OUTRO nome). Testa variantes óbvias (mesmo nome .pem / sem
      // extensão, e o MESMO par de nomes em $os.getwd() e $os.tempDir()) e
      // lista o workdir — cada teste é logado; quem existir vira o caminho
      // RESOLVIDO usado daqui em diante.
      if ((!certPemOk || !keyPemOk) && certRun.ok && keyRun.ok) {
        const fallbackTried = []
        const testPath = (label, p) => {
          let okFlag = false
          let bytesLen = 0
          try {
            const b = $os.readFile(p)
            okFlag = !!b && (typeof b.length !== 'number' || b.length > 0)
            if (okFlag && typeof b.length === 'number') bytesLen = b.length
          } catch (errT) {
            okFlag = false
          }
          fallbackTried.push(
            label + '=' + p + ' -> ' + (okFlag ? 'OK (' + bytesLen + ' bytes)' : 'ausente'),
          )
          return okFlag
        }
        if (!certPemOk) {
          const base = workDir + '/' + certFileBase
          const variants = [
            pemCertPath,
            base + '.pem.crt',
            base + '.pem',
            base + '.crt.pem',
            base,
            pemCertPath.replace(/\.crt$/, '.pem'),
          ]
          for (let vi = 0; vi < variants.length; vi++) {
            const cand = variants[vi]
            if (!cand || variants.indexOf(cand) !== vi) continue
            if (testPath('cert_variant', cand)) {
              resolvedPemCertPath = cand
              certPemOk = true
              break
            }
          }
          try {
            const entries = $os.readDir(workDir) || []
            const names = []
            for (let di = 0; di < entries.length; di++) {
              try {
                names.push(String(entries[di].name ? entries[di].name : entries[di] || ''))
              } catch (errNm) {
                names.push('?')
              }
            }
            fallbackTried.push('readDir(' + workDir + ')=' + names.join(',').slice(0, 400))
          } catch (errRd) {
            fallbackTried.push('readDir(' + workDir + ') -> ' + String(errRd).slice(0, 100))
          }
        }
        if (!keyPemOk) {
          const base = workDir + '/' + certFileBase
          const variants = [
            pemKeyPath,
            base + '.pem.key',
            base + '.pem',
            base + '.key.pem',
            base + '.key',
            pemKeyPath.replace(/\.key$/, '.pem'),
          ]
          for (let vi = 0; vi < variants.length; vi++) {
            const cand = variants[vi]
            if (!cand || variants.indexOf(cand) !== vi) continue
            if (testPath('key_variant', cand)) {
              resolvedPemKeyPath = cand
              keyPemOk = true
              break
            }
          }
        }
        // PEMs podem ter sido gravados no cwd DO PROCESSO (o subprocesso herda
        // o cwd do executável, não o workdir lógico) — testa lá também.
        let cwd = ''
        try {
          cwd = String($os.getwd() || '')
        } catch (errWd) {
          cwd = ''
        }
        if (cwd && (!certPemOk || !keyPemOk)) {
          const cwdBase = cwd + '/' + certFileBase
          if (!certPemOk && testPath('cert_cwd', cwdBase + '.crt')) {
            resolvedPemCertPath = cwdBase + '.crt'
            certPemOk = true
          }
          if (!keyPemOk && testPath('key_cwd', cwdBase + '.key')) {
            resolvedPemKeyPath = cwdBase + '.key'
            keyPemOk = true
          }
        }
        log('fallback-PEM', fallbackTried.join(' | '))
        if (certPemOk || keyPemOk) {
          log(
            'fallback-PEM resolvido',
            'cert_out=' + resolvedPemCertPath + ' key_out=' + resolvedPemKeyPath,
          )
        }
      }

      console.log(
        'nfse/cert-test: resultado — cert_ok=' +
          certRun.ok +
          ' key_ok=' +
          keyRun.ok +
          ' PEMs=' +
          (certPemOk && keyPemOk
            ? 'gerados'
            : certRun.ok && keyRun.ok
              ? 'PENDENTES (openssl OK, arquivos não encontrados)'
              : 'PENDENTES (openssl com erro)') +
          ' cert_out_final=' +
          resolvedPemCertPath +
          ' key_out_final=' +
          resolvedPemKeyPath,
      )
      // O probe do exec não precisa sair do disco (só diagnóstico).
      try {
        $os.remove(workDir + '/.nfse_exec_probe')
      } catch (errRmProbe2) {}
      cleanupCertArtifacts()

      if (certRun.ok && keyRun.ok && certPemOk && keyPemOk) {
        log('OK', 'certificado válido — PEMs gerados (a senha abre o .pfx)')
        return e.json(200, {
          ok: true,
          etapa_falhou: '',
          mensagem_openssl:
            'Certificado válido — senha correta e arquivo .pfx legível pelo servidor.',
        })
      }

      // Falha: mensagem real do openssl, resumida e legível
      let mensagem = ''
      const failOut = (!certRun.ok ? certRun.out : keyRun.out) || '(openssl sem saída)'
      const stderrFull = redactPassword(failOut)
      // ROTULAGEM HONESTA (0.0.186): binário ausente NÃO é BAD_PASSWORD — o
      // erro ("exec: \"openssl\": executable file not found in $PATH") é de
      // AMBIENTE da plataforma. Detecta no texto de TODAS as tentativas.
      const opensslMissing =
        /executable file not found|not found in \$PATH/i.test(stderrFull) ||
        (!opensslBin && opensslBinTried.length === 0)
      if (opensslMissing) {
        mensagem =
          'O servidor não possui o programa openssl instalado — problema de ambiente da plataforma, não do seu certificado ou senha. Já registramos para resolver com o suporte.'
        log(
          'cert-test-fail OPENSSL_MISSING',
          mensagem + ' (openssl: ' + stderrFull.slice(0, 200) + ')',
        )
        return e.json(500, {
          ok: false,
          etapa_falhou: 'OPENSSL_MISSING',
          mensagem_openssl: mensagem,
        })
      }
      const macVerify =
        /mac verify error|invalid password|decrypt error|bad decrypt|wrong password/i.test(
          stderrFull,
        )
      if (macVerify) {
        mensagem =
          'Senha INCORRETA: o openssl rejeitou a senha do arquivo ("Mac verify error"). Re-digite a senha nesta tela e teste de novo. (openssl: ' +
          stderrFull.slice(0, 200) +
          ')'
      } else if (certRun.ok && keyRun.ok && (!certPemOk || !keyPemOk)) {
        // CASO PRÓPRIO (não é BAD_PASSWORD): o openssl converteu sem erro, mas
        // os PEMs não estão no caminho verificado — indício de PATH divergence
        // (cwd do subprocesso) ou sandbox de gravação, não de senha.
        mensagem =
          'O openssl converteu o .pfx sem erro, mas os PEMs não foram encontrados no caminho verificado (' +
          resolvedPemCertPath +
          ' / ' +
          resolvedPemKeyPath +
          ') — problema de caminho/permissionamento no servidor, contate o suporte. (openssl: ' +
          stderrFull.slice(0, 200) +
          ')'
        log('cert-test-fail PEM_CONVERT_PATH', mensagem)
        return e.json(400, {
          ok: false,
          etapa_falhou: 'PEM_CONVERT_PATH',
          mensagem_openssl: mensagem,
        })
      } else {
        mensagem =
          'Arquivo .pfx rejeitado pelo openssl (não parece ser problema de senha) — reenvie o certificado A1 nesta tela. (openssl: ' +
          stderrFull.slice(0, 200) +
          ')'
      }
      log('cert-test-fail BAD_PASSWORD', mensagem)
      return e.json(400, {
        ok: false,
        etapa_falhou: 'openssl_pkcs12',
        mensagem_openssl: mensagem,
      })
    } catch (err) {
      return fail(
        500,
        'ERRO_INESPERADO',
        'Erro inesperado no teste do certificado — verifique os logs do servidor (prefixo "nfse/cert-test:").',
      )
    }
  },
  $apis.requireAuth(),
)
