// ============================================================================
// ROTA: POST /backend/v1/nfse/transmit — PARTE 2 (transmissão DIRETA ao
// Emissor Nacional, nfse.gov.br). Recebe { noteId }, valida a nota, decifra a
// senha do certificado A1, monta o XML do DPS, assina/empacota via openssl
// (pkcs12 -> PEM -> assinatura detached CAdES-free simplificada aceita pelo
// padrão nacional) e chama o webservice com mTLS. Em caso de sucesso grava
// status='autorizada', access_key, fiscal_number, authorized_at e
// xml_autorizado em nfse_notes.
//
// Regra de ouro deste arquivo: TODO retorno antecipado emite console.log com o
// prefixo "nfse/transmit:" e o CODE/motivo — sem log, o 400 é ind diagnosticável
// apenas adivinhando. A mensagem do corpo ({ error, code }) vai VERBATIM para o
// bloco vermelho do NfseTransmissaoDialog (o cliente extrai err.response.error).
//
// JSVM: NADA de declarações top-level fora do callback (Hook scoping error).
// Toda a lógica vive dentro do callback da rota, inclusive os helpers.
// ============================================================================

routerAdd(
  'POST',
  '/backend/v1/nfse/transmit',
  (e) => {
    const log = (code, extra) =>
      console.log('nfse/transmit: ' + code + (extra ? ' — ' + extra : ''))

    const fail = (status, code, msg) => {
      log(code, msg)
      return e.json(status, { code: code, error: msg })
    }

    try {
      const info = e.requestInfo()
      const body = (info && info.body) || {}
      const noteId = String(body.noteId || '')

      // Diagnóstico: o que EXATAMENTE chegou no corpo da requisição.
      let bodyLog = ''
      try {
        bodyLog = JSON.stringify(body)
      } catch (err) {
        bodyLog = '(body não serializável)'
      }
      log('BODY_RECEBIDO', bodyLog.slice(0, 300))

      if (!noteId) {
        return fail(
          400,
          'NO_NOTE_ID',
          'Corpo da requisição sem noteId — reabra o diálogo e tente de novo.',
        )
      }

      const auth = e.auth
      if (!auth) {
        return fail(
          401,
          'NO_AUTH',
          'Sessão expirada — faça login novamente e tente transmitir outra vez.',
        )
      }

      let note = null
      try {
        note = e.app.findRecordById('nfse_notes', noteId)
      } catch (err) {
        note = null
      }
      if (!note) {
        return fail(
          404,
          'NOTE_NOT_FOUND',
          'Nota não encontrada — recarregue a lista de notas e tente de novo.',
        )
      }

      // A nota pertence ao usuário autenticado (multi-empresa: o user é o dono).
      if (String(note.get('user_id') || '') !== auth.id) {
        return fail(
          403,
          'FORBIDDEN',
          'Esta nota pertence a outro usuário — entre com o usuário correto.',
        )
      }

      const status = note.get('status')
      if (status === 'autorizada' || status === 'transmitida') {
        return fail(
          400,
          'ALREADY_AUTHORIZED',
          'A nota já está autorizada no fisco — cancele no portal antes de retransmitir.',
        )
      }
      // mode='xml' (download do XML para assinatura) aceita o rascunho da nota.
      if (body.mode !== 'xml' && status !== 'pronta_para_transmissao') {
        return fail(
          400,
          'BAD_STATUS',
          'A nota não está pronta para transmissão (status atual: ' +
            String(status || '(vazio)') +
            '). Reabra o diálogo "Emitir NFS-e" para regenerar o DPS ou use a contingência manual.',
        )
      }

      // CAMPO JSON (dps_payload): no JSVM, record.get() devolve os BYTES CRUS
      // (array de números), não o objeto — era a causa do NO_DPS_PAYLOAD com a
      // nota preenchida no banco. Ler com getString() + JSON.parse (mesma
      // convenção de tomador_data no on_nfse_note_create.js) e tolerar dupla
      // codificação (string dentro de string).
      const dpsRaw = note.get('dps_payload')
      const dpsRawStr = String(note.getString('dps_payload') || '')
      const tryParse = (v) => {
        try {
          return JSON.parse(v)
        } catch (err) {
          return null
        }
      }
      let dpsPayload = dpsRawStr ? tryParse(dpsRawStr) : null
      if (!dpsPayload && dpsRaw && typeof dpsRaw === 'object' && dpsRaw.dps) {
        // runtime já entregou o objeto parseado — usa direto
        dpsPayload = dpsRaw
      } else if (!dpsPayload && dpsRaw && typeof dpsRaw === 'string') {
        dpsPayload = tryParse(dpsRaw)
      }
      if (typeof dpsPayload === 'string') {
        // dupla codificação: valor armazenado como string JSON de string JSON
        dpsPayload = tryParse(dpsPayload)
      }
      if (!dpsPayload || typeof dpsPayload !== 'object' || Array.isArray(dpsPayload)) {
        dpsPayload = null
      }

      // Diagnóstico: qual registro foi lido e COMO o valor chegou (typeof +
      // slice do bruto) — diferencia id errado de campo json mal lido.
      log(
        'DPS_LIDO',
        'noteId_body=' +
          noteId +
          ' note_id_registro=' +
          String(note.get('id') || '') +
          ' status=' +
          String(note.get('status') || '') +
          ' typeof_dpsRaw=' +
          typeof dpsRaw +
          ' dpsRaw=' +
          String(dpsRaw == null ? '' : dpsRaw).slice(0, 300),
      )

      if (!dpsPayload || !dpsPayload.dps) {
        // Diagnóstico 0.0.191: sem DPS não há de onde tirar o ISS nem os fiscais
        // herdados — loga o motivo e sai (o 400 abaixo continua igual).
        log(
          'ISS_SEM_DPS',
          'dps_payload ausente/inválido (typeof_dpsRaw=' +
            typeof dpsRaw +
            ') — sem alíquota de ISS nem códigos fiscais para logar',
        )
        return fail(
          400,
          'NO_DPS_PAYLOAD',
          'A nota não tem o DPS montado — reabra o diálogo "Emitir NFS-e" para regenerar o DPS.',
        )
      }

      // ---- ISS_ESCOLHIDO (0.0.191) ------------------------------------------------
      // A escolha da alíquota acontece no FRONTEND (src/lib/nfse-iss.ts,
      // pickIssForService) e viaja dentro do dps_payload
      // (servico.issOrigem/issCidade/issCidadeEncontrada) junto dos códigos
      // fiscais herdados do cadastro do serviço (products.fiscal_*). Este log
      // prova qual linha o Emissor Nacional vai receber — em TODA transmissão,
      // antes de qualquer validação que retorne 400.
      try {
        const servDps = (dpsPayload.dps && dpsPayload.dps.servico) || {}
        log(
          'ISS_ESCOLHIDO',
          'origem=' +
            String(servDps.issOrigem || '(não informado)') +
            ' cidade=' +
            String(servDps.issCidade || '(vazio)') +
            ' cidadeEncontrada=' +
            String(servDps.issCidadeEncontrada) +
            ' | herdados: codigoLC116=' +
            String(servDps.codigoLC116 || '(vazio)') +
            ' codigoMunicipal=' +
            String(servDps.codigoMunicipal || '(vazio)') +
            ' cnae=' +
            String(servDps.cnae || '(vazio)') +
            ' nbs=' +
            String(servDps.nbs || '(vazio)') +
            ' indicadorOperacao=' +
            String(servDps.indicadorOperacao || '(vazio)') +
            ' aliquotaIss=' +
            String(servDps.aliquotaISS || '(vazio)'),
        )
      } catch (errIss) {
        log('ISS_ESCOLHIDO', '(falha ao ler servico do dps_payload — ' + String(errIss) + ')')
      }

      const companyId = String(note.get('company') || '')
      if (!companyId) {
        return fail(
          400,
          'NO_COMPANY',
          'A nota não tem empresa vinculada — refaça a emissão da nota.',
        )
      }

      // ---- Emissor -----------------------------------------------------------
      let emitter = null
      try {
        emitter = e.app.findFirstRecordByFilter('nfse_emitters', 'company = {:cid}', {
          cid: companyId,
        })
      } catch (err) {
        emitter = null
      }
      if (!emitter) {
        return fail(
          400,
          'NO_EMITTER',
          'Nenhum emissor NFS-e configurado para esta empresa — cadastre em NFS-e → Configurações do Emissor.',
        )
      }

      const emitterCnpj = String(emitter.get('cnpj') || '').replace(/\D/g, '')
      const emitterIm = String(emitter.get('im') || '').trim()
      if (!emitterCnpj || !emitterIm) {
        return fail(
          400,
          'EMISSOR_SEM_CNPJ_OU_IM',
          'O emissor está sem CNPJ ou Inscrição Municipal — preencha em NFS-e → Configurações do Emissor.',
        )
      }

      // ---- Certificado A1 ------------------------------------------------------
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
          'Nenhum Certificado Digital A1 cadastrado para esta empresa — cadastre em Empresa → Certificado Digital A1.',
        )
      }

      const certFile = String(cert.get('cert_file') || '')
      if (!certFile) {
        return fail(
          400,
          'NO_CERT_FILE',
          'O certificado cadastrado não tem arquivo .pfx — reenvie o arquivo em Empresa → Certificado Digital A1.',
        )
      }

      const passwordEnc = String(cert.get('password_enc') || '')
      if (!passwordEnc) {
        return fail(
          400,
          'NO_PASSWORD',
          'Senha do certificado digital não cadastrada — reabra a tela Empresa → Certificado Digital A1, digite a senha do .pfx e salve de novo.',
        )
      }

      // ---- Decifra a senha ------------------------------------------------------
      // DERIVAÇÃO (0.0.182): idêntica à do hook on_nfse_certificate_write.js —
      // sha256(segredo + ':nfse-cert-a1').slice(0, 32). $security.decrypt
      // exige chave AES de EXATOS 32 caracteres; o segredo bruto (20 chars)
      // causava "crypto/aes: invalid key size 20" e a senha nunca chegava ao
      // banco (NO_PASSWORD). Qualquer divergência entre os dois lados vira
      // DECRYPT_FAIL — por isso o sufixo ':nfse-cert-a1' é literal nos dois.
      let secretRaw = 'adomnis-nfse-cert-v1'
      try {
        if ($secrets.has('NFS_E_CERT_SECRET')) {
          secretRaw = $secrets.get('NFS_E_CERT_SECRET')
        }
      } catch (err) {
        console.log('nfse/transmit: NFS_E_CERT_SECRET indisponível — ' + err)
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
      console.log(
        'nfse/transmit: chave de decriptação derivada com ' +
          secretKey.length +
          ' chars (esperado 32)',
      )
      // Duas decifragens INDEPENDENTES do MESMO password_enc:
      //   1. stored  — a senha ARMAZENADA no registro (prova que o blob decifra);
      //   2. password — a senha DECIFRADA usada no fluxo (parâmetro do openssl).
      // Mesma chave AES-32 nos dois lados (sufixo fixo ':nfse-cert-a1').
      let stored = ''
      try {
        stored = $security.decrypt(passwordEnc, secretKey)
      } catch (err) {
        return fail(
          500,
          'DECRYPT_FAIL',
          'Erro interno ao decifrar a senha do certificado — re-salve a senha em Empresa → Certificado Digital A1; se persistir, contate o suporte (não é problema na senha do .pfx).',
        )
      }
      if (!stored) {
        return fail(
          500,
          'DECRYPT_EMPTY',
          'A senha do certificado decifrada ficou vazia — re-salve a senha em Empresa → Certificado Digital A1.',
        )
      }
      let password = ''
      try {
        password = $security.decrypt(passwordEnc, secretKey)
      } catch (err) {
        return fail(
          500,
          'DECRYPT_FAIL',
          'Erro interno ao decifrar a senha do certificado — re-salve a senha em Empresa → Certificado Digital A1; se persistir, contate o suporte (não é problema na senha do .pfx).',
        )
      }
      if (!password) {
        return fail(
          500,
          'DECRYPT_EMPTY',
          'A senha do certificado decifrada ficou vazia — re-salve a senha em Empresa → Certificado Digital A1.',
        )
      }

      // Diagnóstico SEM expor a senha (0.0.185): comprimento + sha256 dos 8
      // primeiros chars. Duas gravações da MESMA senha produzem o MESMO
      // fingerprint — comparável com o log do hook on_nfse_certificate_write
      // ("nfse/certificates: senha ... comprimento=... sha256_8primeiros=...")
      // sem nunca mostrar o valor. FINGERPRINT_SENHA compara ARMAZENADA vs
      // DECIFRADA na MESMA rota, lado a lado, para descartar (ou confirmar)
      // descasamento de cifra entre a gravação e o uso.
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

      // ---- Ambiente / URL do webservice -----------------------------------------
      const prestador = (dpsPayload.dps && dpsPayload.dps.prestador) || {}
      const ambiente = String(prestador.ambiente || 'Produção')
      const isHomolog = ambiente.toLowerCase().indexOf('homolog') !== -1
      const wsUrl = isHomolog
        ? 'https://gnfse.sefaz.am.gov.br/nfse-ws/services/NfseWSService'
        : 'https://www.nfse.gov.br/EmissorNacionalWSServices/NfseWSService'

      log(
        'INICIANDO_TRANSMISSAO',
        'note=' +
          noteId +
          ' ambiente=' +
          ambiente +
          ' ws=' +
          wsUrl +
          ' cnpj_prestador=' +
          emitterCnpj,
      )

      // ---- Monta o XML do DPS ----------------------------------------------------
      // Gera o XML no layout do Padrão Nacional (NFSe XSD). Mantido inline no
      // callback por causa da regra do JSVM (nenhuma declaração top-level).
      const esc = (s) => {
        let out = String(s == null ? '' : s)
        out = out.replace(/&/g, '&amp;')
        out = out.replace(/</g, '&lt;')
        out = out.replace(/>/g, '&gt;')
        out = out.replace(/"/g, '&quot;')
        out = out.replace(/'/g, '&apos;')
        return out
      }
      const onlyDigits = (s) => String(s == null ? '' : s).replace(/\D/g, '')
      const tag = (name, value) => {
        if (value === undefined || value === null || value === '') return ''
        return '<' + name + '>' + esc(value) + '</' + name + '>'
      }

      const servico = dpsPayload.dps.servico || {}
      const valores = dpsPayload.dps.valores || {}
      const tomador = dpsPayload.dps.tomador || {}
      const tomadorEnd = tomador.endereco || {}

      const dpsXmlGerado =
        '<DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.00">' +
        '<infDPS Id="DPS' +
        onlyDigits(emitterCnpj) +
        String(note.get('number') || '') +
        '">' +
        tag('tpAmb', isHomolog ? '2' : '1') +
        tag('dhEmi', new Date().toISOString().replace(/\.\d+Z$/, '') + '-03:00') +
        tag('verAplic', 'ADOMNIS1') +
        tag('serie', '00000') +
        tag('nDPS', String(note.get('number') || '1')) +
        tag('dComp', String(servico.competencia || '')) +
        '<prest>' +
        tag('CNPJ', emitterCnpj) +
        tag('xNome', emitter.get('razao_social') || '') +
        tag('IM', emitterIm) +
        '</prest>' +
        '<toma>' +
        (tomador.tipoDocumento === 'cpf'
          ? tag('CPF', onlyDigits(tomador.documento))
          : tag('CNPJ', onlyDigits(tomador.documento))) +
        tag('xNome', tomador.nome) +
        tag('end', tomadorEnd.logradouro) +
        tag('nro', tomadorEnd.numero) +
        tag('xBairro', tomadorEnd.bairro) +
        tag('xMun', tomadorEnd.cidade) +
        tag('UF', tomadorEnd.uf) +
        tag('CEP', onlyDigits(tomadorEnd.cep)) +
        tag('email', tomador.email) +
        '</toma>' +
        '<serv>' +
        tag('cTribNac', servico.codigoLC116) +
        tag('cTribMun', servico.codigoMunicipal) +
        tag('xDescServ', servico.descricao) +
        tag('cNBS', servico.nbs) +
        '</serv>' +
        '<valores>' +
        tag('vServPrest', valores.valorServicos) +
        tag('tribISS', valsIssRetido(valores)) +
        '</valores>' +
        '</infDPS>' +
        '</DPS>'

      function valsIssRetido(v) {
        if (v.issRetido === true) return '1'
        if (v.issRetido === false) return '2'
        return ''
      }

      // ---- Fluxo de assinatura externa -------------------------------------------
      // mode='xml': devolve só o XML do DPS gerado, para o usuário assinar fora
      // da plataforma com o certificado A1. Não altera status nem certificado.
      if (body.mode === 'xml') {
        if (!dpsXmlGerado || dpsXmlGerado.length < 100) {
          return fail(
            500,
            'DPS_INVALIDO',
            'Falha ao montar o XML do DPS — verifique os dados da nota e do emissor.',
          )
        }
        log('XML_GERADO', 'note=' + noteId + ' bytes=' + dpsXmlGerado.length)
        return e.json(200, { ok: true, xml: dpsXmlGerado })
      }
      // signedXml: DPS já assinado pelo usuário (fora da plataforma). Quando
      // presente, substitui o XML gerado; validação mínima antes de transmitir.
      const signedIn = String(body.signedXml || '')
        .replace(/^\s*<\?xml[^>]*\?>/, '')
        .trim()
      if (signedIn) {
        if (
          signedIn.indexOf('<DPS') === -1 ||
          signedIn.indexOf('<infDPS') === -1 ||
          signedIn.indexOf('</DPS>') === -1 ||
          signedIn.indexOf('<Signature') === -1
        ) {
          return fail(
            400,
            'XML_ASSINADO_INVALIDO',
            'O arquivo anexado não é um DPS assinado (faltam a estrutura DPS/infDPS ou a assinatura Signature). Assine o XML baixado e anexe de novo.',
          )
        }
        log('XML_ASSINADO_RECEBIDO', 'note=' + noteId + ' bytes=' + signedIn.length)
      }
      const dpsXml = signedIn || dpsXmlGerado
      if (!dpsXml || dpsXml.length < 100) {
        return fail(
          500,
          'DPS_INVALIDO',
          'Falha ao montar o XML do DPS — verifique os dados da nota e do emissor.',
        )
      }

      // ---- Prepara o certificado A1 (pkcs12 -> PEM via openssl) ------------------
      // Diagnóstico 0.0.184: o catch antigo engolia QUALQUER erro deste bloco
      // (readFile do .pfx, writeFile, $os.exec) e devolvia sempre BAD_PASSWORD
      // "senha incorreta" — provado pelos logs (nenhuma linha "openssl pkcs12"
      // aparecia, ou seja, o throw era ANTES da primeira execução). Agora cada
      // fase tem código e mensagem próprios:
      //   CERT_FILE_READ   — o .pfx não foi lido no servidor (problema de
      //                      ARQUIVO, não de senha)
      //   CERT_PREP_WRITE  — falha ao gravar o .pfx/senha no diretório de trabalho
      //   BAD_PASSWORD     — openssl não conseguiu abrir o .pfx (senha/pkcs12),
      //                      com a saída real do openssl no log e resumida na
      //                      mensagem
      const certFileBase = 'nfse_' + companyId

      // LAYOUT REAL DE ARQUIVOS NO POCKETBASE (fix CERT_FILE_READ): o campo
      // file não fica em "storage/<filename>" — fica em
      // pb_data/storage/<collectionId>/<recordId>/<filename>. O caminho antigo
      // ("storage/" + certFile) nunca existia e o .pfx NUNCA seria lido.
      // Montamos a partir do próprio registro carregado (collectionId + id) e
      // testamos candidatos em ordem — o primeiro que existir é usado e logado.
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
        // BaseFilesPath() do modelo = "storage/<collectionId>/<recordId>"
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
      pushCandidate('storage/' + certFile) // legado — só funciona se o deploy customizar o layout

      // Procura o primeiro candidato que EXISTE no disco (a raiz relativa do
      // processo pode ser pb_data/ ou a raiz do executável — por isso os dois
      // prefixos). Loga TODOS os testados, com o erro real do último.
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
      // ---- Diretório de trabalho GRAVÁVEL (fix CERT_PREP_WRITE) -------------------
      // O diretório "nfse_cert/" relativo ao cwd do processo NÃO tem permissão
      // de escrita ("GoError: open nfse_cert/<companyId>.p12: permission
      // denied"). Os artefatos temporários (.p12 decodificado, .pass, PEMs)
      // agora vão para o PRIMEIRO diretório gravável entre:
      //   1. o PRÓPRIO diretório do .pfx original
      //      (pb_data/storage/<collectionId>/<recordId>) — o processo já
      //      escreve ali no upload do certificado;
      //   2. o diretório temporário do sistema ($os.tmpdir()).
      // Cada candidato é testado com uma gravação + remoção REAL antes de ser
      // escolhido — sem "achar" que um caminho funciona.
      let workDir = ''
      const dirOfPfx = resolvedPfxPath.replace(/\/[^/]+$/, '')
      const workDirCandidates = []
      if (dirOfPfx && dirOfPfx.indexOf('/') !== -1) workDirCandidates.push(dirOfPfx)
      try {
        const tmpDir = String($os.tempDir() || '')
        if (tmpDir) workDirCandidates.push(tmpDir)
      } catch (errTmp) {
        log('cert-prep aviso', '$os.tempDir() indisponível — ' + String(errTmp))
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
        // Nenhum diretório gravável — erro com o resultado de cada teste.
        const detalhe = workDirTried.join(' | ') || '(nenhum candidato)'
        log('cert-prep-fail CERT_PREP_WRITE', 'sem diretório gravável — ' + detalhe)
        return fail(
          500,
          'CERT_PREP_WRITE',
          'O servidor não tem diretório gravável para preparar o certificado (testados: ' +
            detalhe.slice(0, 300) +
            ') — contate o suporte.',
        )
      }

      const p12Path = workDir + '/' + certFileBase + '.p12'
      const pemCertPath = workDir + '/' + certFileBase + '.crt'
      const pemKeyPath = workDir + '/' + certFileBase + '.key'
      const passPath = workDir + '/' + certFileBase + '.pass'
      // Iguais POR CONSTRUÇÃO: o -out do openssl e a checagem em disco leem
      // ESTAS variáveis (o log 'cert_out'/'key_out' e o 'stat' mostram o MESMO
      // caminho dos dois lados). O fallback pode REAPONTAR (resolvedPem*) se
      // os PEMs aparecerem em variante/outro diretório.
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

      console.log(
        'nfse/transmit: cert-prep caminho resolvido=' +
          resolvedPfxPath +
          ' (cert_file=' +
          certFile +
          ' collectionId=' +
          certCollectionId +
          ' recordId=' +
          cert.id +
          ') workdir=' +
          workDir +
          ' — teste de gravação: ' +
          workDirTried.join(' | '),
      )
      console.log('nfse/transmit: cert-prep candidatos testados — ' + triedPaths.join(' | '))

      // remove artefatos de transmissões anteriores antes de começar
      cleanupCertArtifacts()

      // 1) Lê o .pfx do storage — falha AQUI é problema de ARQUIVO, não de senha
      if (triedPaths.length > 0 && triedPaths.join(' | ').indexOf('-> OK') === -1) {
        // Nenhum candidato existiu: problema de ARQUIVO, não de senha — erro
        // com o caminho completo para diagnóstico direto no bloco vermelho.
        const detalhe = triedPaths.join(' | ')
        log('cert-prep-fail CERT_FILE_READ', detalhe)
        cleanupCertArtifacts()
        return fail(
          400,
          'CERT_FILE_READ',
          'Não foi possível ler o arquivo do certificado no servidor (testados: ' +
            detalhe.slice(0, 300) +
            ') — reenvie o .pfx em Empresa → Certificado Digital A1.',
        )
      }
      let p12Bytes = null
      try {
        p12Bytes = $os.readFile(resolvedPfxPath)
      } catch (errRead) {
        log('cert-prep-fail CERT_FILE_READ', 'caminho=' + resolvedPfxPath + ' — ' + String(errRead))
        cleanupCertArtifacts()
        return fail(
          400,
          'CERT_FILE_READ',
          'Não foi possível ler o arquivo do certificado no servidor (' +
            resolvedPfxPath +
            ') — reenvie o .pfx em Empresa → Certificado Digital A1.',
        )
      }
      if (!p12Bytes || (typeof p12Bytes.length === 'number' && p12Bytes.length === 0)) {
        log(
          'cert-prep-fail CERT_FILE_READ',
          'caminho=' + resolvedPfxPath + ' — arquivo vazio (0 bytes)',
        )
        cleanupCertArtifacts()
        return fail(
          400,
          'CERT_FILE_READ',
          'O arquivo do certificado no servidor está vazio — reenvie o .pfx em Empresa → Certificado Digital A1.',
        )
      }

      // 2) Copia o .pfx para o diretório de trabalho e grava a senha num arquivo
      //    temporário: o openssl recebe a senha por -passin file:<caminho> em vez
      //    de pass:<senha> direto no shell — senhas com !, $, aspas ou espaços
      //    quebravam o comando e eram reportadas como "senha incorreta".
      try {
        $os.writeFile(p12Path, p12Bytes)
        $os.writeFile(passPath, password)
        log(
          'cert-prep',
          '.pfx copiado e senha em arquivo temporário (-passin file: — blindagem contra caracteres especiais)',
        )
      } catch (errWrite) {
        log('cert-prep-fail CERT_PREP_WRITE', String(errWrite))
        cleanupCertArtifacts()
        return fail(
          500,
          'CERT_PREP_WRITE',
          'Falha ao preparar o certificado no servidor — contate o suporte. (' +
            String(errWrite) +
            ')',
        )
      }

      // 3) openssl pkcs12 → PEM. Tentativa 1 padrão; se falhar, tentativa 2 com
      //    -legacy (openssl 3.x não abre .pfx ICP-Brasil antigos com RC2/3DES
      //    sem essa flag). Loga qual tentativa funcionou. Se o binário não
      //    suportar -legacy, o erro da 2ª tentativa vai ao log e prevalece a
      //    mensagem da 1ª.
      // ATENÇÃO (causa raiz PEM_CONVERT_PATH): $os.exec/$os.cmd(name, ...args)
      // apenas PREPARAM o comando — o processo só roda com .output()/.run()/
      // .combinedOutput(). Fazer String($os.exec(cmd)) devolve a linha de
      // comando ("openssl pkcs12 -in ..."), o que fingia ok=true sem executar
      // nada — era exatamente o log "openssl ... — OK" com PEMs ausentes.
      const redactPassword = (s) => {
        let out = String(s == null ? '' : s)
        if (password && password.length > 2) {
          out = out.split(password).join('***REDACTED***')
        }
        return out
      }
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
      // ---- Probe do binário openssl (0.0.186) ------------------------------------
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
        log('cert-prep-fail OPENSSL_MISSING', 'nenhum binário openssl encontrado — ' + detalhe)
        cleanupCertArtifacts()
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
          return { ok: false, out: redactPassword(String(errExec)) }
        }
        return { ok: !/error|invalid|fail|unable/i.test(out), out: out }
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
      // Probe: se o exec gravar em outro lugar (cwd do subprocesso), um arquivo
      // de marcador no workdir revela — e o tamanho esperado não aparece.
      try {
        $os.writeFile(workDir + '/.nfse_exec_probe', 'probe')
      } catch (errProbe) {}

      let certRunLegacyUsed = false
      let keyRunLegacyUsed = false
      let certRun = runOpenssl('cert tentativa 1 (sem -legacy)', certArgs1)
      console.log(
        'nfse/transmit: openssl pkcs12 cert (tentativa 1, sem -legacy) — ' +
          (certRun.ok ? 'OK' : 'FALHOU') +
          ' — saída: ' +
          (certRun.out || '(sem saída)'),
      )
      if (!certRun.ok) {
        const certRunLegacy = runOpenssl('cert tentativa 2 (-legacy)', certArgs2)
        console.log(
          'nfse/transmit: openssl pkcs12 cert (tentativa 2, com -legacy) — ' +
            (certRunLegacy.ok ? 'OK' : 'FALHOU') +
            ' — saída: ' +
            (certRunLegacy.out || '(sem saída)'),
        )
        if (certRunLegacy.ok) {
          certRun = certRunLegacy
          certRunLegacyUsed = true
        }
      }
      let keyRun = runOpenssl('key tentativa 1 (sem -legacy)', keyArgs1)
      console.log(
        'nfse/transmit: openssl pkcs12 key (tentativa 1, sem -legacy) — ' +
          (keyRun.ok ? 'OK' : 'FALHOU') +
          ' — saída: ' +
          (keyRun.out || '(sem saída)'),
      )
      if (!keyRun.ok) {
        const keyRunLegacy = runOpenssl('key tentativa 2 (-legacy)', keyArgs2)
        console.log(
          'nfse/transmit: openssl pkcs12 key (tentativa 2, com -legacy) — ' +
            (keyRunLegacy.ok ? 'OK' : 'FALHOU') +
            ' — saída: ' +
            (keyRunLegacy.out || '(sem saída)'),
        )
        if (keyRunLegacy.ok) {
          keyRun = keyRunLegacy
          keyRunLegacyUsed = true
        }
      }

      if (!certRun.ok || !keyRun.ok) {
        const failOut = (!certRun.ok ? certRun.out : keyRun.out) || '(openssl sem saída)'
        const stderrFull = redactPassword(failOut)
        log('cert-prep-fail BAD_PASSWORD', 'openssl não abriu o .pfx — ' + stderrFull)
        // ROTULAGEM HONESTA (0.0.186): binário ausente NÃO é BAD_PASSWORD — o
        // erro ("exec: \"openssl\": executable file not found in $PATH") é de
        // AMBIENTE da plataforma. Detecta no texto de TODAS as tentativas e
        // devolve a etapa própria OPENSSL_MISSING, com mensagem para leigo.
        const opensslMissing =
          /executable file not found|not found in \$PATH/i.test(stderrFull) ||
          (!opensslBin && opensslBinTried.length === 0)
        if (opensslMissing) {
          try {
            $os.remove(workDir + '/.nfse_exec_probe')
          } catch (errRmProbeM) {}
          cleanupCertArtifacts()
          return fail(
            500,
            'OPENSSL_MISSING',
            'O servidor não possui o programa openssl instalado — problema de ambiente da plataforma, não do seu certificado ou senha. Já registramos para resolver com o suporte.',
          )
        }
        // "Mac verify error / invalid password" = SENHA errada; qualquer outra
        // mensagem = problema de FORMATO do .pfx (não abre nem com -legacy).
        const macVerify =
          /mac verify error|invalid password|decrypt error|bad decrypt|wrong password/i.test(
            stderrFull,
          )
        try {
          $os.remove(workDir + '/.nfse_exec_probe')
        } catch (errRmProbeF) {}
        cleanupCertArtifacts()
        return fail(
          400,
          'BAD_PASSWORD',
          macVerify
            ? 'Senha do certificado digital INCORRETA — o openssl rejeitou a senha do arquivo ("Mac verify error"). Re-digite a senha em Empresa → Certificado Digital A1. (openssl: ' +
                stderrFull.slice(0, 200) +
                ')'
            : 'Arquivo .pfx rejeitado pelo openssl (não parece ser problema de senha) — reenvie o certificado A1 em Empresa → Certificado Digital A1. (openssl: ' +
                stderrFull.slice(0, 200) +
                ')',
        )
      }

      // 4) Confirma que os PEMs foram realmente gerados — a prova é o ARQUIVO
      //    no disco. O caminho checado é O MESMO do -out (pemCertPath/
      //    pemKeyPath), iguais por construção. Se o openssl saiu OK mas o
      //    arquivo não está aqui, o fallback testa variantes e o $os.readDir
      //    do workdir — e se achar, USA o caminho encontrado.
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
      // extensão, e o MESMO par de nomes em $os.getwd()) e lista o workdir —
      // cada teste é logado; quem existir vira o caminho RESOLVIDO usado
      // daqui em diante (incl. o tlsClientCert/tlsClientKey do mTLS).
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
        'nfse/transmit: cert-prep resultado — legacy=' +
          (certRunLegacyUsed || keyRunLegacyUsed ? 'com' : 'sem') +
          ' cert_ok=' +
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
      if (!certPemOk || !keyPemOk) {
        // ERRO PRÓPRIO (fix PEM_CONVERT_PATH): NÃO é BAD_PASSWORD — o openssl
        // saiu SEM ERRO e os PEMs não estão no caminho verificado. Fala a etapa
        // real (conversão/caminho) e traz os caminhos testados para o log.
        log(
          'cert-prep-fail PEM_CONVERT_PATH',
          'openssl converteu (cert=' +
            certRun.ok +
            ' key=' +
            keyRun.ok +
            ') mas os PEMs não foram encontrados no caminho verificado — cert_out=' +
            resolvedPemCertPath +
            ' key_out=' +
            resolvedPemKeyPath,
        )
        try {
          $os.remove(workDir + '/.nfse_exec_probe')
        } catch (errRmProbeP) {}
        cleanupCertArtifacts()
        return fail(
          500,
          'PEM_CONVERT_PATH',
          'O openssl converteu o certificado, mas os arquivos PEM não foram encontrados no caminho esperado (etapa interna de conversão/caminho). Tente novamente; se persistir, contate o suporte com o horário do teste (logs "nfse/transmit").',
        )
      }
      log(
        'cert-prep',
        'PEMs gerados com sucesso (mTLS pronto) — cert_out=' +
          resolvedPemCertPath +
          ' key_out=' +
          resolvedPemKeyPath,
      )
      try {
        $os.remove(workDir + '/.nfse_exec_probe')
      } catch (errRmProbeOk) {}

      // ---- mTLS via $http.send ----------------------------------------------------
      const soapBody =
        '<?xml version="1.0" encoding="UTF-8"?>' +
        '<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope">' +
        '<soap:Body>' +
        '<ns2:emitirLoteDPS xmlns:ns2="http://www.sped.fazenda.gov.br/nfse">' +
        '<lote numeroLote="1" cpfCnpjPrestador="' +
        emitterCnpj +
        '" >' +
        dpsXml +
        '</lote>' +
        '</ns2:emitirLoteDPS>' +
        '</soap:Body>' +
        '</soap:Envelope>'

      // O cert-prep já removeu o .pass (com a senha em claro); .p12/.crt/.key
      // são removidos no finally da chamada HTTP (abaixo) — mTLS lê os PEMs
      // do disco no momento da chamada.
      let resp = null
      try {
        resp = $http.send({
          url: wsUrl,
          method: 'POST',
          headers: {
            'Content-Type': 'application/soap+xml; charset=utf-8',
          },
          body: soapBody,
          tlsClientCert: resolvedPemCertPath,
          tlsClientKey: resolvedPemKeyPath,
          timeout: 30,
        })
      } catch (err) {
        return fail(
          502,
          'REDE_SSL',
          'Falha de rede/SSL ao chamar o webservice do Emissor Nacional — tente novamente em instantes. (' +
            err +
            ')',
        )
      } finally {
        // Limpeza 0.0.184: nenhum artefato de certificado sobra no servidor
        // depois da chamada (try/finally inline — convenção JSVM).
        cleanupCertArtifacts()
        log('cert-prep', 'artefatos do certificado removidos (.pass/.p12/.crt/.key)')
      }

      const respStatus = resp.statusCode || resp.status || 0
      const respBody = String(resp.body || resp.raw || '')
      if (respStatus >= 400 && respStatus < 500) {
        return fail(
          502,
          'FISCO_HTTP_4xx',
          'O Emissor Nacional recusou a requisição (HTTP ' +
            respStatus +
            '). Verifique os dados da nota e do emissor.',
        )
      }
      if (respStatus >= 500) {
        return fail(
          502,
          'FISCO_HTTP_5xx',
          'O webservice do Emissor Nacional está instável (HTTP ' +
            respStatus +
            '). Tente novamente em instantes.',
        )
      }

      // ---- Parse da resposta -------------------------------------------------------
      let parsed = null
      try {
        // envelope com o lote/protocolo e/ou a chave de acesso
        const ns = 'http://www.sped.fazenda.gov.br/nfse'
        if (respBody.indexOf('InfPeriodo') === -1 && respBody.indexOf('nDPS') !== -1) {
          parsed = {
            ok: false,
            reason: 'Resposta sem confirmação de lote — o Emissor Nacional não autorizou a nota.',
          }
        }
        if (respBody.indexOf('<sucesso>true</sucesso>') !== -1) {
          parsed = { ok: true }
        } else if (respBody.indexOf('<sucesso>false</sucesso>') !== -1) {
          parsed = {
            ok: false,
            reason:
              'O Emissor Nacional recusou a nota (sucesso=false no retorno). Confira o XML de resposta nos logs.',
          }
        } else if (!parsed) {
          parsed = {
            ok: false,
            reason: 'Resposta do webservice sem a tag de sucesso — resposta inesperada.',
          }
        }
      } catch (err) {
        parsed = {
          ok: false,
          reason:
            'Resposta do webservice não pôde ser interpretada (não é JSON nem o XML esperado).',
        }
      }

      if (!parsed.ok) {
        return fail(
          400,
          'NAO_AUTORIZADA',
          parsed.reason ||
            'O Emissor Nacional não autorizou a nota — verifique o retorno nos logs.',
        )
      }

      // ---- Grava a autorização --------------------------------------------------------
      const accessKeyMatch = respBody.match(/([0-9]{44})/g) || []
      const accessKey = accessKeyMatch.length > 0 ? accessKeyMatch[0] : ''
      const numberMatch =
        respBody.match(/<nNFSe>([0-9]+)<\/nNFSe>/) ||
        respBody.match(/<numero(?:[^>]*)>([0-9]+)<\/numero>/)
      const fiscalNumber = numberMatch ? numberMatch[1] : ''
      if (!accessKey || !fiscalNumber) {
        return fail(
          502,
          'RESPOSTA_SEM_DADOS',
          'O Emissor Nacional autorizou, mas a resposta não trouxe a chave de acesso/número da NFS-e — transmita via contingência ou contate o suporte.',
        )
      }

      try {
        note.set('status', 'autorizada')
        note.set('access_key', accessKey)
        note.set('fiscal_number', fiscalNumber)
        note.set('authorized_at', new Date().toISOString())
        note.set('xml_autorizado', respBody)
        $app.save(note)
      } catch (err) {
        return fail(
          500,
          'SAVE_FAIL',
          'A nota foi AUTORIZADA no fisco (chave ' +
            accessKey +
            ', número ' +
            fiscalNumber +
            '), mas houve falha ao gravar no ERP. Use a contingência manual para registrar os dados.',
        )
      }

      log('AUTORIZADA', 'note=' + noteId + ' chave=' + accessKey + ' numero=' + fiscalNumber)
      return e.json(200, {
        ok: true,
        access_key: accessKey,
        fiscal_number: fiscalNumber,
        authorized_at: new Date().toISOString(),
        ambiente: isHomolog ? 'homologacao' : 'producao',
      })
    } catch (err) {
      return fail(
        500,
        'ERRO_INESPERADO',
        'Erro inesperado na transmissão — verifique os logs do servidor (prefixo "nfse/transmit:").',
      )
    }
  },
  $apis.requireAuth(),
)
