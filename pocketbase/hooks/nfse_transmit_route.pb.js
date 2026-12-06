// NFS-e — PARTE 2: TRANSMISSÃO DIRETA ao Emissor Nacional (nfse.gov.br).
//
// Rota: POST /api/adomnis/nfse/transmit  body { noteId }
// Auth: Bearer <token PocketBase> (sessão válida, e.needsAdmin == false).
//
// Fluxo (tudo inline no callback — JSVM não permite declarações top-level
// fora de callbacks, "Hook scoping error"):
//   1) carrega a nota (nfse_notes) e confere posse (user/company);
//   2) carrega o CERTIFICADO A1 da empresa (nfse_certificates — Parte 1) e
//      DECIFRA a senha pelo MESMO caminho do on_nfse_certificate_write.js:
//      $security.decrypt(password_enc, NFS_E_CERT_SECRET|fallback);
//   3) lê o .pfx do storage, quebra a senha (openssl pkcs12 -in ... -passin
//      pass:... -nodes  → cert.pem + key.pem) e chama o webservice do
//      Emissor Nacional com $http.send (mTLS: httpClientKey/httpClientCert);
//   4) SUCESSO → grava na nota access_key (44), fiscal_number, xml_autorizado,
//      status autorizada, authorized_at  |  ERRO → mensagem CLARA do fisco,
//      nota permanece no estado anterior (nenhum write) para nova tentativa.
//
// A senha do .pfx NUNCA sai na resposta (password_enc é hidden no schema e o
// payload montado nunca é ecoado ao cliente).
//
// Campos escritos conferem com o schema: nfse_notes tem user_id, number,
// status, dps_payload, iss_value, iss_retained, cbs_value, ibs_value,
// tomador_data, service_description, service_code, competence_date,
// gross_value, net_value, receivable_id, access_key, fiscal_number,
// authorized_at, portal_protocol, company (+ xml_autorizado, migration 0059).
//
// ⚠ NÃO TROQUE o fallback 'adomnis-nfse-cert-v1': as senhas gravadas pela
// Parte 1 foram cifradas com ele quando o segredo não existia.

