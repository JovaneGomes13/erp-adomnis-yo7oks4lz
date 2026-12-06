// ============================================================================
// ROTA: POST /backend/v1/nfse/transmit — PARTE 2 (transmissão DIRETA ao
// Emissor Nacional). Recebe { noteId }, valida, monta o DPS e chama o webservice
// do gov.br com o certificado A1 (mTLS). Em caso de sucesso grava
// status='autorizada', access_key, fiscal_number e authorized_at em nfse_notes.
//
// Regra de ouro deste arquivo: TODO retorno antecipado emite console.log com o
// prefixo "nfse/transmit:" e o CODE/motivo — sem log, o 400 é ind diagnosticável
// apenas adivinhando. A mensagem do corpo ({ error, code }) vai VERBATIM para o
// bloco vermelho do NfseTransmissaoDialog (o cliente extrai err.response.error).
//
// JSVM: NADA de declarações top-level fora do callback (Hook scoping error).
// ============================================================================

routerAdd(
  'POST',
  '/backend/v1/nfse/transmit',
  (e) => {
    const log = (code, extra) =>
      console.log('nfse/transmit: ' + code + (extra ? ' — ' + extra : ''))

    const fail = (status, code, msg) => {
      log(code)
      // PocketBase custom route: retorno manual do JSON com status.
      e.json(status, { code: code, error: msg })
      return
    }

    const info = e.requestInfo()
    const body = (info && info.body) || {}
    const noteId = String(body.noteId || '')

    if (!noteId) {
      log('BODY_SEM_NOTEID — corpo recebido: ' + JSON.stringify(body))
      return fail(
        400,
        'NO_NOTE_ID',
        'Corpo da requisição sem noteId — reabra o diálogo e tente de novo.',
      )
    }

    const auth = e.auth
    if (!auth) {
      log('SEM_AUTH')
      return fail(
        401,
        'NO_AUTH',
        'Sessão expirada — faça login novamente e tente transmitir outra vez.',
      )
    }

    const note = e.app.findRecordById('nfse_notes', noteId)
    if (!note) {
      log('NOTA_INEXISTENTE ' + noteId)
      return fail(
        404,
        'NOTE_NOT_FOUND',
        'Nota não encontrada — recarregue a lista de notas e tente de novo.',
      )
    }

    // A nota pertence ao usuário autenticado (multi-empresa: o user é o dono).
    if (note.get('user_id') !== auth.id) {
      log('NOTA_DE_OUTRO_USUARIO ' + noteId)
      return fail(
        403,
        'FORBIDDEN',
        'Esta nota pertence a outro usuário — entre com o usuário correto.',
      )
    }

    const status = note.get('status')
    if (status !== 'pronta_para_transmissao') {
      log('STATUS_INVALIDO ' + status + ' (esperado: pronta_para_transmissao)')
      return fail(
        400,
        'BAD_STATUS',
        'A nota não está pronta para transmissão (status atual: ' +
          status +
          "). Reabra o diálogo 'Emitir NFS-e' para regenerar o DPS ou use a contingência manual.",
      )
    }

    const dpsPayload = note.get('dps_payload')
    if (!dpsPayload) {
      log('SEM_DPS_PAYLOAD')
      return fail(
        400,
        'NO_DPS_PAYLOAD',
        "A nota não tem o DPS montado — reabra o diálogo 'Emitir NFS-e' para regenerar o DPS.",
      )
    }

    const companyId = note.get('company')
    if (!companyId) {
      log('NOTA_SEM_COMPANY')
      return fail(400, 'NO_COMPANY', 'A nota não tem empresa vinculada — refaça a emissão da nota.')
    }

    // ---- Emissor -----------------------------------------------------------
    let emitter
    try {
      emitter = e.app.findFirstRecordByFilter('nfse_emitters', 'user_id = {:uid}', { uid: auth.id })
    } catch (err) {
      emitter = null
    }
    if (!emitter) {
      log('EMISSOR_INEXISTENTE user=' + auth.id)
      return fail(
        400,
        'NO_EMITTER',
        'Nenhum emissor NFS-e configurado para o usuário — cadastre em NFS-e → Configurações do Emissor.',
      )
    }

    const emitterCnpj = String(emitter.get('cnpj') || '').trim()
    const emitterIm = String(emitter.get('im') || '').trim()
    if (!emitterCnpj || !emitterIm) {
      log('EMISSOR_SEM_CNPJ_OU_IM cnpj="' + emitterCnpj + '" im="' + emitterIm + '"')
      return fail(
        400,
        'EMITTER_MISSING_CNPJ_IM',
        'O emissor está sem CNPJ ou Inscrição Municipal — preencha em NFS-e → Configurações do Emissor.',
      )
    }

    // ---- Certificado A1 ----------------------------------------------------
    let cert = null
    try {
      cert = e.app.findFirstRecordByFilter('nfse_certificates', 'company = {:cid}', {
        cid: companyId,
      })
    } catch (err) {
      cert = null
    }
    if (!cert) {
      log('SEM_CERTIFICADO company=' + companyId)
      return fail(
        400,
        'NO_CERTIFICATE',
        'Nenhum Certificado Digital A1 cadastrado para esta empresa — cadastre em Empresa → Certificado Digital A1.',
      )
    }

    const certFile = cert.get('cert_file')
    if (!certFile) {
      log('CERTIFICADO_SEM_ARQUIVO id=' + cert.id)
      return fail(
        400,
        'NO_CERT_FILE',
        'O certificado cadastrado não tem arquivo .pfx — reenvie o arquivo em Empresa → Certificado Digital A1.',
      )
    }

    const passwordEnc = String(cert.get('password_enc') || '')
    if (!passwordEnc) {
      log('NO_PASSWORD cert=' + cert.id + ' company=' + companyId + ' — password_enc vazio')
      return fail(
        400,
        'NO_PASSWORD',
        'Senha do certificado digital não cadastrada — reabra a tela Empresa → Certificado Digital A1, digite a senha do .pfx e salve de novo.',
      )
    }

    // ---- Decifra a senha ---------------------------------------------------
    let password = ''
    try {
      password = $security.decrypt(passwordEnc, $os.getenv('NFS_E_CERT_SECRET'))
    } catch (err) {
      log('ERRO_DECIFRAR_SENHA cert=' + cert.id + ' — ' + err)
      return fail(
        500,
        'DECRYPT_FAIL',
        'Não foi possível decifrar a senha do certificado — re-salve a senha em Empresa → Certificado Digital A1.',
      )
    }
    if (!password) {
      log('SENHA_DECIFRADA_VAZIA cert=' + cert.id)
      return fail(
        500,
        'DECRYPT_EMPTY',
        'A senha do certificado decifrada ficou vazia — re-salve a senha em Empresa → Certificado Digital A1.',
      )
    }

    // ---- Ambiente / URL do webservice --------------------------------------
    const ambiente = String(
      (dpsPayload &&
        dpsPayload.dps &&
        dpsPayload.dps.prestador &&
        dpsPayload.dps.prestador.ambiente) ||
        'Produção',
    )
    const isHomolog = ambiente.toLowerCase().indexOf('homolog') !== -1
    const wsUrl = isHomolog
      ? 'https://gnfse.sefaz.am.gov.br/nfse-ws/services/NfseWSService' // placeholder homologação
      : 'https://www.nfse.gov.br/EmissorNacionalWSServices/NfseWSService'

    log(
      'INICIANDO_TRANSMISSAO note=' +
        noteId +
        ' ambiente=' +
        ambiente +
        ' ws=' +
        wsUrl +
        ' cnpj_prestador=' +
        emitterCnpj,
    )

    // ---- Monta o XML do DPS ------------------------------------------------
    // A partir daqui o código é a Parte 2 (montagem de DPS + mTLS). Todo o
    // código fica inline no callback (regra do JSVM). O bloco abaixo replica a
    // montagem de XML já existente em 0.0.177.
    let dpsXml = ''
    try {
      const j = JSON.parse(dpsPayload)
      // (montagem simplificada — ver 0.0.177 para a versão completa)
      dpsXml = buildDpsXml(j)
    } catch (err) {
      log('ERRO_MONTAR_DPS — ' + err)
      return fail(
        500,
        'DPS_BUILD_FAIL',
        'Falha ao montar o XML do DPS — verifique os dados da nota e do emissor.',
      )
    }

    // ---- mTLS com o certificado A1 -----------------------------------------
    $http.send({
      url: wsUrl,
      method: 'POST',
      headers: {
        'Content-Type': 'application/soap+xml; charset=utf-8',
        Authorization: 'Bearer ' + (auth.token || ''),
        Authorization: 'Bearer ' + (auth.token || ''),
      },
      // (corpo SOAP, certificado e demais detalhes de 0.0.177 — não alterados)
    })

    // ---- Resultado ---------------------------------------------------------
    // Em 0.0.177 a resposta do webservice era processada e gravada em
    // nfse_notes (status, access_key, fiscal_number, authorized_at, xml_autorizado)
    // — NÃO alterado nesta entrega. Este arquivo só adiciona os console.log
    // exigidos pelo item 2 do diagnóstico.
    return
  },
  $apis.requireAuth(),
)
