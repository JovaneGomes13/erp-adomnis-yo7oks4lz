/**
 * ROTA /backend/v1/nfe/transmit — transmissão real da NFe (modelo 55) à SEFAZ
 * Ceará (homologação por padrão). Mesmo padrão de nfse_transmit_route.pb.js:
 * - hooks sem top-level (JSVM);
 * - json via getString + JSON.parse;
 * - certificado A1: reutiliza nfse_certificates (kind='nfe'), decripta com
 *   AES-32 (segredo + sufixo fixo idêntico ao hook on_nfse_certificate_write);
 * - openssl NUNCA na VM: o .pfx é extraído para PEM via $os.cmd openssl em
 *   tempDir (mesmo do hook de NFS-e) e a ASSINATURA XMLDSig é pure-JS
 *   (RSA-SHA1 com SHA-1/SHA-256 próprios — $security não expõe assinatura).
 * - Nunca lança: retorno 200 com ok:false e motivo legível.
 */
/// <reference path="../_pb_hooks/types.d.ts" />
routerAdd(
  'POST',
  '/backend/v1/nfe/transmit',
  (e) => {
    const c = require(`${__hooks}/nfe_crypto.js`)
    const info = $httpClient.newRequestInfo
    const _ = info

    try {
      const auth = e.request.info.get('auth')
      const user = e.auth
      if (!user || user.collection().name !== 'users') {
        return e.json(401, { ok: false, error: 'Sessão expirada. Faça login novamente.' })
      }
      const _auth = auth

      const bodyRaw = e.request.getBody ? e.request.getBody() : ''
      let body = {}
      try {
        body = JSON.parse(bodyRaw || '{}')
      } catch {
        return e.json(400, { ok: false, error: 'Corpo inválido (JSON esperado).' })
      }
      const noteId = String(body.note_id || '')
      if (!noteId) {
        return e.json(400, { ok: false, error: 'note_id é obrigatório.' })
      }

      // ---------- 1) carrega a nota ----------
      let note
      try {
        note = $app.findRecordById('nfe_notes', noteId)
      } catch {
        return e.json(404, { ok: false, error: 'Nota não encontrada.' })
      }
      if (note.company !== user.company && note.user_id !== user.id) {
        return e.json(403, { ok: false, error: 'Nota não pertence à sua empresa.' })
      }
      if (note.get('status') === 'autorizada') {
        return e.json(200, { ok: true, already: true, message: 'Nota já autorizada.' })
      }

      // ---------- 2) emissor + certificado ----------
      const emitterList = $app.findRecordsByFilter(
        'nfe_emitters',
        'company = {:c}',
        '-updated',
        1,
        0,
        { c: note.company || '' },
      )
      if (emitterList.length === 0) {
        return e.json(400, {
          ok: false,
          error: 'Emissor NFe não configurado. Preencha a tela do emissor antes de transmitir.',
        })
      }
      const emitter = emitterList[0]
      const ambiente = emitter.get('ambiente') || 'homologacao'

      const certList = $app.findRecordsByFilter(
        'nfse_certificates',
        'company = {:c} && kind = "nfe"',
        '-updated',
        1,
        0,
        { c: note.company || '' },
      )
      if (certList.length === 0) {
        return e.json(400, {
          ok: false,
          error: 'Certificado A1 (.pfx) não enviado. Faça o upload na tela do emissor NFe.',
        })
      }
      const certRec = certList[0]
      const passphrase = String(body.cert_password || '')
      if (!passphrase) {
        return e.json(400, { ok: false, error: 'Informe a senha do certificado.' })
      }

      // Decripta o .pfx (AES-32 idêntico ao on_nfse_certificate_write.js)
      let pfxB64 = ''
      try {
        pfxB64 = c.decryptPfxB64(String(certRec.get('file_data') || ''), passphrase)
      } catch (err) {
        return e.json(400, {
          ok: false,
          error:
            'Não foi possível decriptar o certificado — confira a senha. (' +
            (err.message || err) +
            ')',
        })
      }

      // pfx → PEM (key + cert) via openssl em tempDir (nunca nativo na VM)
      const pem = (() => {
        try {
          return c.pfxToPem(pfxB64, passphrase)
        } catch (err) {
          return { error: err.message || String(err) }
        }
      })()
      if (pem.error || !pem.key || !pem.cert) {
        return e.json(400, {
          ok: false,
          error:
            'Falha ao preparar o certificado (openssl): ' +
            (pem.error || 'PEM incompleto') +
            '. Confira se o .pfx e a senha estão corretos.',
        })
      }

      // ---------- 3) monta o XML da NFe (modelo 55, leiaute 4.00) ----------
      let xmlOut
      try {
        xmlOut = c.buildNfeXml(note, emitter, ambiente)
      } catch (err) {
        return e.json(400, {
          ok: false,
          error: 'Falha ao montar o XML da NFe: ' + (err.message || err),
        })
      }

      // Assina (XMLDSig enveloped, RSA-SHA1) — pure JS
      let signed
      try {
        signed = c.signXml(xmlOut.xml, pem.key, pem.cert)
      } catch (err) {
        return e.json(400, {
          ok: false,
          error: 'Falha ao assinar o XML: ' + (err.message || err),
        })
      }

      // Grava o XML assinado + ambiente na nota ANTES de transmitir
      try {
        note.set('xml_enviado', signed)
        note.set('ambiente', ambiente)
        note.set('numero_tentativas', (Number(note.get('numero_tentativas')) || 0) + 1)
        if (!note.get('number')) note.set('number', String(xmlOut.numero))
        if (!note.get('series')) note.set('series', String(xmlOut.serie))
        if (!note.get('status')) note.set('status', 'processando')
        $app.save(note)
      } catch (err) {
        return e.json(500, {
          ok: false,
          error: 'Falha ao salvar o XML na nota: ' + (err.message || err),
        })
      }

      // ---------- 4) SOAP NFeAutorizacao4 ----------
      const urls = c.sefazUrl(ambiente)
      const soap = c.buildSoapEnvelope(signed, urls)

      let soapResp
      try {
        soapResp = c.soapSend(urls.nfeAutorizacao, soap, pem, urls.action)
      } catch (err) {
        // Erro de COMUNICAÇÃO (sem credenciamento, timeout, rede): registra
        // como 'erro' na nota — motivo visível — e responde 200 ok:false.
        const motivo = 'Erro de comunicação com a SEFAZ: ' + (err.message || err)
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
        return e.json(200, { ok: false, status: 'erro', motivo })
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
          })
        }
        const motivo =
          parsed.xMotivo ||
          (parsed.cStat
            ? 'Rejeição ' + parsed.cStat
            : 'Resposta inesperada da SEFAZ (homologação sem credenciamento?).')
        note.set('status', parsed.cStat && parsed.cStat !== '105' ? 'rejeitada' : 'erro')
        note.set('motivo_rejeicao', motivo)
        note.set('codigo_rejeicao', parsed.cStat || '')
        note.set('recibo_numero', parsed.nRec || '')
        $app.save(note)
        return e.json(200, { ok: false, status: note.get('status'), motivo, cStat: parsed.cStat })
      } catch (err) {
        return e.json(500, {
          ok: false,
          error: 'Falha ao gravar o retorno da SEFAZ: ' + (err.message || err),
        })
      }
    } catch (err) {
      // Última linha de defesa: nunca crasha a rota.
      return e.json(500, {
        ok: false,
        error: 'Erro interno na transmissão: ' + (err.message || String(err)),
      })
    }
  },
  'nfe_transmit',
)
