// ============================================================================
// nfe_transmit_selftest.pb.js — SELFTEST DE CORRENTE INTEIRA da transmissão NFe
// Rota: POST /backend/v1/nfe/transmit-selftest  — corpo { sale_id, company_id }
//
// Executa EM SEQUÊNCIA as etapas da cadeia de transmissão, CADA UMA em
// try/catch próprio, e devolve UM JSON com o resultado de TODAS — não para no
// primeiro erro. NÃO transmite à SEFAZ (para antes, "pronto para assinar").
//
// Etapas:
//   1. venda + empresa + emissor NFe (ids)
//   2. certificado kind='nfe' (id, kind promovido ou não)
//   3. arquivo .pfx lido do disco (tamanho em bytes, prefixo hex)
//   4. módulo parser via globalThis (__p12CertLibExports → __pkcs12Exports)
//   5. abertura do .pfx (cascata de senhas do hook v2) — sem logar segredo
//   6. montagem do envelope 4.00 (reusa helpers de nfe_shared_helpers.pb.js)
//   7. NÃO transmite — relata "pronto para assinar/transmitir"
//
// JSVM (goja/PocketBase v0.36): nenhuma declaração top-level fora do callback
// (Hook scoping error); sem Map/Set/BigInt/arrow-spread/template literals em
// código sensível; JAMAIS o token de carga de módulo (deployer extrai e morre).
// Helpers compartilhadas vêm de nfe_shared_helpers.pb.js via globalThis.
// ============================================================================

