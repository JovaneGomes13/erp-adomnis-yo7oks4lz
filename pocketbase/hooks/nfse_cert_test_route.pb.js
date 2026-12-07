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
      // chars — mesmo fingerprint da rota de transmissão ("SENHA_DECIFRADA").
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
      const runOpenssl = (cmd) => {
        let out = ''
        try {
          out = String($os.exec(cmd) || '')
        } catch (errExec) {
          const stderr = redactPassword(String(errExec))
          log('openssl-stderr', 'cmd=' + cmd.slice(0, 80) + '... stderr=' + stderr)
          return { ok: false, out: stderr }
        }
        const outOk = redactPassword(out)
        if (!/error|invalid|fail|unable/i.test(outOk)) {
          return { ok: true, out: outOk }
        }
        log('openssl-saida', 'cmd=' + cmd.slice(0, 80) + '... stdout=' + outOk)
        return { ok: false, out: outOk }
      }
      const cmdCert1 =
        'openssl pkcs12 -in ' +
        p12Path +
        ' -out ' +
        pemCertPath +
        ' -clcerts -nokeys -passin file:' +
        passPath
      const cmdKey1 =
        'openssl pkcs12 -in ' +
        p12Path +
        ' -out ' +
        pemKeyPath +
        ' -nocerts -nodes -passin file:' +
        passPath
      const cmdCert2 = cmdCert1.replace('-passin', '-legacy -passin')
      const cmdKey2 = cmdKey1.replace('-passin', '-legacy -passin')

      let certRun = runOpenssl(cmdCert1)
      console.log(
        'nfse/cert-test: openssl pkcs12 cert (tentativa 1, sem -legacy) — ' +
          (certRun.ok ? 'OK' : 'FALHOU') +
          ' — saída: ' +
          (certRun.out || '(sem saída)'),
      )
      if (!certRun.ok) {
        const certRunLegacy = runOpenssl(cmdCert2)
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
      let keyRun = runOpenssl(cmdKey1)
      console.log(
        'nfse/cert-test: openssl pkcs12 key (tentativa 1, sem -legacy) — ' +
          (keyRun.ok ? 'OK' : 'FALHOU') +
          ' — saída: ' +
          (keyRun.out || '(sem saída)'),
      )
      if (!keyRun.ok) {
        const keyRunLegacy = runOpenssl(cmdKey2)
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
      // checagem, com o estado real dos PEMs.
      let certPemOk = false
      let keyPemOk = false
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
      console.log(
        'nfse/cert-test: resultado — cert_ok=' +
          certRun.ok +
          ' key_ok=' +
          keyRun.ok +
          ' PEMs=' +
          (certPemOk && keyPemOk ? 'gerados' : 'PENDENTES'),
      )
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
      const macVerify =
        /mac verify error|invalid password|decrypt error|bad decrypt|wrong password/i.test(
          stderrFull,
        )
      if (macVerify) {
        mensagem =
          'Senha INCORRETA: o openssl rejeitou a senha do arquivo ("Mac verify error"). Re-digite a senha nesta tela e teste de novo. (openssl: ' +
          stderrFull.slice(0, 200) +
          ')'
      } else if (!certPemOk || !keyPemOk) {
        mensagem =
          'O openssl não conseguiu converter o .pfx (os PEMs não foram gerados) — confira a senha ou reenvie o arquivo nesta tela. (openssl: ' +
          stderrFull.slice(0, 200) +
          ')'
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
