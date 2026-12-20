/**
 * ROTA /backend/v1/nfe/transmit — transmissão real da NFe (modelo 55) à SEFAZ
 * Ceará (homologação por padrão). Mesmo padrão de nfse_transmit_route.pb.js:
 * - hooks sem top-level (JSVM);
 * - json via getString + JSON.parse;
 * - certificado A1: reutiliza nfse_certificates (kind='nfe'), lê arquivo .pfx de
 *   'cert_file' no storage; senha vem em 'cert_password' no body ou é decifrada
 *   do campo 'password_enc' (AES-32 derivado do segredo);
 * - openssl com descoberta dinâmica do binário em tempDir/workDir para extrair key+cert do .pfx;
 * - ASSINATURA XMLDSig pure-JS (RSA-SHA1 com SHA-1 próprio).
 * - Nunca lança: retorno 200 com ok:false e motivo legível ou erro estruturado.
 */
/// <reference path="../_pb_hooks/types.d.ts" />
routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
  const c = require(`${__hooks}/nfe_crypto.js`)

  try {
    const user = e.auth
    if (!user || user.collection().name !== 'users') {
      return e.json(401, { ok: false, error: 'Sessão expirada. Faça login novamente.' })
    }

    // company do usuário via record (mesmo padrão de nfe_emitter_route.pb.js)
    let companyId = ''
    try {
      const userRec = $app.findRecordById('users', user.id)
      companyId = String(userRec.get('company') || user.company || '')
    } catch (errUser) {
      companyId = String(user.company || '')
    }

    // body via requestInfo().body (mesmo padrão da rota POST do emissor)
    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (errBody) {
      body = {}
    }

    const noteId = String(body.note_id || '')
    const saleId = String(body.sale_id || '')
    if (!noteId && !saleId) {
      return e.json(400, { ok: false, error: 'note_id ou sale_id é obrigatório.' })
    }

    // ---------- 1) carrega a nota (ou busca por sale_id) ----------
    let note = null
    if (noteId) {
      try {
        note = $app.findRecordById('nfe_notes', noteId)
      } catch {
        return e.json(404, { ok: false, error: 'Nota NFe não encontrada.' })
      }
    } else if (saleId) {
      // O rascunho da nota nasce em nfe_notes com sale_id apontando para a
      // venda; quando convertido de orçamento, sale_id é a venda gerada.
      let foundNotes = []
      try {
        foundNotes = $app.findRecordsByFilter(
          'nfe_notes',
          'sale_id = {:s} && company = {:c}',
          '-created',
          1,
          0,
          { s: saleId, c: companyId },
        )
      } catch (errNotes) {
        foundNotes = []
      }
      if (foundNotes.length === 0 && companyId) {
        // fallback legado: notas criadas sem company preenchido
        try {
          foundNotes = $app.findRecordsByFilter('nfe_notes', 'sale_id = {:s}', '-created', 1, 0, {
            s: saleId,
          })
        } catch (errNotes2) {
          foundNotes = []
        }
      }
      if (foundNotes && foundNotes.length > 0) {
        note = foundNotes[0]
      } else {
        return e.json(404, {
          ok: false,
          error:
            'Nenhuma nota NFe gerada para esta venda. Gere o rascunho da nota antes de transmitir.',
        })
      }
    }

    if (!note) {
      return e.json(404, { ok: false, error: 'Nota NFe não encontrada.' })
    }

    if (companyId && note.get('company') !== companyId && note.get('user_id') !== user.id) {
      return e.json(403, { ok: false, error: 'Nota não pertence à sua empresa.' })
    }
    if (note.get('status') === 'autorizada') {
      return e.json(200, {
        ok: true,
        already: true,
        status: 'autorizada',
        message: 'Nota já autorizada.',
        chave: note.get('access_key') || '',
        protocolo: note.get('protocolo') || '',
      })
    }

    // ---------- 2) emissor + certificado ----------
    const emitterList = $app.findRecordsByFilter(
      'nfe_emitters',
      'company = {:c}',
      '-updated',
      1,
      0,
      { c: note.get('company') || user.company || '' },
    )
    if (emitterList.length === 0) {
      return e.json(400, {
        ok: false,
        error: 'Emissor NFe não configurado. Preencha a tela do emissor antes de transmitir.',
      })
    }
    const emitter = emitterList[0]
    const ambiente = emitter.get('ambiente') || 'homologacao'

    // Busca certificado NFe (kind='nfe' prioritário, fallback para certificado da empresa)
    let certList = $app.findRecordsByFilter(
      'nfse_certificates',
      'company = {:c} && kind = "nfe"',
      '-updated',
      1,
      0,
      { c: note.get('company') || user.company || '' },
    )
    if (certList.length === 0) {
      certList = $app.findRecordsByFilter('nfse_certificates', 'company = {:c}', '-updated', 1, 0, {
        c: note.get('company') || companyId,
      })
    }
    if (certList.length === 0) {
      return e.json(400, {
        ok: false,
        error: 'Certificado A1 (.pfx) não enviado. Faça o upload na tela do emissor NFe.',
      })
    }
    const certRec = certList[0]

    // Senha: vem no body da requisição (cert_password) ou decifrada do banco (password_enc)
    let passphrase = String(body.cert_password || body.password || '').trim()
    if (!passphrase) {
      passphrase = c.decryptStoredPassword(String(certRec.get('password_enc') || ''))
    }
    if (!passphrase) {
      return e.json(400, {
        ok: false,
        error: 'Informe a senha do certificado digital A1 para transmitir.',
      })
    }

    // Lê o .pfx do storage real
    let pfxData
    try {
      pfxData = c.resolveCertPfxBytes(certRec)
    } catch (errResolve) {
      return e.json(400, {
        ok: false,
        error: 'Falha ao acessar arquivo do certificado: ' + (errResolve.message || errResolve),
      })
    }

    // Converte pfx → PEM (key + cert) via openssl
    let pem
    try {
      pem = c.pfxBytesToPem(pfxData.bytes, passphrase)
    } catch (errPem) {
      return e.json(400, {
        ok: false,
        error:
          'Falha ao preparar o certificado (.pfx): ' +
          (errPem.message || errPem) +
          '. Verifique se a senha está correta.',
      })
    }

    // ---------- 3) monta o XML da NFe (modelo 55, leiaute 4.00) ----------
    let xmlOut
    try {
      xmlOut = c.buildNfeXml(note, emitter, ambiente)
    } catch (errXml) {
      return e.json(400, {
        ok: false,
        error: 'Falha ao montar o XML da NFe: ' + (errXml.message || errXml),
      })
    }

    // Assina (XMLDSig enveloped, RSA-SHA1) — pure JS
    let signed
    try {
      signed = c.signXml(xmlOut.xml, pem.key, pem.cert)
    } catch (errSign) {
      return e.json(400, {
        ok: false,
        error: 'Falha ao assinar o XML da NFe: ' + (errSign.message || errSign),
      })
    }

    // Grava o XML assinado + ambiente na nota ANTES de transmitir
    try {
      note.set('xml_enviado', signed)
      note.set('ambiente', ambiente)
      note.set('numero_tentativas', (Number(note.get('numero_tentativas')) || 0) + 1)
      if (!note.get('number')) note.set('number', String(xmlOut.numero))
      if (!note.get('series')) note.set('series', String(xmlOut.serie))
      note.set('status', 'processando')
      $app.save(note)
    } catch (errSave) {
      return e.json(500, {
        ok: false,
        error: 'Falha ao salvar o XML assinado na nota: ' + (errSave.message || errSave),
      })
    }

    // ---------- 4) SOAP NFeAutorizacao4 ----------
    const urls = c.sefazUrl(ambiente)
    const soap = c.buildSoapEnvelope(signed, urls)

    let soapResp
    try {
      soapResp = c.soapSend(urls.nfeAutorizacao, soap, pem, urls.action)
    } catch (errSoap) {
      // Erro de COMUNICAÇÃO (sem credenciamento na SEFAZ, timeout, rede): registra
      // como 'erro' na nota com motivo legível e responde 200 ok:false.
      const motivo = 'Erro de comunicação com a SEFAZ: ' + (errSoap.message || errSoap)
      try {
        note.set('status', 'erro')
        note.set('motivo_rejeicao', motivo)
        $app.save(note)
      } catch (saveErr) {
        return e.json(500, {
          ok: false,
          error: motivo + ' (e falha ao registrar: ' + (saveErr.message || saveErr) + ')',
        })
      }
      return e.json(200, {
        ok: false,
        status: 'erro',
        motivo: motivo,
        note_id: note.id,
      })
    }

    // ---------- 5) interpreta o retorno ----------
    const parsed = c.parseAutorizacaoRet(soapResp)
    try {
      if (parsed.cStat === '100' || parsed.cStat === '104') {
        note.set('status', 'autorizada')
        note.set('access_key', xmlOut.chave)
        note.set('protocolo', parsed.nProt || '')
        note.set('recibo_numero', parsed.nRec || '')
        note.set('motivo_rejeicao', '')
        note.set('codigo_rejeicao', '')
        $app.save(note)
        return e.json(200, {
          ok: true,
          status: 'autorizada',
          protocolo: parsed.nProt,
          chave: xmlOut.chave,
          note_id: note.id,
        })
      }

      const motivo =
        parsed.xMotivo ||
        (parsed.cStat
          ? 'Rejeição ' + parsed.cStat
          : 'Resposta inesperada da SEFAZ (ambiente homologação sem credenciamento?).')
      const isRejeitada = parsed.cStat && parsed.cStat !== '105'
      note.set('status', isRejeitada ? 'rejeitada' : 'erro')
      note.set('motivo_rejeicao', motivo)
      note.set('codigo_rejeicao', parsed.cStat || '')
      note.set('recibo_numero', parsed.nRec || '')
      $app.save(note)
      return e.json(200, {
        ok: false,
        status: note.get('status'),
        motivo: motivo,
        cStat: parsed.cStat,
        note_id: note.id,
      })
    } catch (errParseSave) {
      return e.json(500, {
        ok: false,
        error: 'Falha ao gravar o retorno da SEFAZ: ' + (errParseSave.message || errParseSave),
      })
    }
  } catch (errFatal) {
    return e.json(500, {
      ok: false,
      error: 'Erro interno na transmissão: ' + (errFatal.message || String(errFatal)),
    })
  }
})