routerAdd(
  'POST',
  '/backend/v1/nfe/transmit-selftest',
  (e) => {
    // ---------- helpers comuns (nfe_shared_helpers.pb.js via globalThis) ------
    var H = null
    var fonteHelpers = ''
    try {
      if (
        globalThis &&
        globalThis.__nfeSharedHelpers &&
        typeof globalThis.__nfeSharedHelpers.buildAccessKey === 'function'
      ) {
        H = globalThis.__nfeSharedHelpers
        fonteHelpers = 'globalThis.__nfeSharedHelpers'
      }
    } catch (errHelpers) {
      H = null
      fonteHelpers = 'erro: ' + String(errHelpers)
    }

    var stages = []
    var stage = function (n, fn) {
      var r = { etapa: n, ok: false, motivo: '', detalhe: {} }
      try {
        var out = fn(r)
        if (out && typeof out === 'object') {
          r.detalhe = out
          if (out.ok === false) {
            r.ok = false
            r.motivo = out.motivo || ''
          } else {
            r.ok = true
          }
        } else {
          r.ok = true
        }
      } catch (errStage) {
        r.ok = false
        r.motivo = 'exceção: ' + String(errStage).slice(0, 300)
      }
      stages.push(r)
      return r
    }

    var resultado = { ok: true, etapas: stages, pronto_para_transmitir: false }
    var etapaCont = { n: 0 }
    var guard = function () {
      etapaCont.n++
      return etapaCont.n
    }

    guard()
    // ---------- entrada ----------
    var saleId = ''
    var companyId = ''
    stage(1, function () {
      var info = e.requestInfo()
      var body = (info && info.body) || {}
      saleId = String(body.sale_id || '')
      companyId = String(body.company_id || '')
      if (!saleId) return { ok: false, motivo: 'sale_id obrigatório' }
      return { ok: true, fonte_helpers: fonteHelpers, sale_id: saleId, company_id: companyId }
    })
    if (!saleId) {
      return e.json(200, {
        ok: false,
        etapas: stages,
        etapas_falhas: [1],
        pronto_para_transmitir: false,
        resumo: 'sale_id obrigatório',
      })
    }

    // ---------- etapa 1: venda + empresa + emissor ----------
    var sale = null
    var company = null
    var emitter = null
    guard()
    stage(2, function () {
      if (!saleId) return { ok: false, motivo: 'sem sale_id' }
      try {
        sale = $app.findRecordById('sales', saleId)
      } catch (errSale) {
        sale = null
      }
      if (!sale) return { ok: false, motivo: 'venda não encontrada' }
      var saleCompany = String(sale.get('company') || '')
      if (!companyId) companyId = saleCompany
      try {
        company = $app.findRecordById('companies', companyId)
      } catch (errCompany) {
        company = null
      }
      if (!company) return { ok: false, motivo: 'empresa da venda não encontrada' }
      try {
        emitter = $app.findFirstRecordByFilter('nfe_emitters', 'company = {:c}', {
          c: company.get('id'),
        })
      } catch (errEmitter) {
        emitter = null
      }
      return {
        ok: true,
        sale: saleId,
        company: String(company.get('id')),
        emitter: emitter ? String(emitter.get('id')) : '(ausente)',
      }
    })

    // ---------- etapa 2: certificado kind='nfe' ----------
    var cert = null
    var promoveuKind = false
    guard()
    stage(3, function () {
      if (!company) return { ok: false, motivo: 'empresa ausente — etapa anterior falhou' }
      try {
        cert = $app.findFirstRecordByFilter('nfse_certificates', 'company = {:c} && kind = "nfe"', {
          c: company.get('id'),
        })
      } catch (errCert) {
        cert = null
      }
      var veioFallbackSemKind = false
      if (!cert) {
        try {
          cert = $app.findFirstRecordByFilter('nfse_certificates', 'company = {:c}', {
            c: company.get('id'),
          })
          veioFallbackSemKind = !!cert
        } catch (errCert2) {
          cert = null
        }
      }
      if (!cert) return { ok: false, motivo: 'certificado A1 NFe ausente para esta empresa' }
      var kindSalvo = String(cert.get('kind') || '')
      if (veioFallbackSemKind && kindSalvo !== 'nfe') {
        // Promove o kind para 'nfe' (mesma política do hook v2, mig 0092)
        try {
          cert.set('kind', 'nfe')
          $app.save(cert)
          promoveuKind = true
          kindSalvo = 'nfe'
        } catch (errPromove) {
          return {
            ok: false,
            motivo: 'certificado sem kind e promoção falhou: ' + String(errPromove),
          }
        }
      }
      return {
        ok: true,
        cert_id: String(cert.get('id') || ''),
        kind: kindSalvo,
        kind_promovido_agora: promoveuKind,
        veio_fallback_sem_kind: veioFallbackSemKind,
      }
    })

    // ---------- etapa 3: arquivo .pfx do disco ----------
    var pfxBytes = ''
    var toBytesPfx = function (raw) {
      if (typeof raw === 'string') {
        var outP = new Array(raw.length)
        for (var ip = 0; ip < raw.length; ip++) outP[ip] = raw.charCodeAt(ip) & 0xff
        return outP
      }
      return raw
    }
    guard()
    stage(4, function () {
      if (!cert) return { ok: false, motivo: 'certificado ausente — etapa anterior falhou' }
      var fname = String(cert.get('cert_file') || '')
      var caminho = ''
      var fonteLeitura = ''
      // $os.readFile em caminhos candidatos — MESMO padrão comprovado da rota
      // nfe/emitter (lê em pb_data/<baseFilesPath>/<arquivo> e
      // pb_data/storage/<colId>/<recId>/<arquivo>). cert.fs().get() NÃO existe
      // na JSVM do PocketBase v0.36 ($os.readDir/$os.readFile sim).
      try {
        if (fname) {
          var colId = ''
          try {
            colId = String(cert.collectionId || '')
          } catch (errCol1) {
            colId = ''
          }
          if (!colId) {
            try {
              colId = String(cert.collection().id || '')
            } catch (errCol2) {
              colId = ''
            }
          }
          var basePath = ''
          try {
            basePath = String(cert.baseFilesPath() || '')
          } catch (errBp) {
            basePath = ''
          }
          var cands = []
          if (basePath) {
            cands.push('pb_data/' + basePath + '/' + fname)
            cands.push(basePath + '/' + fname)
          }
          if (colId) cands.push('pb_data/storage/' + colId + '/' + cert.id + '/' + fname)
          cands.push('storage/' + fname)
          var tentados = []
          for (var ic = 0; ic < cands.length; ic++) {
            try {
              var b = $os.readFile(cands[ic])
              if (b && (typeof b.length !== 'number' || b.length > 0)) {
                pfxBytes = b
                caminho = cands[ic]
                fonteLeitura = '$os.readFile'
                break
              }
              tentados.push(cands[ic] + ':vazio')
            } catch (errRead) {
              tentados.push(cands[ic] + ':' + String(errRead).slice(0, 60))
            }
          }
          if (!pfxBytes) caminho = 'nenhum caminho tinha o arquivo: ' + tentados.join(' | ')
        }
      } catch (errFile) {
        caminho = 'leitura falhou: ' + String(errFile).slice(0, 120)
      }
      if (!pfxBytes) {
        try {
          var fname2 = String(cert.get('file_data') || '')
          if (fname2) {
            pfxBytes = fname2
            fonteLeitura = 'file_data'
            caminho = 'file_data'
          }
        } catch (errFile2) {
          pfxBytes = ''
        }
      }
      if (!pfxBytes)
        return { ok: false, motivo: 'arquivo .pfx não pôde ser lido (reenvie o certificado)' }
      var bytes = toBytesPfx(pfxBytes)
      var prefixo = ''
      try {
        for (var i = 0; i < 8 && i < bytes.length; i++)
          prefixo += ('0' + (bytes[i] & 0xff).toString(16)).slice(-2)
      } catch (errHex) {
        prefixo = ''
      }
      return {
        ok: true,
        fonte_leitura: fonteLeitura,
        caminho: caminho,
        tamanho_bytes: bytes.length,
        prefixo_hex: prefixo,
      }
    })

    // ---------- etapa 4: módulo parser (globalThis) ----------
    var pkcs12 = null
    guard()
    stage(5, function () {
      var fonte = ''
      var chaves = ''
      try {
        if (
          globalThis &&
          globalThis.__p12CertLibExports &&
          typeof globalThis.__p12CertLibExports.extractCertAndKeyFromPfx === 'function'
        ) {
          pkcs12 = globalThis.__p12CertLibExports
          fonte = 'globalThis.__p12CertLibExports (p12certlib.pb.js)'
        }
      } catch (errG1) {
        pkcs12 = null
      }
      try {
        if (
          !pkcs12 &&
          globalThis &&
          globalThis.__pkcs12Exports &&
          typeof globalThis.__pkcs12Exports.extractCertAndKeyFromPfx === 'function'
        ) {
          pkcs12 = globalThis.__pkcs12Exports
          fonte = 'globalThis.__pkcs12Exports (compat pkcs12.pb.js)'
        }
      } catch (errG2) {
        pkcs12 = null
      }
      try {
        chaves = pkcs12 ? Object.keys(pkcs12).join(',') : ''
      } catch (errKeys) {
        chaves = 'erro ao listar'
      }
      if (!pkcs12)
        return {
          ok: false,
          motivo: 'parser PKCS#12 indisponível (nenhuma globalThis tem extractCertAndKeyFromPfx)',
          fonte: '',
          chaves: chaves,
        }
      return { ok: true, fonte: fonte, chaves: chaves }
    })

    // ---------- etapa 5: abertura do .pfx (cascata de senhas) ----------
    var certAberto = null
    guard()
    stage(6, function () {
      if (!pkcs12) return { ok: false, motivo: 'parser ausente — etapa anterior falhou' }
      if (!pfxBytes) return { ok: false, motivo: 'arquivo .pfx ausente — etapa anterior falhou' }
      var tentativas = []
      try {
        var senhaDigitada = String(cert.get('password') || '')
        if (senhaDigitada)
          tentativas.push({ fonte: 'registro (texto plano)', valor: senhaDigitada })
      } catch (errP1) {}
      // password_enc cifrada: cascata de chaves de derivação — o hook gravador
      // pode ter usado sha256(secret+':nfse-cert-a1') OU sha256(secret) (sem
      // sufixo); testa AMBAS e ambos os nomes de secret (NFS_E_CERT_SECRET é o
      // nome oficial; NFE_CERT_SECRET era usado por versões antigas).
      try {
        var passwordEnc = String(cert.get('password_enc') || '')
        if (passwordEnc) {
          // __fallback__ NÃO é um secret cadastrado: é a chave de fallback fixa
          // 'adomnis-nfse-cert-v1' que o hook gravador (on_nfse_certificate_write.js)
          // usa QUANDO o secret NFS_E_CERT_SECRET não existe — com a MESMA
          // derivação sha256(s+':nfse-cert-a1').slice(0,32). O fallback direto
          // (a chave crua como senha) é coberto pela derivação 'secret direto'.
          var nomesSecret = ['NFS_E_CERT_SECRET', 'NFE_CERT_SECRET', '__fallback__']
          for (var ns = 0; ns < nomesSecret.length; ns++) {
            var rotuloSecret = nomesSecret[ns]
            var secretRaw = ''
            if (nomesSecret[ns] === '__fallback__') {
              rotuloSecret = 'fallback adomnis-nfse-cert-v1'
              secretRaw = 'adomnis-nfse-cert-v1'
            } else {
              secretRaw = $secrets.has(nomesSecret[ns]) ? $secrets.get(nomesSecret[ns]) : ''
            }
            if (!secretRaw) continue
            var derivacoes = [
              {
                der: 'sha256(s+sufixo)',
                val: String($security.sha256(secretRaw + ':nfse-cert-a1') || '').slice(0, 32),
              },
              { der: 'sha256(s)', val: String($security.sha256(secretRaw) || '').slice(0, 32) },
              { der: 'secret direto', val: String(secretRaw).slice(0, 32) },
            ]
            for (var dv = 0; dv < derivacoes.length; dv++) {
              var dec = ''
              try {
                dec = $security.decrypt(passwordEnc, derivacoes[dv].val)
              } catch (errDec) {
                dec = ''
              }
              if (dec)
                tentativas.push({
                  fonte: 'registro (cifrada ' + rotuloSecret + ', ' + derivacoes[dv].der + ')',
                  valor: dec,
                })
            }
          }
        }
      } catch (errP2) {}
      if (!tentativas.length)
        return { ok: false, motivo: 'senha do certificado não cadastrada no registro' }
      var ultimoErro = ''
      var senhaErrada = false
      for (var ti = 0; ti < tentativas.length; ti++) {
        var tent = tentativas[ti]
        try {
          var extraido = pkcs12.extractCertAndKeyFromPfx(toBytesPfx(pfxBytes), tent.valor)
          var abriu = !!extraido && !!extraido.key && !!extraido.cert
          if (abriu) {
            certAberto = extraido
            return {
              ok: true,
              senha_fonte: tent.fonte,
              senha_len: String(tent.valor).length,
              chave_presente: !!extraido.key,
              certificado_presente: !!extraido.cert,
              chave_len: String(extraido.key).length,
              cert_len: String(extraido.cert).length,
              chave_formato_pem: String(extraido.key).indexOf('-----BEGIN') === 0,
              cert_formato_pem: String(extraido.cert).indexOf('-----BEGIN CERTIFICATE') === 0,
            }
          }
          ultimoErro = 'extração sem ' + (!!(extraido && extraido.key) ? 'certificado' : 'chave')
        } catch (errPfx) {
          var msg = String(errPfx && errPfx.message ? errPfx.message : errPfx)
          ultimoErro = msg
          if (msg.indexOf('Senha errada') === 0) senhaErrada = true
        }
      }
      return {
        ok: false,
        motivo: senhaErrada
          ? 'senha incorreta (MAC do PKCS#12 não confere com nenhuma fonte de senha)'
          : 'PFX não abre: ' + String(ultimoErro).slice(0, 200),
        senha_fonte: '',
      }
    })

    // ---------- etapa 6: montagem do envelope 4.00 (sem transmitir) ----------
    guard()
    stage(7, function () {
      if (!H)
        return {
          ok: false,
          motivo: 'helpers compartilhadas indisponíveis (' + String(fonteHelpers) + ')',
        }
      if (!company) return { ok: false, motivo: 'empresa ausente — etapa anterior falhou' }
      if (!sale) return { ok: false, motivo: 'venda ausente — etapa anterior falhou' }
      var det = H.montarEnvelope400({
        company: company,
        sale: sale,
        emitter: emitter,
        saleId: saleId,
      })
      return {
        ok: !!det.ok,
        motivo: det.motivo || '',
        chave_len: String(det.chave || '').length,
        tamanho_xml: String(det.xml || '').length,
        prefixo_xml: String(det.xml || '').slice(0, 100),
        violacoes: det.violacoes || [],
      }
    })

    // ---------- final ----------
    var faltando = []
    for (var si = 0; si < stages.length; si++) {
      if (!stages[si].ok) faltando.push(stages[si].etapa)
    }
    resultado.etapas_falhas = faltando
    resultado.pronto_para_transmitir = faltando.length === 0
    resultado.ok = faltando.length === 0
    resultado.resumo = faltando.length
      ? 'FALHAS nas etapas: ' + faltando.join(', ')
      : 'corrente íntegra — pronto para assinar/transmitir'
    console.log(
      '[nfe selftest] ' + resultado.resumo + ' (sale=' + saleId + ' company=' + companyId + ')',
    )
    return e.json(200, resultado)
  },
  $apis.requireAuth(),
)
