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
//   4. módulo parser via globalThis (__pkcs12Exports preferida → __p12CertLibExports último recurso)
//   5. abertura do .pfx (cascata de senhas do hook v2) — sem logar segredo
//   6. montagem do envelope 4.00 (reusa helpers de nfe_shared_helpers.pb.js)
//   7. NÃO transmite — relata "pronto para assinar/transmitir"
//
// JSVM (goja/PocketBase v0.36): nenhuma declaração top-level fora do callback
// (Hook scoping error); sem Map/Set/BigInt/arrow-spread/template literals em
// código sensível; JAMAIS o token de carga de módulo (deployer extrai e morre).
// Helpers compartilhadas vêm de nfe_shared_helpers.pb.js via globalThis.
// ============================================================================

// ---------------------------------------------------------------------------
// Rota GET de diagnóstico (0.0.392): $os.readDir('.') + caminhos candidatos
// para os arquivos-biblioteca + teste de carga (eval) + etapas 5–7 de pé.
// Retorna o JSON completo no corpo da resposta (não depende do nfe_diag).
// TEMPORÁRIA — remover quando o caminho estiver confirmado.
// ---------------------------------------------------------------------------
routerAdd('GET', '/backend/v1/nfe/transmit-selftest-debug', (e) => {
  var out = { pb_hooks: [], raiz: [], candidatos: {}, carga: {}, etapas: {}, probe: {} }
  // 0.0.392 — o readDir da JSVM devolve DirEntry (métodos, não propriedades);
  // String(entry.name) devolve reflect.methodValueCall — o nome real precisa de
  // um field getter. Testa alguns padrões e devolve o JSON bruto como fallback.
  try {
    var l0 = $os.readDir('pb_hooks')
    if (l0 && l0.length > 0) {
      var e0 = l0[0]
      var probe = {}
      try {
        probe.json = JSON.stringify(e0)
      } catch (eP1) {}
      try {
        probe.constructor = String(e0.constructor)
      } catch (eP2) {}
      try {
        var nm = e0.name
        probe.name_call = typeof nm === 'function' ? String(nm()) : String(nm)
      } catch (eP3) {}
      out.probe = probe
      // caminho alternativo: $os.readFile no DIRETÓRIO devolve o erro com o
      // nome? Não — mas $os.readDir de novo com String(dir) pode. Fallback: se
      // probe não revelou nome, tenta e0.name() com call explícito.
      if (!String(probe.name_call || '').match(/[.]/)) {
        try {
          out.probe.name_fn = String(e0['name'].apply(e0))
        } catch (eP4) {}
        try {
          out.probe.Name_fn = String(e0['Name'].apply(e0))
        } catch (eP5) {}
        try {
          out.probe.Base_fn = String(e0['Base'].apply(e0))
        } catch (eP6) {}
      }
    }
  } catch (errProbe) {
    out.probe = 'erro: ' + String(errProbe).slice(0, 200)
  }
  var nomeDe = function (it) {
    try {
      if (typeof it === 'string') return it
      if (it && typeof it === 'object') {
        var ks = Object.keys(it)
        if (ks.length) return 'keys:' + ks.join('|')
        if (typeof it.name === 'function') return String(it.name())
        if (typeof it.Name === 'function') return String(it.Name())
        if (typeof it.name === 'string') return it.name
        if (typeof it.String === 'function') return String(it.String())
        return 'vazio:' + String(it)
      }
      return String(it)
    } catch (errN) {
      return 'ERR:' + String(errN).slice(0, 40)
    }
  }
  try {
    out.raiz = JSON.stringify($os.readDir('.')).slice(0, 1200)
  } catch (errLs) {
    out.raiz = 'erro: ' + String(errLs).slice(0, 200)
  }
  try {
    var lh = $os.readDir('pb_hooks')
    var nomes = []
    for (var i = 0; i < lh.length && i < 80; i++) {
      try {
        nomes.push(String(lh[i].name))
      } catch (errNm) {
        nomes.push('ERR:' + String(errNm).slice(0, 40))
      }
    }
    out.pb_hooks = nomes
  } catch (errLh) {
    out.pb_hooks = 'erro: ' + String(errLh).slice(0, 200)
  }
  var cands = [
    'pb_hooks',
    'hooks',
    'pocketbase/hooks',
    'pb_hooks/nfe_shared_helpers.pb.js',
    'hooks/nfe_shared_helpers.pb.js',
    'pocketbase/hooks/nfe_shared_helpers.pb.js',
    'pb_hooks/p12certlib.pb.js',
    'hooks/p12certlib.pb.js',
    'pb_hooks/pkcs12_pb.pb.js',
    'pb_hooks/pkcs12.pb.js',
  ]
  for (var c = 0; c < cands.length; c++) {
    try {
      var b = $os.readFile(cands[c])
      var len = 0
      if (typeof b === 'string') len = b.length
      else if (b && b.length) len = b.length
      out.candidatos[cands[c]] = len > 0 ? 'ok len=' + len : 'vazio'
      if (len > 0) {
        var isHelpers = cands[c].indexOf('nfe_shared_helpers') >= 0
        try {
          ;(0, eval)(b)
          var g
          if (isHelpers) {
            g = globalThis.__nfeSharedHelpers
          } else {
            // 0.0.403 — pkcs12 primeiro (algoritmos provados); p12certlib último recurso
            g =
              (globalThis.__pkcs12Exports &&
              typeof globalThis.__pkcs12Exports.extractCertAndKeyFromPfx === 'function'
                ? globalThis.__pkcs12Exports
                : null) ||
              (globalThis.__p12CertLibExports &&
              typeof globalThis.__p12CertLibExports.extractCertAndKeyFromPfx === 'function'
                ? globalThis.__p12CertLibExports
                : null)
          }
          out.carga[cands[c]] = g
            ? 'registrado: ' + Object.keys(g).slice(0, 3).join(',')
            : 'eval ok mas global ausente'
        } catch (errEv) {
          out.carga[cands[c]] = 'eval falhou: ' + String(errEv).slice(0, 150)
        }
      }
    } catch (errCand) {
      out.candidatos[cands[c]] = 'falhou: ' + String(errCand).slice(0, 80)
    }
  }
  // etapas 5–7 de pé com o que tiver sido carregado
  try {
    var pk =
      (globalThis.__pkcs12Exports &&
      typeof globalThis.__pkcs12Exports.extractCertAndKeyFromPfx === 'function'
        ? globalThis.__pkcs12Exports
        : null) ||
      (globalThis.__p12CertLibExports &&
      typeof globalThis.__p12CertLibExports.extractCertAndKeyFromPfx === 'function'
        ? globalThis.__p12CertLibExports
        : null)
    out.etapas.parser = pk ? 'ok' : 'ausente'
    var Hh = globalThis.__nfeSharedHelpers || null
    out.etapas.helpers = Hh ? 'ok: ' + Object.keys(Hh).length + ' fns' : 'ausente'
    if (pk && Hh) {
      try {
        var chave = Hh.buildAccessKey('23', '26', '55', '1', '1', '1', '00000000000191')
        out.etapas.chave = chave
      } catch (errK) {
        out.etapas.chave = 'erro: ' + String(errK).slice(0, 120)
      }
    }
  } catch (errEt) {
    out.etapas.erro = String(errEt).slice(0, 200)
  }
  return e.json(200, out)
})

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
    // 0.0.392 — helpers SOB DEMANDA: o runtime não executa arquivos-biblioteca
    // no boot, então o globalThis.__nfeSharedHelpers nunca chega preenchido.
    // Lê o .pb.js do disco e executa com o avaliador da VM (a IIFE registra em
    // globalThis). Mesmo padrão comprovado da leitura do .pfx ($os.readFile).
    // 0.0.397 — disco SEMPRE primeiro: um globalThis de execução anterior (a
    // JSVM pode persistir globals entre execuções) conteria o código VELHO e o
    // deploy novo nunca seria avaliado (prova: nfe_diag 18:36, post-deploy,
    // ainda com a mensagem do parser antigo).
    if (true) {
      // 0.0.394b — caminhos candidatos: o deployer RENOMEIA os arquivos em
      // pb_hooks/ (slug: pontos internos viram underscore, mantém a extensão
      // final) — nfe_shared_helpers.pb.js chega ao disco como
      // nfe_shared_helpers_pb.pb.js (prova: probe da rota de debug,
      // log_client_error.pb.js → log_client_error_pb.pb.js).
      var candsH = ['pb_hooks/nfe_shared_helpers_pb.pb.js', 'pb_hooks/nfe_shared_helpers.pb.js']
      // 0.0.394b — $os.readFile devolve []byte do Go, NÃO string na JSVM: o
      // typeof === 'string' pulava o conteúdo lido em silêncio (prova: etapa 1
      // do selftest, 17:58 — candidato 1 (pb.js do disco) não lançou erro e
      // também não carregou). Converte byte a byte antes do eval.
      var toTextoJs = function (raw) {
        if (raw == null) return ''
        if (typeof raw === 'string') return raw
        try {
          var n = Number(raw.length) || 0
          var outTxt = ''
          for (var ix = 0; ix < n; ix++) outTxt += String.fromCharCode(Number(raw[ix]) & 0xff)
          return outTxt
        } catch (errTxt) {
          return ''
        }
      }
      for (var ch = 0; ch < candsH.length && !H; ch++) {
        try {
          var srcH = toTextoJs($os.readFile(candsH[ch]))
          if (srcH.length > 100) {
            ;(0, eval)(srcH)
            if (
              globalThis &&
              globalThis.__nfeSharedHelpers &&
              typeof globalThis.__nfeSharedHelpers.buildAccessKey === 'function'
            ) {
              H = globalThis.__nfeSharedHelpers
              fonteHelpers = 'eval sob demanda (' + candsH[ch] + ')'
            } else {
              fonteHelpers = 'eval ok mas globalThis não registr (' + candsH[ch] + ')'
            }
          } else {
            fonteHelpers = 'leitura curta (' + candsH[ch] + ', len=' + srcH.length + ')'
          }
        } catch (errEvalH) {
          fonteHelpers = 'eval falhou em ' + candsH[ch] + ': ' + String(errEvalH).slice(0, 120)
        }
      }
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
      // 0.0.403 — PRECEDÊNCIA INVERTIDA: pkcs12.pb.js (__pkcs12Exports) tem os
      // algoritmos PROVADOS corretos (selftest interno ok); p12certlib
      // (__p12CertLibExports) tem constantes de hash corrompidas e fica só como
      // ÚLTIMO recurso.
      try {
        if (
          globalThis &&
          globalThis.__pkcs12Exports &&
          typeof globalThis.__pkcs12Exports.extractCertAndKeyFromPfx === 'function'
        ) {
          pkcs12 = globalThis.__pkcs12Exports
          fonte = 'globalThis.__pkcs12Exports (pkcs12.pb.js)'
        }
      } catch (errG1) {
        pkcs12 = null
      }
      try {
        if (
          !pkcs12 &&
          globalThis &&
          globalThis.__p12CertLibExports &&
          typeof globalThis.__p12CertLibExports.extractCertAndKeyFromPfx === 'function'
        ) {
          pkcs12 = globalThis.__p12CertLibExports
          fonte = 'globalThis.__p12CertLibExports (p12certlib.pb.js, último recurso)'
        }
      } catch (errG2) {
        pkcs12 = null
      }
      // 0.0.396b — fallback de var global vazada do eval: se o script avaliado
      // rodou até a declaração `var pkcs12Exports` mas morreu ANTES da atribuição
      // em globalThis, o próprio `var` vira propriedade do global object da JSVM.
      try {
        if (
          !pkcs12 &&
          globalThis &&
          globalThis.pkcs12Exports &&
          typeof globalThis.pkcs12Exports.extractCertAndKeyFromPfx === 'function'
        ) {
          pkcs12 = globalThis.pkcs12Exports
          fonte = 'globalThis.pkcs12Exports (var vazada do eval)'
        }
      } catch (errG3) {
        pkcs12 = null
      }
      // 0.0.392 — parser SOB DEMANDA: o runtime não executa arquivos-biblioteca
      // no boot, então globalThis nunca chega preenchido. Lê o .pb.js do disco e
      // executa com o avaliador da VM (mesmo padrão do hook v2). O token de
      // carga de módulo não aparece no fonte (o eval usa o que está no arquivo).
      // 0.0.397 — reavalia SEMPRE do disco: um globalThis.__p12CertLibExports de
      // execução anterior persiste na JSVM com o código VELHO (prova: nfe_diag
      // 18:36, post-deploy, ainda com "AuthSafe não é encryptedData" do parser
      // antigo). O eval do disco re-registra e sobrescreve com o código novo.
      if (true) {
        pkcs12 = null
        var fonte = ''
        // 0.0.403 — PRECEDÊNCIA INVERTIDA (reavalia SEMPRE do disco):
        // 1º pkcs12.pb.js (deployer renomeia para pkcs12_pb.pb.js — algoritmos
        // provados corretos); 2º p12certlib.pb.js → p12certlib_pb.pb.js (hashes
        // corrompidos, só como ÚLTIMO recurso).
        var candsP12 = [
          'pb_hooks/pkcs12_pb.pb.js',
          'pb_hooks/pkcs12.pb.js',
          'pb_hooks/p12certlib_pb.pb.js',
          'pb_hooks/p12certlib.pb.js',
        ]
        for (var cp = 0; cp < candsP12.length && !pkcs12; cp++) {
          try {
            var srcP12 = toTextoJs($os.readFile(candsP12[cp]))
            if (srcP12.length > 100) {
              ;(0, eval)(srcP12)
              var gPK = globalThis.__pkcs12Exports
              var gCL = globalThis.__p12CertLibExports
              if (gPK && typeof gPK.extractCertAndKeyFromPfx === 'function') {
                pkcs12 = gPK
                fonte = 'eval sob demanda (' + candsP12[cp] + ' → __pkcs12Exports)'
              } else if (gCL && typeof gCL.extractCertAndKeyFromPfx === 'function') {
                pkcs12 = gCL
                fonte =
                  'eval sob demanda (' + candsP12[cp] + ' → __p12CertLibExports, último recurso)'
              }
            }
          } catch (errEvalP12) {
            fonte = 'eval falhou em ' + candsP12[cp] + ': ' + String(errEvalP12).slice(0, 120)
          }
        }
      }
      try {
        chaves = pkcs12 ? Object.keys(pkcs12).join(',') : ''
      } catch (errKeys) {
        chaves = 'erro ao listar'
      }
      // 0.0.408 — roda o selftest de vetores do parser carregado e embute o
      // resultado no detail da etapa 5: o nfe_diag prova cada vetor (got/want)
      // sem depender do console dos hooks (volátil e truncado).
      var vetores = ''
      try {
        if (pkcs12 && typeof pkcs12.pkcs12SelfTest === 'function') {
          var falhasV = pkcs12.pkcs12SelfTest()
          vetores = falhasV && falhasV.length > 0 ? 'FALHAS: ' + falhasV.join(' | ') : 'ok 12/12'
        } else {
          vetores = 'selftest indisponível no parser carregado (' + String(fonte) + ')'
        }
      } catch (errVet) {
        vetores = 'erro: ' + String(errVet).slice(0, 160)
      }
      if (!pkcs12)
        return {
          ok: false,
          motivo:
            'parser PKCS#12 indisponível (nenhuma globalThis tem extractCertAndKeyFromPfx) — última fonte: ' +
            String(fonte || 'nenhuma tentativa concluída').slice(0, 160),
          fonte: String(fonte || ''),
          chaves: chaves,
        }
      return { ok: true, fonte: fonte, chaves: chaves, vetores: vetores }
    })

    // 0.0.396 — PROVA: bytes do parser no disco, chaves de globalThis e o
    // resultado do eval do candidato 1 (o único caminho que pode conter o
    // parser). Motivos nomeados, sem adivinhação.
    var fonteEtapa5 = ''
    try {
      var srcP12Len = -1
      try {
        var srcP12Raw2 = $os.readFile('pb_hooks/p12certlib_pb.pb.js')
        var srcP12Txt2 = toTextoJs(srcP12Raw2)
        srcP12Len = srcP12Txt2.length
      } catch (errP12Len) {
        srcP12Len = -2
      }
      var gk = []
      try {
        var ksGk = Object.keys(globalThis || {})
        for (var igk = 0; igk < ksGk.length; igk++) {
          if (ksGk[igk].indexOf('p12') >= 0 || ksGk[igk].indexOf('pkcs') >= 0) gk.push(ksGk[igk])
        }
      } catch (errGk) {}
      var regPos = -1
      var regCtxt = ''
      if (srcP12Len > 100) {
        try {
          var srcP12Raw3 = $os.readFile('pb_hooks/p12certlib_pb.pb.js')
          var srcP12Txt3 = toTextoJs(srcP12Raw3)
          regPos = srcP12Txt3.indexOf('__p12CertLibExports')
          if (regPos >= 0) regCtxt = srcP12Txt3.slice(Math.max(0, regPos - 120), regPos + 140)
        } catch (errP12Idx) {}
        try {
          ;(0, eval)(srcP12Txt3)
        } catch (errEv2) {}
        var pos2 = -1
        try {
          pos2 = globalThis.__p12CertLibExports ? 1 : 0
        } catch (errPos2) {
          pos2 = -3
        }
        if (!pkcs12)
          pkcs12 =
            pos2 === 1 &&
            globalThis.__p12CertLibExports &&
            typeof globalThis.__p12CertLibExports.extractCertAndKeyFromPfx === 'function'
              ? globalThis.__p12CertLibExports
              : null
        fonteEtapa5 =
          'bytes=' +
          String(srcP12Len) +
          ' regPos=' +
          String(regPos) +
          ' pos=' +
          String(pos2) +
          ' globals=' +
          gk.join('|')
      } else {
        fonteEtapa5 = 'bytes=' + String(srcP12Len) + ' globals=' + gk.join('|')
      }
      console.log('[nfe selftest] etapa5 prova: ' + fonteEtapa5)
    } catch (errFonte) {
      fonteEtapa5 = 'erro: ' + String(errFonte).slice(0, 120)
    }
    console.log('[nfe selftest] etapa5 resultado: pkcs12=' + String(!!pkcs12) + ' | ' + fonteEtapa5)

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
    var det7 = null
    stage(7, function () {
      if (!H)
        return {
          ok: false,
          motivo: 'helpers compartilhadas indisponíveis (' + String(fonteHelpers) + ')',
        }
      if (!company) return { ok: false, motivo: 'empresa ausente — etapa anterior falhou' }
      if (!sale) return { ok: false, motivo: 'venda ausente — etapa anterior falhou' }
      det7 = H.montarEnvelope400({
        company: company,
        sale: sale,
        emitter: emitter,
        saleId: saleId,
      })
      return {
        ok: !!det7.ok,
        motivo: det7.motivo || '',
        chave_len: String(det7.chave || '').length,
        tamanho_xml: String(det7.xml || '').length,
        prefixo_xml: String(det7.xml || '').slice(0, 100),
        violacoes: det7.violacoes || [],
      }
    })

    // ---------- etapa 8 (Peça 2b): assinatura XMLDSig + verificador local ----------
    // 0.0.409 — assina o infNFe da etapa 7 (RSA-SHA1 PKCS#1 v1.5 + C14N + digest
    // SHA-1) com a chave privada extraída na etapa 6 e VALIDA localmente: digest
    // recalculado vs DigestValue e RSA real do SignedInfo com a chave PÚBLICA do
    // certificado. Nada sai daqui — zero rede.
    var D = null
    guard()
    stage(8, function () {
      if (!det7 || !det7.ok || !det7.xml)
        return { ok: false, motivo: 'envelope 4.00 ausente — etapa 7 falhou' }
      if (!certAberto || !certAberto.key || !certAberto.cert)
        return { ok: false, motivo: 'chave/certificado ausentes — etapa 6 falhou' }
      // carregamento do módulo SEMPRE do disco (mesmo padrão das etapas 5/7):
      // o runtime não executa bibliotecas no boot e globalThis velho teria
      // código antigo.
      // 0.0.413 — o nome em underscore é a renomeação FEITA PELO DEPLOYER e pode
      // ficar velho no disco (rodada 0.0.412 provou isso: o ar avaliava uma cópia
      // antiga e os vetores bigint mostravam lixo que a árvore nem produz). Nome
      // da árvore (fonte da verdade) primeiro, renomeação só como fallback.
      var candsD = ['pb_hooks/nfe_xmldsig.pb.js', 'pb_hooks/nfe_xmldsig_pb.pb.js']
      var fonteD = ''
      for (var cd = 0; cd < candsD.length && !D; cd++) {
        try {
          var srcD = toTextoJs($os.readFile(candsD[cd]))
          if (srcD.length > 100) {
            ;(0, eval)(srcD)
            if (
              globalThis &&
              globalThis.__nfeXmlDsig &&
              typeof globalThis.__nfeXmlDsig.signInfNFe === 'function'
            ) {
              D = globalThis.__nfeXmlDsig
              fonteD = 'eval sob demanda (' + candsD[cd] + ')'
            } else {
              fonteD = 'eval ok mas globalThis.__nfeXmlDsig ausente (' + candsD[cd] + ')'
            }
          } else {
            fonteD = 'leitura curta (' + candsD[cd] + ', len=' + srcD.length + ')'
          }
        } catch (errEvalD) {
          fonteD = 'eval falhou em ' + candsD[cd] + ': ' + String(errEvalD).slice(0, 120)
        }
      }
      if (!D)
        return {
          ok: false,
          motivo:
            'módulo XMLDSig indisponível — ' + String(fonteD || 'nenhuma tentativa').slice(0, 160),
        }
      // 1) vetores internos do módulo (hashes, big-int, C14N)
      // 0.0.424 — a versão dos vetores vem de D.versaoVetores() (valor nomeado,
      // fora da lista de falhas): qualquer entrada na lista AGORA é falha real
      // de vetor. Compat: cópia velha da VM (sem versaoVetores) ainda pode
      // trazer o marcador 'bi-vetor-versao=NNNN' no fim da lista — reconhecido
      // e removido antes de vetoresOk (a lista falha só com vetor de verdade).
      var versaoVetores = ''
      var vetores = ''
      try {
        if (typeof D.versaoVetores === 'function') versaoVetores = String(D.versaoVetores() || '')
      } catch (errVvD) {}
      try {
        var falhasD = D.dsigSelfTest()
        if (falhasD && falhasD.length > 0) {
          var ult = falhasD[falhasD.length - 1]
          if (String(ult).indexOf('bi-vetor-versao=') === 0) {
            if (!versaoVetores) versaoVetores = String(ult).split('=')[1] || ''
            falhasD = falhasD.slice(0, falhasD.length - 1)
          }
          vetores = falhasD.length > 0 ? 'FALHAS: ' + falhasD.join(' | ') : 'ok todos os vetores'
        } else {
          vetores = 'ok todos os vetores'
        }
      } catch (errVetD) {
        vetores = 'erro: ' + String(errVetD).slice(0, 160)
      }
      // 2) aritmética com a chave REAL (n=p·q, modPow roundtrip, micro-RSA)
      var reais = null
      try {
        reais = D.rsaRealKeyChecks(certAberto.key, certAberto.cert)
      } catch (errReal) {
        reais = { ok: false, motivo: String(errReal).slice(0, 160) }
      }
      // 3) assina o infNFe da etapa 7 (não altera det7 — nada transmite)
      var ass = null
      try {
        ass = D.signInfNFe(det7.xml, certAberto.key, certAberto.cert)
      } catch (errAss) {
        return {
          ok: false,
          motivo: 'exceção ao assinar: ' + String(errAss).slice(0, 140),
          fonte_modulo: fonteD,
          vetores: vetores,
          aritmetica_chave_real: reais,
        }
      }
      // 4) verificador local: digest + RSA pública sobre o XML assinado
      var ver = null
      try {
        ver = D.verifyInfNFeSignature(ass.assinado, certAberto.cert)
      } catch (errVer8) {
        return {
          ok: false,
          motivo: 'exceção no verificador local: ' + String(errVer8).slice(0, 140),
          fonte_modulo: fonteD,
          vetores: vetores,
          aritmetica_chave_real: reais,
        }
      }
      // 0.0.418 — contagem de vetores é do módulo (count-agnostic: vetores novos
      // não derrubam a etapa); a prova da etapa é o verificador + aritmética.
      var vetoresOk = vetores.indexOf('FALHAS') !== 0 && vetores.indexOf('erro:') !== 0
      var okFinal = !!ver.ok && vetoresOk && !!reais.ok
      // 0.0.421 — TAREFA (1): primeiro/último 16 bytes hex do bloco RECUPERADO
      // vs ESPERADO no console do cron (via detail no nfe_diag), mesmo com a
      // etapa ok — divergência fica visível sem precisar de falha.
      try {
        console.log(
          '[nfe et8] blocos: em_head=' +
            String((ver && ver.em_head_hex) || '') +
            ' em_tail=' +
            String((ver && ver.em_tail_hex) || '') +
            ' exp_head=' +
            String((ver && ver.exp_head_hex) || '') +
            ' exp_tail=' +
            String((ver && ver.exp_tail_hex) || '') +
            ' head_igual=' +
            String((ver && ver.head_igual) !== undefined ? ver.head_igual : '') +
            ' tail_igual=' +
            String((ver && ver.tail_igual) !== undefined ? ver.tail_igual : '') +
            ' first_div=' +
            String((ver && ver.first_div) !== undefined ? ver.first_div : '') +
            ' selfcheck_ok=' +
            String(!!(ass && ass.selfcheck_rsa && ass.selfcheck_rsa.ok)),
        )
      } catch (errLogB) {}
      // 0.0.411 — diagnóstico CURTO (3 linhas < 200 chars) só quando falha: o
      // detail do nfe_diag chega truncado na leitura da plataforma e o log é a
      // única via para o rsa_motivo e a aritmética da chave real.
      if (!okFinal) {
        var siIguais =
          String(ass.signedinfo_digest_hex || '') === String(ver.signedinfo_digest_hex || '')
        console.log(
          '[nfe et8] FALHA digest_ok=' +
            String(ver.digest_ok) +
            ' rsa_ok=' +
            String(ver.rsa_ok) +
            ' uri_ok=' +
            String(ver.uri_ok) +
            ' si_iguais=' +
            String(siIguais) +
            ' em_head=' +
            String(ver.em_head_hex || '').slice(0, 16) +
            ' rsa_motivo=' +
            String(ver.rsa_motivo || ver.motivo || '(vazio)').slice(0, 60),
        )
        console.log('[nfe et8] reais: ' + JSON.stringify(reais).slice(0, 180))
        try {
          var prD = D.parseRsaPrivateKey(certAberto.key)
          var puD = D.rsaPubFromCertPem(certAberto.cert)
          var nIguais = prD.n.length === puD.n.length
          if (nIguais) {
            for (var ib8 = 0; ib8 < prD.n.length; ib8++) {
              if (prD.n[ib8] !== puD.n[ib8]) {
                nIguais = false
                break
              }
            }
          }
          var eHead = ''
          for (var ie8 = 0; ie8 < 4 && ie8 < puD.e.length; ie8++)
            eHead += ('0' + (puD.e[ie8] & 0xff).toString(16)).slice(-2)
          console.log(
            '[nfe et8] chaves priv_n_len=' +
              prD.n.length +
              ' pub_n_len=' +
              puD.n.length +
              ' n_iguais=' +
              String(nIguais) +
              ' pub_e=' +
              eHead +
              ' priv_d_len=' +
              prD.d.length,
          )
        } catch (errCh8) {}
      }
      return {
        ok: okFinal,
        motivo: okFinal
          ? 'assinatura XMLDSig gerada e verificada localmente (digest + RSA-SHA1 pública)'
          : ver.ok
            ? 'assinatura ok mas vetores/aritmética falharam (' + String(vetores) + ')'
            : 'verificação local falhou: ' +
              String(ver.motivo || ver.rsa_motivo || '(vazio)').slice(0, 140),
        fonte_modulo: fonteD,
        versao_vetores: versaoVetores,
        vetores: vetores,
        aritmetica_chave_real: reais,
        chave_acesso: ass.chave,
        digest_b64: ass.digest_b64,
        signature_len: String(ass.signature_b64 || '').length,
        signedinfo_digest_hex: ass.signedinfo_digest_hex,
        verificador: ver,
        // 0.0.418 — self-check da própria assinatura (modpow expoente público
        // sobre os bytes da assinatura tem que devolver 00 01 FF..00): isola
        // se a quebra é na ARITMÉTICA (selfcheck também falha) ou no DADO que
        // chega na verificação (selfcheck true / verificador false).
        selfcheck_rsa: ass.selfcheck_rsa || null,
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