routerAdd(
  'POST',
  '/backend/v1/nfse/transmit',
  (e) => {
    const FALLBACK_KEY = 'adomnis-nfse-cert-v1'
    const emissorProd = 'https://webservice.nfse.gov.br/v2/nfse'
    const emissorHomo = 'https://webservice-hom.nfse.gov.br/v2/nfse'

    try {
      if (!e.auth || e.auth.id === '') {
        return e.json(401, { error: 'Sessão expirada — faça login novamente.' })
      }

      const noteId = String(e.requestInfo().body.noteId || '')
      if (noteId === '') {
        return e.json(400, { error: 'Informe noteId da nota a transmitir.' })
      }

      let note
      try {
        note = $app.findRecordById('nfse_notes', noteId)
      } catch (_) {
        return e.json(404, { error: 'Nota NFS-e não encontrada.' })
      }
      if (note.get('user_id') !== e.auth.id) {
        const noteCompany = String(note.get('company') || '')
        const userCompany = String(e.auth.get('company') || '')
        if (noteCompany === '' || noteCompany !== userCompany) {
          return e.json(403, { error: 'Você não tem permissão para transmitir esta nota.' })
        }
      }

      // Nota já autorizada: nada a fazer (idempotência — evita duplicar NFS-e).
      if (note.get('access_key') !== '') {
        return e.json(409, {
          error: 'Esta nota já foi autorizada pelo fisco (chave ' + note.get('access_key') + ').',
          alreadyAuthorized: true,
        })
      }

      // ---- 1) Emissor (dados do prestador + ambiente) ----
      let emitter = null
      try {
        emitter = $app.findFirstRecordByData('nfse_emitters', 'user_id', note.get('user_id'))
      } catch (_) {
        emitter = null
      }
      if (!emitter) {
        return e.json(400, {
          error:
            'Cadastre o emissor NFS-e (Empresa → NFS-e: razão social, CNPJ, IM e ambiente) antes de transmitir.',
        })
      }
      const ambiente = String(emitter.get('ambiente') || 'Homologação')
      const webserviceUrl = ambiente === 'Produção' ? emissorProd : emissorHomo
      const cnpj = String(emitter.get('cnpj') || '').replace(/\D/g, '')
      const inscMun = String(emitter.get('im') || '').replace(/\D/g, '')
      if (cnpj === '' || inscMun === '') {
        return e.json(400, {
          error:
            'Emissor sem CNPJ ou Inscrição Municipal — complete o cadastro em Empresa → NFS-e.',
        })
      }

      // ---- 2) Certificado A1 + senha decifrada ----
      let cert = null
      try {
        cert = $app.findFirstRecordByData('nfse_certificates', 'company', note.get('company') || '')
      } catch (_) {
        cert = null
      }
      if (!cert) {
        return e.json(400, {
          error: 'Certificado digital A1 (.pfx) não cadastrado para esta empresa.',
          code: 'NO_CERTIFICATE',
        })
      }
      const passwordEnc = String(cert.get('password_enc') || '')
      if (passwordEnc === '') {
        return e.json(400, {
          error:
            'Senha do certificado digital não cadastrada. Reenvie o .pfx com a senha em Empresa → Certificado Digital A1.',
          code: 'NO_PASSWORD',
        })
      }
      let pfxPassword = ''
      try {
        let key = FALLBACK_KEY
        try {
          if ($secrets.has('NFS_E_CERT_SECRET')) {
            key = $secrets.get('NFS_E_CERT_SECRET')
          }
        } catch (se) {
          console.log('nfse/transmit: NFS_E_CERT_SECRET indisponível, fallback:', se)
        }
        pfxPassword = $security.decrypt(passwordEnc, key)
      } catch (derr) {
        console.log('nfse/transmit: falha ao decifrar senha do certificado:', derr)
        return e.json(500, {
          error:
            'Não foi possível decifrar a senha do certificado (verifique o segredo NFS_E_CERT_SECRET).',
        })
      }

      let pfxPath = ''
      try {
        pfxPath = cert.fsys.filename('cert_file')
      } catch (ferr) {
        console.log('nfse/transmit: .pfx ausente no storage:', ferr)
        pfxPath = ''
      }
      if (pfxPath === '') {
        return e.json(500, {
          error:
            'Arquivo do certificado (.pfx) não encontrado no servidor — reenvie em Empresa → Certificado Digital A1.',
        })
      }

      // ---- 3) openssl pkcs12 → key + cert (o JSVM não abre PKCS#12 nativamente) ----
      const tmpBase = 'nfse_transmit_' + noteId + '_' + Date.now()
      const tmpPfxPath = '/tmp/' + tmpBase + '.pfx'
      const keyPath = '/tmp/' + tmpBase + '.key'
      const crtPath = '/tmp/' + tmpBase + '.crt'
      try {
        $os.writeFile(tmpPfxPath, $os.readFile(pfxPath))
        $os.exec(
          'openssl',
          'pkcs12',
          '-in',
          tmpPfxPath,
          '-passin',
          'pass:' + pfxPassword,
          '-nodes',
          '-out',
          keyPath,
          '-nocerts',
        )
        $os.exec(
          'openssl',
          'pkcs12',
          '-in',
          tmpPfxPath,
          '-passin',
          'pass:' + pfxPassword,
          '-nodes',
          '-nokeys',
          '-out',
          crtPath,
        )
      } catch (oerr) {
        console.log('nfse/transmit: openssl pkcs12 falhou (senha errada?):', oerr)
        try {
          $os.remove(tmpPfxPath)
        } catch (_) {}
        return e.json(400, {
          error:
            'Senha do certificado digital incorreta — o .pfx não pôde ser aberto. Corrija a senha em Empresa → Certificado Digital A1.',
          code: 'BAD_PASSWORD',
        })
      }

      // ---- 4) payload DPS (Padrão Nacional) ----
      const dps = {}
      try {
        dps = JSON.parse(note.getString('dps_payload') || '{}')
      } catch (jerr) {
        console.log('nfse/transmit: dps_payload inválido:', jerr)
        dps = {}
      }
      const tomador = {}
      try {
        tomador = JSON.parse(note.getString('tomador_data') || '{}')
      } catch (terr) {
        tomador = {}
      }
      // códigos fiscais do serviço (products.fiscal_* via sale_items da venda):
      // vêm DENTRO de dps_payload.dps.servico (montado na 0.0.175) — aqui só
      // normalizamos o que faltar com fallback do emissor.
      const servico = (dps && dps.servico) || {}
      if (!servico.codigoTributacaoNacional && servico.cIndOp === undefined) {
        servico.cIndOp = 1 // prestação em território nacional (padrão)
      }

      const payload = {
        pedidoInsercao: {
          chaveAcesso: null,
          inscricaoPrestador: inscMun,
          dps: {
            serie: String(dps.serie || '00001'),
            nDps: Number(note.get('number') || 0),
            dCompetencia: String(note.get('competence_date') || '').slice(0, 10),
            servico: servico,
            tomador: tomador,
            valores: dps.valores || {
              vServPrest: { vServ: Number(note.get('gross_value') || 0) },
              vTotTrib: { vTotNFSe: Number(note.get('net_value') || 0) },
            },
            infoPrestador: { cnpj: cnpj },
          },
        },
      }

      // ---- 5) chamada mTLS ao Emissor Nacional ----
      const bodyStr = JSON.stringify(payload)
      let resp
      try {
        resp = $http.send({
          url: webserviceUrl,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyStr,
          timeout: 60,
          httpClientKey: $os.readFile(keyPath),
          httpClientCert: $os.readFile(crtPath),
          httpClientCA: '',
        })
      } catch (herr) {
        console.log('nfse/transmit: erro de rede/SSL no webservice:', herr)
        return e.json(502, {
          error:
            'Não foi possível conectar ao webservice do Emissor Nacional (nfse.gov.br). Verifique a conexão do servidor e tente novamente.',
        })
      }
      try {
        $os.remove(tmpPfxPath)
        $os.remove(keyPath)
        $os.remove(crtPath)
      } catch (_) {}

      if (resp.statusCode >= 400) {
        console.log(
          'nfse/transmit: fisco devolveu',
          resp.statusCode,
          String(resp.raw).slice(0, 500),
        )
        return e.json(502, {
          error:
            'O Emissor Nacional recusou a transmissão (HTTP ' +
            resp.statusCode +
            '). Tente novamente; se persistir, use o fluxo assistido.',
        })
      }

      // ---- 6) parse da resposta (JSON do padrão nacional) ----
      let resposta = {}
      try {
        resposta = JSON.parse(resp.raw)
      } catch (perr) {
        console.log('nfse/transmit: resposta não-JSON:', String(resp.raw).slice(0, 500))
        return e.json(502, {
          error:
            'Resposta inválida do Emissor Nacional — tente novamente ou use o fluxo assistido.',
        })
      }
      const erros = (resposta.alertas || []).concat(resposta.erros || [])
      const isAutorizada = resposta.cpedf === true && resposta.nDps !== undefined
      const chaveAcesso = resposta.chaveAcesso
        ? String(resposta.chaveAcesso)
        : resposta.numeroAcesso
          ? String(resposta.numeroAcesso)
          : ''
      const numero = resposta.numero ? String(resposta.numero) : ''
      const xmlAutorizado = resposta.xml ? String(resposta.xml) : ''

      if (!isAutorizada || chaveAcesso === '') {
        let msg = ''
        if (erros.length > 0) {
          const first = erros[0]
          msg = String(first.descricao || first.descricaoAlerta || first.mensagem || '')
          const cod = String(first.codigo || '')
          if (cod !== '') msg = '[' + cod + '] ' + msg
          if (erros.length > 1)
            msg += ' (+' + (erros.length - 1) + ' erro(s) adicional(is) do fisco)'
        } else {
          msg =
            'O Emissor Nacional não autorizou a nota' +
            (resposta.status ? ' (status ' + resposta.status + ')' : '') +
            '.'
        }
        return e.json(422, { error: msg })
      }

      // ---- 7) sucesso: grava autorização na nota ----
      try {
        note.set('access_key', chaveAcesso.replace(/\D/g, ''))
        note.set('fiscal_number', numero)
        note.set('xml_autorizado', xmlAutorizado)
        note.set(
          'portal_protocol',
          ambiente === 'Produção'
            ? 'Produção — Emissor Nacional'
            : 'Homologação — Emissor Nacional',
        )
        note.set('status', 'autorizada')
        note.set('authorized_at', new Date().toISOString())
        $app.save(note)
      } catch (serr) {
        console.log('nfse/transmit: nota autorizada no fisco mas falha ao salvar:', serr)
        return e.json(500, {
          error:
            'A nota foi AUTORIZADA no fisco (chave ' +
            chaveAcesso +
            ', número ' +
            numero +
            '), mas houve falha ao gravar no ERP. Reenvie a transmissão para sincronizar.',
        })
      }
      // Incrementa a memória de numeração do emissor (padrão do hook de create).
      try {
        const n = Number(numero || 0)
        if (n > 0 && n > Number(emitter.get('last_note_number') || 0)) {
          emitter.set('last_note_number', n)
          $app.save(emitter)
        }
      } catch (_) {}

      return e.json(200, {
        ok: true,
        access_key: chaveAcesso,
        fiscal_number: numero,
        authorized_at: note.get('authorized_at'),
        ambiente: ambiente,
      })
    } catch (gerr) {
      console.log('nfse/transmit: erro inesperado:', gerr)
      return e.json(500, { error: 'Erro inesperado na transmissão da NFS-e — tente novamente.' })
    }
  },
  $apis.requireAuth(),
)
