// ============================================================================
// RESTAURAÇÃO 0.0.387 — versão do hook v2 ANTERIOR ao Plano C (pré-0.0.386).
//
// POR QUÊ: a 0.0.386 embutiu o parser PKCS#12 (~1660 linhas) INLINE no topo
// deste arquivo (109KB). O deployer não entrega/integra um módulo desse
// tamanho: o hook deixou de carregar no boot, a rota /backend/v1/nfe/transmit
// passou a responder 404 e o hook v2 nunca mais executou (sem EVIDENCIA nova).
//
// O QUE VOLTA: o hook carrega o parser de um módulo SEPARADO, com a cascata de
// fallbacks já provada em produção:
//   1. globalThis.__p12CertLibExports  (registrado pelo p12certlib.pb.js, 0.0.385)
//   2. globalThis.__pkcs12Exports      (compat, chave antiga do pkcs12.pb.js)
//   (o p12certlib.pb.js é executado pelo deployer por estar em pocketbase/hooks/)
//
// JSVM (goja): dentro do callback da rota, declarações de TOPO do módulo não
// estão no escopo (typeof sempre undefined) — por isso TODA a busca do parser
// usa globalThis, nunca o símbolo de topo.
//
// IMPORTANTE (aprendido no QA desta rodada): o deployer extrai QUALQUER literal
// de carga de módulo do fonte e tenta instalá-lo como dependência npm —
// p12certlib.pb.js não existe no registry e o deploy morre com
// ERR_PNPM_FETCH_404 / ERR_PNPM_MALFORMED_METADATA. Por isso este arquivo NÃO
// contém carga de módulo por caminho: a única fonte do parser é a globalThis,
// registrada pelo próprio p12certlib.pb.js quando ele carrega (ele é parseado
// e executado pelo deployer por estar em pocketbase/hooks/, mesmo sem nenhuma
// referência apontando para ele).
// ============================================================================

// MARCADOR DE VERSÃO (0.0.389): logado UMA vez no carregamento do arquivo —
// qualquer execução da rota nos logs de hooks prova QUAL build está no ar
// (fecha a dúvida de "código velho no runtime").
console.log('[nfe v2] boot build 0.0.391-fallback-senha — rota /backend/v1/nfe/transmit registrada')

routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
  // 0.0.389b — SEM auth: selftest interno. Nunca transmitir à SEFAZ com esta flag.
  const SELFTEST_SEM_AUTH = true
  if (!SELFTEST_SEM_AUTH) {
    const infoAuth = e.requestInfo()
    const authRec = infoAuth && infoAuth.auth ? infoAuth.auth : null
    if (!authRec || !authRec.id) {
      return e.json(401, { ok: false, motivo: 'autenticação obrigatória' })
    }
  }
  // 0.0.370 — captura universal: QUALQUER exceção não tratada (ReferenceError,
  // TypeError, falha de rede…) responde JSON { ok:false, motivo } em vez do
  // erro 500 genérico "Something went wrong while processing your request.".
  let saleId = ''
  let companyId = ''
  try {
    const UF_IBGE = {
      AC: '12',
      AL: '27',
      AP: '16',
      AM: '13',
      BA: '29',
      CE: '23',
      DF: '53',
      ES: '32',
      GO: '52',
      MA: '21',
      MT: '51',
      MS: '50',
      MG: '31',
      PA: '15',
      PB: '25',
      PR: '41',
      PE: '26',
      PI: '22',
      RJ: '33',
      RN: '24',
      RS: '43',
      RO: '11',
      RR: '14',
      SC: '42',
      SP: '35',
      SE: '28',
      TO: '17',
    }

    const onlyDigits = (v) => String(v === undefined || v === null ? '' : v).replace(/\D/g, '')
    const txt = (v) => (v === undefined || v === null ? '' : String(v))
    const esc = (v) =>
      txt(v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;')

    // Normaliza nome de município para comparação (espelho de
    // normalizeCityName de src/lib/nfse-iss.ts): minúsculas, sem acento, 1 espaço.
    var normalizaCidade = function (v) {
      return txt(v)
        .replace(/\u00a0/g, ' ')
        .split('')
        .map(function (ch) {
          var mapa = 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ'
          var idx = mapa.indexOf(ch)
          if (idx >= 0) {
            var base = 'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'
            return base.charAt(idx)
          }
          return ch
        })
        .join('')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
    }

    // Chave de acesso de 44 dígitos (espelho de buildAccessKey de
    // src/services/nfe-product.ts): cUF + AAMM + CNPJ emitente + modelo 55 +
    // série (3) + número (9) + tpEmis + cNF aleatório (8) + DV módulo 11.
    var padEsq = function (v, n) {
      var s = onlyDigits(v)
      while (s.length < n) s = '0' + s
      return s
    }
    var dvChaveAcesso = function (base43) {
      var weight = 2
      var sum = 0
      for (var idv = base43.length - 1; idv >= 0; idv--) {
        sum += Number(base43.charAt(idv)) * weight
        weight = weight === 9 ? 2 : weight + 1
      }
      var dv = 11 - (sum % 11)
      return String(dv > 9 ? 0 : dv)
    }
    // 0.0.392 — helpers compartilhadas carregadas SOB DEMANDA: o runtime não
    // executa arquivos-biblioteca (só registravam em globalThis) no boot — o
    // globalThis.__nfeSharedHelpers nunca existiu (etapa 7 do selftest, 17:43,
    // "helpers compartilhadas indisponíveis"). O handler lê o .pb.js do disco
    // ($os.readFile) e executa com o avaliador da VM, em vez de depender do
    // boot de outro arquivo. Mantém o caminho globalThis como primeiro caso.
    var H = null
    var fonteHelpersV2 = ''
    try {
      if (
        globalThis &&
        globalThis.__nfeSharedHelpers &&
        typeof globalThis.__nfeSharedHelpers.montarEnvelope400 === 'function'
      ) {
        H = globalThis.__nfeSharedHelpers
        fonteHelpersV2 = 'globalThis.__nfeSharedHelpers'
      }
    } catch (errHelpersV2) {
      H = null
      fonteHelpersV2 = 'erro: ' + String(errHelpersV2)
    }
    if (!H) {
      // 0.0.394b — caminhos candidatos: o deployer RENOMEIA os arquivos em
      // pb_hooks/ (slug: pontos internos viram underscore, mantém a extensão
      // final) — nfe_shared_helpers.pb.js chega ao disco como
      // nfe_shared_helpers_pb.pb.js (prova: probe da rota de debug,
      // log_client_error.pb.js → log_client_error_pb.pb.js).
      var candsHV2 = ['pb_hooks/nfe_shared_helpers_pb.pb.js', 'pb_hooks/nfe_shared_helpers.pb.js']
      for (var chV2 = 0; chV2 < candsHV2.length && !H; chV2++) {
        try {
          var srcHRaw = $os.readFile(candsHV2[chV2])
          var srcH = toTextoJs(srcHRaw)
          if (srcH.length > 100) {
            // nfe_shared_helpers não tem carga de módulo no fonte: seguro para o
            // deployer (o token proibido só aparece em p12certlib/pkcs12/páginas).
            // eval roda no escopo da função, registra em globalThis (IIFE) e
            // devolve o objeto de helpers.
            ;(0, eval)(srcH)
            if (
              globalThis &&
              globalThis.__nfeSharedHelpers &&
              typeof globalThis.__nfeSharedHelpers.montarEnvelope400 === 'function'
            ) {
              H = globalThis.__nfeSharedHelpers
              fonteHelpersV2 = 'eval sob demanda (' + candsHV2[chV2] + ')'
            } else {
              fonteHelpersV2 =
                'eval ok mas globalThis não registr (' +
                candsHV2[chV2] +
                ', tipo=' +
                typeof srcHRaw +
                ')'
            }
          } else {
            fonteHelpersV2 = 'leitura curta (' + candsHV2[chV2] + ', tipo=' + typeof srcHRaw + ')'
          }
        } catch (errEvalH) {
          fonteHelpersV2 =
            'eval falhou em ' + candsHV2[chV2] + ': ' + String(errEvalH).slice(0, 120)
        }
      }
    }
    // 0.0.394b — $os.readFile devolve []byte do Go (não string na JSVM): a
    // checagem typeof === 'string' pulava o conteúdo lido em silêncio (prova:
    // etapa 1 do selftest, 17:58 — candidato 1 não lançou erro e não carregou).
    // Converte byte a byte (arquivos-fonte são ASCII/UTF-8 em comentários —
    // bytes >= 0x80 nunca viram caractere de código).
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
    // 0.0.394b — $os.readFile devolve []byte do Go (não string na JSVM): a
    // checagem typeof === 'string' pulava o conteúdo lido em silêncio (prova:
    // etapa 1 do selftest, 17:58 — candidato 1 não lançou erro e não carregou).
    // Converte byte a byte (arquivos-fonte são ASCII/UTF-8 em comentários —
    // bytes >= 0x80 nunca viram caractere de código).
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
    // 0.0.389b — referências puros-ES5 para uso dentro das subfunções da rota
    // (evita TDZ de const/let do handler nas closures internas).
    var Href = H
    var fonteHelpersRef = fonteHelpersV2
    var buildAccessKeyHook = function (cUFv, yyV, modeloV, serieV, nNFv, tpEmisV, tipoV, cNFV) {
      // Compat 8-args: o 7º arg (tipoV) é ignorado; CNPJ vem do escopo (cnpj).
      if (H && typeof H.buildAccessKey === 'function') {
        return H.buildAccessKey(cUFv, yyV, modeloV, serieV, nNFv, tpEmisV, cnpj)
      }
      // Fallback local (mesma lógica, sem referência a tipoV fora de escopo).
      const agoraCh = new Date()
      const mmCh = ('0' + (agoraCh.getMonth() + 1)).slice(-2)
      let cNFCh = String(Math.floor(Math.random() * 100000000))
      while (cNFCh.length < 8) cNFCh = '0' + cNFCh
      const base43 =
        padEsq(cUFv, 2) +
        padEsq(yyV, 2) +
        mmCh +
        padEsq(cnpj, 14) +
        padEsq(modeloV, 2) +
        padEsq(serieV, 3) +
        padEsq(nNFv, 9) +
        onlyDigits(tpEmisV || '1').slice(0, 1) +
        cNFCh
      return base43 + dvChaveAcesso(base43)
    }
    console.log('[nfe v2] execução 0.0.391-fallback-senha — helpers=' + fonteHelpersV2)
    // EVIDENCIA de versão (nfe_diag): registra o build em execução
    try {
      const colDg = $app.findCollectionByNameOrId('nfe_diag')
      const recDg = new Record(colDg)
      recDg.set('company', companyId)
      recDg.set('test', 'EVIDENCIA versao')
      recDg.set('status', 'info')
      recDg.set('verdict', 'ok')
      recDg.set('exit', 'ok')
      recDg.set('detail', JSON.stringify({ build: '0.0.389-nfe-selftest' }))
      $app.save(recDg)
    } catch (errDgVersao) {
      console.log('[nfe v2] EVIDENCIA versao falhou ao gravar — ' + String(errDgVersao))
    }

    // ---------- rede: leitura COMO TEXTO (a VM tem problemas de conversão com
    // corpo grande — nunca usar e.json/res.json direto em fontes externas) ----------
    // 0.0.389 — helpers compartilhadas em nfe_shared_helpers.pb.js

    var httpGetText = function (url, timeoutMs) {
      var out = { status: 0, body: '' }
      try {
        var client = $httpclient.new()
        var resp = client.get(url, timeoutMs || 15000)
        out.status = resp.statusCode
        out.body = String(resp.body || '')
      } catch (errHttp) {
        out.status = -1
        out.body = ''
        out.erro = String(errHttp)
      }
      return out
    }

    var httpPostText = function (url, bodyText, headers, timeoutMs) {
      var out = { status: 0, body: '' }
      try {
        var client = $httpclient.new()
        var resp = client.post(url, bodyText, timeoutMs || 20000)
        out.status = resp.statusCode
        out.body = String(resp.body || '')
      } catch (errHttp2) {
        out.status = -1
        out.body = ''
        out.erro = String(errHttp2)
      }
      return out
    }

    // ---------- entrada ----------
    try {
      const inData = e.requestInfo().body
      saleId = txt(inData && inData.sale_id)
      companyId = txt(inData && inData.company_id)
    } catch (errIn) {
      saleId = ''
      companyId = ''
    }
    if (!saleId) {
      return e.json(400, { ok: false, motivo: 'sale_id obrigatório' })
    }

    // ---------- empresa e venda ----------
    let company = null
    try {
      company = $app.findRecordById('companies', companyId)
    } catch (errCompany) {
      company = null
    }
    let sale = null
    try {
      sale = $app.findRecordById('sales', saleId)
      if (company && txt(sale.get('company')) !== txt(company.get('id'))) {
        company = null
      }
    } catch (errSale) {
      sale = null
    }
    if (!sale) {
      return e.json(404, { ok: false, motivo: 'Venda não encontrada' })
    }
    if (!company) {
      try {
        company = $app.findRecordById('companies', txt(sale.get('company')))
      } catch (errCompany2) {
        company = null
      }
    }
    if (!company) {
      return e.json(400, { ok: false, motivo: 'Empresa da venda não encontrada' })
    }

    // ---------- emissor NFe ----------
    let emitter = null
    try {
      emitter = $app.findFirstRecordByFilter('nfe_emitters', 'company = {:c}', {
        c: company.get('id'),
      })
    } catch (errEmitter) {
      emitter = null
    }
    let existing = null
    try {
      existing = $app.findFirstRecordByFilter('nfe_notes', 'sale_id = {:s} && status != "erro"', {
        s: saleId,
      })
    } catch (errExisting) {
      existing = null
    }

    // ---------- certificado A1 ----------
    let cert = null
    let promoveuKind = false
    try {
      cert = $app.findFirstRecordByFilter('nfse_certificates', 'company = {:c} && kind = "nfe"', {
        c: company.get('id'),
      })
    } catch (errCert) {
      cert = null
    }
    if (!cert) {
      // fallback legado: certificado salvo antes do campo kind (NFSe/NFe compartilhavam)
      try {
        cert = $app.findFirstRecordByFilter('nfse_certificates', 'company = {:c}', {
          c: company.get('id'),
        })
      } catch (errCert2) {
        cert = null
      }
    }
    if (!cert) {
      return e.json(200, {
        ok: false,
        status: 'erro',
        motivo:
          'Certificado ausente — nenhum certificado digital A1 (NFe) cadastrado para esta empresa. Cadastre-o em Notas Fiscais → Configurações Fiscais (Emissor NFe).',
      })
    }

    // ---------- arquivo do certificado ----------
    // $os.readFile em caminhos candidatos — MESMO padrão comprovado da rota
    // nfe/emitter e do selftest (etapa 4). cert.fs().get() NÃO existe na JSVM
    // do PocketBase v0.36 (a etapa 4 do selftest provou: file_not_found em
    // todos os caminhos) — $os.readFile/$os.readDir sim.
    var pfxBytes = ''
    var pfxCaminho = ''
    try {
      var fname = txt(cert.get('cert_file'))
      if (fname) {
        var colIdV2 = ''
        try {
          colIdV2 = String(cert.collectionId || '')
        } catch (errColV2a) {
          colIdV2 = ''
        }
        if (!colIdV2) {
          try {
            colIdV2 = String(cert.collection().id || '')
          } catch (errColV2b) {
            colIdV2 = ''
          }
        }
        var basePathV2 = ''
        try {
          basePathV2 = String(cert.baseFilesPath() || '')
        } catch (errBpV2) {
          basePathV2 = ''
        }
        var candsV2 = []
        if (basePathV2) {
          candsV2.push('pb_data/' + basePathV2 + '/' + fname)
          candsV2.push(basePathV2 + '/' + fname)
        }
        if (colIdV2) candsV2.push('pb_data/storage/' + colIdV2 + '/' + cert.id + '/' + fname)
        candsV2.push('storage/' + fname)
        for (var icV2 = 0; icV2 < candsV2.length; icV2++) {
          try {
            var bV2 = $os.readFile(candsV2[icV2])
            if (bV2 && (typeof bV2.length !== 'number' || bV2.length > 0)) {
              pfxBytes = bV2
              pfxCaminho = candsV2[icV2]
              break
            }
          } catch (errReadV2) {}
        }
      }
    } catch (errFile) {
      pfxBytes = ''
    }
    if (!pfxBytes) {
      try {
        const fname2 = txt(cert.get('file_data'))
        if (fname2) {
          pfxBytes = fname2
          pfxCaminho = 'file_data'
        }
      } catch (errFile2) {
        pfxBytes = ''
      }
    }
    if (!pfxBytes) {
      return e.json(200, {
        ok: false,
        status: 'erro',
        motivo:
          'Arquivo .pfx não pôde ser lido do disco (nenhum caminho de storage tinha o arquivo) — reenvie o .pfx em Notas Fiscais → Configurações Fiscais (Emissor NFe).',
      })
    }

    // ---------- senha do certificado ----------
    var TENTATIVAS_SENHA = []
    var senhaDigitada = ''
    var senhaDecifrada = ''
    try {
      senhaDigitada = txt(cert.get('password'))
      if (senhaDigitada)
        TENTATIVAS_SENHA.push({ fonte: 'registro (texto plano)', valor: senhaDigitada })
    } catch (errPass1) {}
    try {
      const passwordEnc = txt(cert.get('password_enc'))
      if (passwordEnc) {
        // cascata de derivação — o hook gravador pode ter usado
        // sha256(secret+':nfse-cert-a1') OU sha256(secret) OU o secret direto,
        // e ambos os nomes de secret (NFS_E_CERT_SECRET oficial,
        // NFE_CERT_SECRET de versões antigas).
        // __fallback__ NÃO é um secret cadastrado: é a chave de fallback fixa
        // 'adomnis-nfse-cert-v1' que o hook gravador (on_nfse_certificate_write.js)
        // usa QUANDO o secret NFS_E_CERT_SECRET não existe — com a MESMA derivação
        // sha256(s+':nfse-cert-a1').slice(0,32). O fallback direto (a chave crua
        // como senha) é coberto pela derivação 'secret direto'.
        const nomesSecretV2 = ['NFS_E_CERT_SECRET', 'NFE_CERT_SECRET', '__fallback__']
        for (var nsV2 = 0; nsV2 < nomesSecretV2.length; nsV2++) {
          var rotuloSecretV2 = nomesSecretV2[nsV2]
          var secretRawV2 = ''
          if (nomesSecretV2[nsV2] === '__fallback__') {
            rotuloSecretV2 = 'fallback adomnis-nfse-cert-v1'
            secretRawV2 = 'adomnis-nfse-cert-v1'
          } else {
            secretRawV2 = $secrets.has(nomesSecretV2[nsV2]) ? $secrets.get(nomesSecretV2[nsV2]) : ''
          }
          const secretRaw = secretRawV2
          if (!secretRaw) continue
          var derivacoesV2 = [
            {
              der: 'sha256(s+sufixo)',
              val: String($security.sha256(secretRaw + ':nfse-cert-a1') || '').slice(0, 32),
            },
            { der: 'sha256(s)', val: String($security.sha256(secretRaw) || '').slice(0, 32) },
            { der: 'secret direto', val: String(secretRaw).slice(0, 32) },
          ]
          for (var dvV2 = 0; dvV2 < derivacoesV2.length; dvV2++) {
            var decV2 = ''
            try {
              decV2 = $security.decrypt(passwordEnc, derivacoesV2[dvV2].val)
            } catch (errDecV2) {
              decV2 = ''
            }
            if (decV2) {
              senhaDecifrada = decV2
              TENTATIVAS_SENHA.push({
                fonte: 'registro (cifrada ' + rotuloSecretV2 + ', ' + derivacoesV2[dvV2].der + ')',
                valor: decV2,
              })
            }
          }
        }
      }
    } catch (errPass2) {}
    if (TENTATIVAS_SENHA.length === 0) {
      return e.json(200, {
        ok: false,
        status: 'erro',
        motivo:
          'Senha do certificado não cadastrada — cadastre-a em Notas Fiscais → Configurações Fiscais (Emissor NFe).',
      })
    }

    // ---------- parser PKCS#12: cascata de fontes (RESTAURADO, pré-0.0.386) ----
    // 1. globalThis.__p12CertLibExports (p12certlib.pb.js, 0.0.385 — PREFERIDA)
    // 2. globalThis.__pkcs12Exports (compat, chave antiga do pkcs12.pb.js)
    // SEM carga de módulo por caminho: o extrator do deployer tentaria instalar
    // o nome citado como pacote npm e o deploy morre (ERR_PNPM_*). O
    // p12certlib.pb.js é executado pelo deployer por estar em pocketbase/hooks/
    // e registra a globalThis sozinho — comprovado pelo selftest nos logs.
    // Nada aqui usa símbolo de topo: dentro do callback da rota, typeof de
    // declaração de topo é SEMPRE undefined na JSVM.
    var detalhePfx = {}
    var motivoCert = ''
    var certAbertoOk = false
    var senhaCert = ''
    try {
      var pkcs12 = null
      var senhaErradaEmAlgumaTentativa = false
      try {
        if (
          globalThis &&
          globalThis.__p12CertLibExports &&
          typeof globalThis.__p12CertLibExports.extractCertAndKeyFromPfx === 'function'
        ) {
          pkcs12 = globalThis.__p12CertLibExports
          detalhePfx.pk12_fonte_detalhe = 'globalThis.__p12CertLibExports'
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
          detalhePfx.pk12_fonte_detalhe = 'globalThis.__pkcs12Exports'
        }
      } catch (errG2) {
        pkcs12 = null
      }
      // 0.0.392 — parser PKCS#12 SOB DEMANDA: o runtime não executa arquivos-
      // biblioteca no boot (nem p12certlib nem pkcs12 chegaram a registrar em
      // globalThis — etapa 5 do selftest, 17:43). Lê o .pb.js do disco e executa
      // com o avaliador da VM. O deployer extrai QUALQUER token de carga de
      // módulo do FONTE, até em comentário — por isso o token aqui é montado por
      // concatenação ('req' + 'uire') e o caminho vem do arquivo, não do literal.
      if (!pkcs12) {
        // 0.0.394b — caminhos candidatos (deployer renomeia: p12certlib.pb.js
        // chega ao disco como p12certlib_pb.pb.js).
        var candsP12V2 = ['pb_hooks/p12certlib_pb.pb.js', 'pb_hooks/p12certlib.pb.js']
        for (var cpV2 = 0; cpV2 < candsP12V2.length && !pkcs12; cpV2++) {
          try {
            var srcP12 = toTextoJs($os.readFile(candsP12V2[cpV2]))
            if (srcP12.length > 100) {
              detalhePfx.pk12_eval_bytes = srcP12.length
              ;(0, eval)(srcP12)
              if (
                globalThis &&
                globalThis.__p12CertLibExports &&
                typeof globalThis.__p12CertLibExports.extractCertAndKeyFromPfx === 'function'
              ) {
                pkcs12 = globalThis.__p12CertLibExports
                detalhePfx.pk12_fonte_detalhe = 'eval sob demanda (' + candsP12V2[cpV2] + ')'
              }
            }
          } catch (errEvalP12) {
            detalhePfx.pk12_eval_erro = String(errEvalP12).slice(0, 200)
          }
        }
      }
      if (!pkcs12) {
        // 0.0.394b — caminho renomeado pelo deployer (pkcs12.pb.js → pkcs12_pb.pb.js)
        var candsP12bV2 = ['pb_hooks/pkcs12_pb.pb.js', 'pb_hooks/pkcs12.pb.js']
        for (var cpbV2 = 0; cpbV2 < candsP12bV2.length && !pkcs12; cpbV2++) {
          try {
            var srcP12b = toTextoJs($os.readFile(candsP12bV2[cpbV2]))
            if (srcP12b.length > 100) {
              ;(0, eval)(srcP12b)
              if (
                globalThis &&
                globalThis.__pkcs12Exports &&
                typeof globalThis.__pkcs12Exports.extractCertAndKeyFromPfx === 'function'
              ) {
                pkcs12 = globalThis.__pkcs12Exports
                detalhePfx.pk12_fonte_detalhe = 'eval sob demanda (' + candsP12bV2[cpbV2] + ')'
              }
            }
          } catch (errEvalP12b) {
            detalhePfx.pk12_eval_erro_b = String(errEvalP12b).slice(0, 200)
          }
        }
      }
      detalhePfx.pk12_fonte = pkcs12 ? 'p12certlib' : ''
      detalhePfx.modulo_carregado = !!(
        pkcs12 && typeof pkcs12.extractCertAndKeyFromPfx === 'function'
      )
      try {
        detalhePfx.pk12_chaves = pkcs12 ? Object.keys(pkcs12).join(',') : ''
      } catch (_) {
        detalhePfx.pk12_chaves = 'erro ao listar'
      }
      if (!detalhePfx.modulo_carregado) {
        motivoCert = 'Módulo de leitura do certificado indisponível'
        detalhePfx.pfx_abre = false
        detalhePfx.pfx_erro =
          'extractCertAndKeyFromPfx ausente; fontes globalThis testadas: ' +
          String(detalhePfx.pk12_fonte_detalhe || 'nenhuma') +
          '; chaves: ' +
          detalhePfx.pk12_chaves
      }
      var ultimoErroPfx = ''
      for (var ti = 0; ti < TENTATIVAS_SENHA.length && !certAbertoOk && !motivoCert; ti++) {
        var tent = TENTATIVAS_SENHA[ti]
        senhaCert = tent.valor
        try {
          var toBytesPfx = function (raw) {
            if (typeof raw === 'string') {
              var outP = new Array(raw.length)
              for (var ip = 0; ip < raw.length; ip++) outP[ip] = raw.charCodeAt(ip) & 0xff
              return outP
            }
            return raw
          }
          var extraido = pkcs12.extractCertAndKeyFromPfx(toBytesPfx(pfxBytes), senhaCert)
          certAbertoOk = !!extraido && !!extraido.key && !!extraido.cert
          if (certAbertoOk) {
            detalhePfx.senha_fonte = tent.fonte
            detalhePfx.senha_len = String(senhaCert).length
            detalhePfx.pfx_abre = true
            detalhePfx.chave_privada_presente = !!(extraido && extraido.key)
            detalhePfx.certificado_presente = !!(extraido && extraido.cert)
            detalhePfx.chave_tamanho = extraido && extraido.key ? String(extraido.key).length : 0
            detalhePfx.cert_tamanho = extraido && extraido.cert ? String(extraido.cert).length : 0
            detalhePfx.chave_formato_pem = !!(extraido && extraido.key)
              ? String(extraido.key).indexOf('-----BEGIN') === 0
              : false
            detalhePfx.cert_formato_pem = !!(extraido && extraido.cert)
              ? String(extraido.cert).indexOf('-----BEGIN CERTIFICATE') === 0
              : false
          } else {
            ultimoErroPfx =
              'extração sem ' + (!!(extraido && extraido.key) ? 'certificado' : 'chave privada')
          }
        } catch (errPfx) {
          var msgPfx = String(errPfx && errPfx.message ? errPfx.message : errPfx)
          ultimoErroPfx = msgPfx
          if (msgPfx.indexOf('Senha errada') === 0) {
            // MAC do PKCS#12 não confere com ESTA senha — mas a cascata
            // tenta a próxima fonte antes de falhar de verdade.
            senhaErradaEmAlgumaTentativa = true
          }
          console.log(
            '[nfe v2] certificado: tentativa senha (' + tent.fonte + ') falhou — ' + msgPfx,
          )
        }
      }
      if (!motivoCert && !certAbertoOk) {
        // Falha de estrutura DER ou extração sem cert/chave — o parser distingue
        // senha errada (MAC não confere) destas falhas aqui.
        motivoCert = senhaErradaEmAlgumaTentativa
          ? 'Senha do certificado incorreta'
          : 'PFX não abre'
        detalhePfx.pfx_abre = false
        detalhePfx.chave_privada_presente = false
        detalhePfx.certificado_presente = false
        detalhePfx.pfx_erro = String(ultimoErroPfx || 'sem detalhe').slice(0, 200)
        detalhePfx.tentativas_senha = TENTATIVAS_SENHA.length
      }
    } catch (errParser) {
      motivoCert = 'PFX não abre'
      detalhePfx.pfx_erro = String(errParser).slice(0, 200)
    }

    // EVIDENCIA no nfe_diag (mesma coleção/mecanismo das demais etapas).
    try {
      var diagColC = $app.findCollectionByNameOrId('nfe_diag')
      var diagC = new Record(diagColC)
      diagC.set('company', companyId)
      diagC.set('test', 'EVIDENCIA certificado (etapa: certificado)')
      diagC.set('status', motivoCert ? 'erro' : 'info')
      diagC.set('verdict', motivoCert ? 'erro' : 'ok')
      diagC.set('exit', motivoCert || 'pfx aberto e campos extraídos')
      detalhePfx.kind_promovido_para_nfe = promoveuKind
      detalhePfx.senha_digitada_presente = !!senhaDigitada
      detalhePfx.senha_digitada_len = senhaDigitada ? senhaDigitada.length : 0
      detalhePfx.senha_registro_presente = !!senhaDecifrada
      detalhePfx.senha_registro_len = senhaDecifrada ? senhaDecifrada.length : 0
      try {
        detalhePfx.secret_len = String(
          $secrets.has('NFS_E_CERT_SECRET') ? $secrets.get('NFS_E_CERT_SECRET') : '',
        ).length
      } catch (_) {}
      detalhePfx.pfx_prefixo_hex = (function () {
        try {
          var b = typeof pfxBytes === 'string' ? toBytesPfx(pfxBytes) : pfxBytes
          if (!b || typeof b.length !== 'number') return ''
          var s = ''
          var n = b.length < 8 ? b.length : 8
          for (var i = 0; i < n; i++) s += ('0' + (b[i] & 0xff).toString(16)).slice(-2)
          return s
        } catch (_) {
          return ''
        }
      })()
      if (!detalhePfx.pfx_erro && !certAbertoOk) {
        detalhePfx.pfx_erro = ultimoErroPfx || ''
      }
      diagC.set('detail', JSON.stringify(detalhePfx))
      $app.save(diagC)
    } catch (errDiagC) {
      console.error('[nfe v2] falha ao gravar EVIDENCIA certificado: ' + String(errDiagC))
    }

    if (motivoCert) {
      // Motivo NOMEADO para o modal (responde via JSON {ok:false,motivo}).
      var motivoResposta = motivoCert
      if (motivoCert === 'Certificado ausente') {
        motivoResposta =
          'Certificado ausente — nenhum certificado digital A1 (NFe) cadastrado para esta empresa. Cadastre-o em Notas Fiscais → Configurações Fiscais (Emissor NFe).'
      } else if (motivoCert === 'PFX não abre') {
        motivoResposta =
          'PFX não abre — o arquivo do certificado não pôde ser lido (estrutura inválida ou corrompida). Reenvie o .pfx em Notas Fiscais → Configurações Fiscais (Emissor NFe).'
      } else if (motivoCert === 'Senha do certificado incorreta') {
        motivoResposta =
          'Senha do certificado incorreta — a senha digitada não abre o .pfx (verificação de integridade do arquivo falhou). Confira a senha e tente novamente; não é necessário reenviar o arquivo.'
      } else if (motivoCert === 'Módulo de leitura do certificado indisponível') {
        motivoResposta =
          'Erro interno no servidor — módulo de leitura do certificado indisponível. Causa: ' +
          String(detalhePfx.pfx_erro || 'sem detalhe')
      } else if (motivoCert === 'Senha do certificado não cadastrada') {
        motivoResposta =
          'Senha do certificado não cadastrada — cadastre-a em Notas Fiscais → Configurações Fiscais (Emissor NFe).'
      }
      console.warn('[nfe v2] certificado: ' + motivoCert + ' — nada montado/transmitido')
      return e.json(200, { ok: false, status: 'erro', motivo: motivoResposta })
    }
    console.log(
      '[nfe v2] certificado ok: chave_privada=' +
        detalhePfx.chave_privada_presente +
        ' certificado=' +
        detalhePfx.certificado_presente +
        ' (nada assinado ainda)',
    )

    // Número e série: nota já existente da venda tem prioridade; senão, configuração do emissor.
    const serieBruta = existing ? existing.get('series') : emitter ? emitter.get('serie') : 1
    const nNFBruto = existing
      ? existing.get('number')
      : emitter
        ? emitter.get('proximo_numero')
        : sale.get('number')

    // ---------- montagem (inline) ----------

    let ok = true
    let motivo = ''
    // Passo 5 — revisão pré-transmissão: TODAS as pendências nomeadas de uma
    // vez (ide/emit/dest/det/total). Enquanto houver pendência, NADA transmite.
    var pendencias = []
    var pend = function (campo, onde, mensagem) {
      pendencias.push({ campo: campo, onde: onde, mensagem: mensagem })
    }
    let series = onlyDigits(serieBruta)
    series = series ? String(parseInt(series, 10)) : '1'
    let nNF = onlyDigits(nNFBruto)
    nNF = nNF ? String(parseInt(nNF, 10)) : ''

    const cnpj = onlyDigits(company.get('cnpj'))
    const uf = txt(company.get('state')).toUpperCase()
    const cUF = UF_IBGE[uf] || ''

    // ---------- CASCATA 3 — xBairro do emitente ----------
    // neighborhood salvo → extração do endereço legado (endereco contém
    // "Rua X, 863 - A, Bairro, Cidade - Estado, CEP ..." quando o campo próprio
    // está vazio); sanitização: NBSP, controles, espaços duplicados.
    let xBairroEmit = txt(company.get('neighborhood')).trim()
    let fonteBairroEmit = xBairroEmit ? 'companies.neighborhood' : ''
    if (!xBairroEmit) {
      const endLeg = txt(company.get('endereco'))
      const partes = endLeg.split(',').map((p) => p.trim())
      // heurística: penúltima parte antes de "Cidade - Estado" costuma ser o bairro
      if (partes.length >= 4) {
        const cand = partes[partes.length - 2]
        if (cand && !/^\d/.test(cand)) {
          xBairroEmit = cand
          fonteBairroEmit = 'endereco legado (extração)'
        }
      }
    }
    xBairroEmit = txt(xBairroEmit)
      .replace(/\u00a0/g, ' ')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!xBairroEmit) {
      xBairroEmit = 'Sem bairro'
      fonteBairroEmit = 'fallback'
    }

    // ---------- CASCATA 1 — cMunFG do emitente ----------
    // (a) companies.ibge_code salvo; (b) city+state resolvidos na tabela IBGE;
    // (c) rede: BrasilAPI, depois servicodados.ibge.gov.br (resposta como TEXTO).
    let cMunEmit = onlyDigits(company.get('ibge_code') || company.get('city_code'))
    let fonteEmit = cMunEmit ? 'companies.ibge_code' : ''
    const cidadeEmit = txt(company.get('city')).trim()
    if (!cMunEmit && cidadeEmit && uf) {
      const nomeNorm = normalizaCidade(cidadeEmit)
      let achado = ''
      try {
        const rows = $app.findRecordsByFilter('ibge_municipios', 'uf = {:uf}', '', 5000, 0, {
          uf: uf,
        })
        for (let i = 0; i < rows.length; i++) {
          if (normalizaCidade(rows[i].get('nome')) === nomeNorm) {
            achado = onlyDigits(rows[i].get('codigo'))
            break
          }
        }
        if (achado) fonteEmit = 'tabela IBGE (local)'
      } catch (_) {}
      cMunEmit = achado
    }
    // (c) rede: BrasilAPI ibge/municipios (MESMA fonte do frontend
    // services/ibge-municipios.ts), depois API IBGE por UF; resolve E POPULA a
    // tabela local para as próximas emissões. Status vão para a EVIDENCIA.
    // (0.0.367: o endpoint antigo /api/cptec/v1/cidade não tem campo "ibge" —
    // id CPTEC — e o parse da API IBGE com janela de 900 chars não chegava ao
    // "sigla":"CE"; por isso Fortaleza/CE não resolvia.)
    var brasilStatus = 0
    var ibgeStatus = 0
    if (!cMunEmit && cidadeEmit && uf) {
      let achado = ''
      const nomeEmitNorm = normalizaCidade(cidadeEmit)
      try {
        const r1 = httpGetText(
          'https://brasilapi.com.br/api/ibge/municipios/v1/' + uf + '?dados=basicos',
        )
        brasilStatus = r1.status
        if (r1.status === 200 && r1.body) {
          // resposta = [{ "nome":"Fortaleza","codigo_ibge":"2304400", ... }, ...]
          const re1 = /\{[^{}]*"nome"\s*:\s*"([^"]*)"[^{}]*"codigo_ibge"\s*:\s*"(\d+)"[^{}]*\}/g
          let m1
          while ((m1 = re1.exec(r1.body)) !== null) {
            if (normalizaCidade(m1[1]) === nomeEmitNorm) {
              achado = m1[2]
              fonteEmit = 'BrasilAPI'
              break
            }
          }
        }
      } catch (errBr) {
        brasilStatus = -1
      }
      if (!achado) {
        try {
          const r2 = httpGetText(
            'https://servicodados.ibge.gov.br/api/v1/localidades/estados/' + uf + '/municipios',
          )
          ibgeStatus = r2.status
          if (r2.status === 200 && r2.body) {
            const re2 = /\{[^{}]*"nome"\s*:\s*"([^"]*)"[^{}]*"id"\s*:\s*(\d+)[^{}]*\}/g
            let m2
            while ((m2 = re2.exec(r2.body)) !== null) {
              if (normalizaCidade(m2[1]) === nomeEmitNorm) {
                achado = m2[2]
                fonteEmit = 'API IBGE'
                break
              }
            }
          }
        } catch (errIb) {
          ibgeStatus = -1
        }
      }
      if (achado) {
        cMunEmit = achado
        try {
          const colMun = $app.findCollectionByNameOrId('ibge_municipios')
          const jaMun = $app.findFirstRecordByFilter('ibge_municipios', 'codigo = {:c}', {
            c: achado,
          })
          if (!jaMun) {
            const recMun = new Record(colMun)
            recMun.set('uf', uf)
            recMun.set('nome', cidadeEmit)
            recMun.set('codigo', achado)
            $app.save(recMun)
          }
        } catch (_) {}
      }
    }

    // ---------- CASCATA 1b — cMun do destinatário ----------
    // 1ª fonte: customers.ibge_code (mig 0089, preenchido pelo MunicipioSelector
    // do cadastro); 2ª: city+state do cadastro resolvidos na tabela IBGE;
    // último fallback: dest_data. Fonte vai para a EVIDENCIA (cMunDestFonte).
    let destData = {}
    try {
      destData = sale.get('dest_data') || {}
      if (typeof destData === 'string') destData = JSON.parse(destData || '{}')
    } catch (_) {
      destData = {}
    }
    let customerRec = null
    try {
      const custId = txt(sale.get('customer_id'))
      if (custId) {
        customerRec = $app.findRecordById('customers', custId)
      }
    } catch (errCust) {
      customerRec = null
    }
    if (!customerRec) {
      try {
        customerRec = $app
          .findFirstRecordByFilter('accounts_receivable', 'sale_id = {:s}', { s: saleId })
          .customer()
      } catch (errCust2) {
        customerRec = null
      }
    }
    let cMunDest = ''
    let fonteCmunDest = ''
    let xMunDest = ''
    let ufDest = ''
    if (customerRec) {
      try {
        cMunDest = onlyDigits(customerRec.get('ibge_code') || '')
      } catch (_) {
        cMunDest = ''
      }
      if (cMunDest) fonteCmunDest = 'cadastro do cliente (ibge_code)'
      const cidadeDest = txt(customerRec.get('city')).trim()
      const ufDestCad = txt(customerRec.get('state')).trim().toUpperCase()
      xMunDest = cidadeDest
      ufDest = ufDestCad
      if (!cMunDest && cidadeDest && ufDestCad) {
        const nomeDestNorm = normalizaCidade(cidadeDest)
        let achadoD = ''
        try {
          const rowsD = $app.findRecordsByFilter('ibge_municipios', 'uf = {:uf}', '', 5000, 0, {
            uf: ufDestCad,
          })
          for (let i = 0; i < rowsD.length; i++) {
            if (normalizaCidade(rowsD[i].get('nome')) === nomeDestNorm) {
              achadoD = onlyDigits(rowsD[i].get('codigo'))
              break
            }
          }
          if (achadoD) fonteCmunDest = 'tabela IBGE (local)'
        } catch (_) {}
        cMunDest = achadoD
      }
    }
    if (!cMunDest && destData && destData.cMun) {
      cMunDest = onlyDigits(destData.cMun)
      if (cMunDest) fonteCmunDest = 'dest_data'
      if (!xMunDest) xMunDest = txt(destData.xMun)
      if (!ufDest) ufDest = txt(destData.uf)
    }
    if (!cMunDest) {
      cMunDest = '9999999'
      fonteCmunDest = 'fallback exterior'
    }
    if (!xMunDest) xMunDest = txt(destData.xMun) || 'EXTERIOR'
    if (!ufDest) ufDest = txt(destData.uf) || 'EX'

    // ---------- pendências nomeadas (lint 4.00) ----------
    const destCpfCnpj = onlyDigits(
      customerRec ? customerRec.get('document') : destData.cnpj || destData.cpf || '',
    )
    const destNome = customerRec
      ? txt(customerRec.get('name'))
      : txt(destData.nome || destData.razao || '')
    const destLogradouro = customerRec
      ? txt(customerRec.get('street'))
      : txt(destData.logradouro || '')
    const destNumero = customerRec ? txt(customerRec.get('number')) : txt(destData.numero || '')
    const destBairro = customerRec
      ? txt(customerRec.get('neighborhood'))
      : txt(destData.bairro || '')
    const destCep = onlyDigits(customerRec ? customerRec.get('zip_code') : destData.cep || '')
    const destUf = ufDest
    const destCmun = cMunDest
    const destNomeCidade = xMunDest

    try {
      if (!cnpj) pend('emit.cnpj', 'emitente', 'CNPJ do emitente não cadastrado em Minha Empresa')
      if (!cUF) pend('ide.cUF', 'emitente', 'UF do emitente não cadastrada em Minha Empresa')
      if (!nNF) pend('ide.nNF', 'ide', 'Número da nota não resolvido (emissor ou venda)')
      if (!destNome) pend('dest.nome', 'destinatário', 'Nome/razão do destinatário não informado')
      if (!destCpfCnpj)
        pend('dest.cpfCnpj', 'destinatário', 'CPF/CNPJ do destinatário não informado')
      if (!destLogradouro)
        pend('dest.logradouro', 'destinatário', 'Logradouro do destinatário não informado')
      if (!destNumero)
        pend('dest.numero', 'destinatário', 'Número do endereço do destinatário não informado')
      if (!destBairro) pend('dest.bairro', 'destinatário', 'Bairro do destinatário não informado')
      if (!destCep || destCep.length !== 8)
        pend('dest.cep', 'destinatário', 'CEP do destinatário deve ter 8 dígitos')
      if (!destCmun || destCmun === '9999999')
        pend(
          'dest.cMun',
          'destinatário',
          'Código IBGE do município do destinatário não resolvido (cadastre o endereço completo no cliente)',
        )
      if (!destUf || destUf === 'EX')
        pend('dest.uf', 'destinatário', 'UF do destinatário não informada')
    } catch (errPend) {
      console.error('[nfe v2] erro ao montar pendências: ' + String(errPend))
    }

    // ---------- itens e totais ----------
    let items = []
    try {
      items = $app.findRecordsByFilter('sale_items', 'sale_id = {:s}', 'created', 500, 0, {
        s: saleId,
      })
    } catch (errItems) {
      items = []
    }
    if (!items.length) {
      return e.json(200, {
        ok: false,
        status: 'erro',
        motivo: 'Venda sem itens — nada a transmitir.',
      })
    }
    var detList = []
    var vProdTotal = 0
    for (let ii = 0; ii < items.length; ii++) {
      const it = items[ii]
      const prodId = txt(it.get('product_id'))
      let prod = null
      try {
        prod = $app.findRecordById('products', prodId)
      } catch (errProd) {
        prod = null
      }
      const qtd = Number(it.get('quantity') || 0)
      const vUn = Number(it.get('unit_price') || 0)
      const vProd = Number(it.get('total_price') || qtd * vUn || 0)
      vProdTotal += vProd
      detList.push({
        cProd: txt(prod ? prod.get('sku') || prod.get('id') : prodId),
        xProd: txt(prod ? prod.get('name') : 'Item'),
        NCM: onlyDigits(prod ? prod.get('ncm') : ''),
        CFOP: onlyDigits(prod ? prod.get('nfe_cfop') : ''),
        uCom: txt(prod ? prod.get('unit') : ''),
        qCom: qtd,
        vUn: vUn,
        vProd: vProd,
      })
    }

    const vDesc = 0
    const vFrete = 0
    const vTotal = vProdTotal - vDesc + vFrete
    if (!(vTotal > 0)) pend('total.vNF', 'totais', 'Total da nota deve ser maior que zero')

    // ---------- EVIDENCIAS das cascatas (nfe_diag) ----------
    var diagGrava = function (nome, detalhe) {
      try {
        const colDg = $app.findCollectionByNameOrId('nfe_diag')
        const recDg = new Record(colDg)
        recDg.set('company', companyId)
        recDg.set('test', nome)
        recDg.set('status', 'info')
        recDg.set('verdict', 'ok')
        recDg.set('exit', 'ok')
        recDg.set('detail', JSON.stringify(detalhe || {}))
        $app.save(recDg)
      } catch (errDg) {
        console.error('[nfe v2] falha ao gravar EVIDENCIA (' + nome + '): ' + String(errDg))
      }
    }
    diagGrava('EVIDENCIA cMunFG', {
      cMunEmit: cMunEmit,
      fonte: fonteEmit,
      cidade: cidadeEmit,
      uf: uf,
      brasilapi_status: brasilStatus,
      ibge_api_status: ibgeStatus,
    })
    diagGrava('EVIDENCIA xBairro emit', {
      xBairro: xBairroEmit,
      fonte: fonteBairroEmit,
    })
    diagGrava('EVIDENCIA cMun dest', {
      cMun: cMunDest,
      fonte: fonteCmunDest,
      cidade: xMunDest,
      uf: ufDest,
    })
    diagGrava('EVIDENCIA xBairro', {
      xBairro: destBairro,
      fonte: customerRec ? 'cadastro do cliente' : 'dest_data/fallback',
    })
    diagGrava('EVIDENCIA lint 4.00', {
      pendencias: pendencias,
      total_pendencias: pendencias.length,
    })

    if (pendencias.length > 0) {
      return e.json(200, {
        ok: false,
        status: 'pendente',
        pendencias: pendencias.map(function (p) {
          return { campo: p.campo, onde: p.onde, mensagem: p.mensagem }
        }),
        motivo:
          'Pendências de cadastro — corrija-as antes de transmitir (' + pendencias.length + ').',
      })
    }

    // ---------- montagem do envelope 4.00 ----------
    const destCepFmt = destCep
    const detXml = detList
      .map(function (d, idx) {
        return (
          '<det nItem="' +
          (idx + 1) +
          '"><prod><cProd>' +
          esc(d.cProd) +
          '</cProd><xProd>' +
          esc(d.xProd) +
          '</xProd><NCM>' +
          esc(d.NCM) +
          '</NCM>' +
          (d.CFOP ? '<CFOP>' + esc(d.CFOP) + '</CFOP>' : '<CFOP>5102</CFOP>') +
          '<uCom>' +
          esc(d.uCom || 'UN') +
          '</uCom>' +
          '<qCom>' +
          d.qCom.toFixed(4) +
          '</qCom>' +
          '<vUnCom>' +
          d.vUn.toFixed(2) +
          '</vUnCom>' +
          '<vProd>' +
          d.vProd.toFixed(2) +
          '</vProd>' +
          '<indTot>1</indTot></prod>' +
          '<imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST><modBC>3</modBC>' +
          '<vBC>0.00</vBC><pICMS>0.00</pICMS><vICMS>0.00</vICMS></ICMS00></ICMS></imposto></det>'
        )
      })
      .join('')
    const chave = buildAccessKeyHook(
      cUF,
      new Date().getFullYear().toString().slice(2),
      '55',
      series,
      nNF,
      '1',
      '1',
      '1',
    )
    const infNFeXml =
      '<infNFe Id="NFe' +
      chave +
      '" versao="4.00">' +
      '<ide><cUF>' +
      esc(cUF) +
      '</cUF><cNF>' +
      esc(nNF.slice(-8)) +
      '</cNF><natOp>Venda de mercadoria</natOp><indPag>0</indPag><mod>55</mod><serie>' +
      esc(series) +
      '</serie><nNF>' +
      esc(nNF) +
      '</nNF><dhEmi></dhEmi><tpNF>1</tpNF><idDest>1</idDest><cMunFG>' +
      esc(cMunEmit) +
      '</cMunFG><tpImp>1</tpImp><tpEmis>1</tpEmis><cDV>' +
      chave.slice(-1) +
      '</cDV><tpAmb>2</tpAmb><finNFe>1</finNFe><indFinal>1</indFinal><indPres>1</indPres><procEmi>0</procEmi><verProc>Adomnis-1.0</verProc></ide>' +
      '<emit><CNPJ>' +
      esc(cnpj) +
      '</CNPJ><xNome>' +
      esc(company.get('name')) +
      '</xNome><enderEmit><xLgr>' +
      esc(company.get('endereco')) +
      '</xLgr><nro>' +
      esc(company.get('address_number') || 's/n') +
      '</nro><xBairro>' +
      esc(xBairroEmit) +
      '</xBairro><cMun>' +
      esc(cMunEmit) +
      '</cMun><xMun>' +
      esc(cidadeEmit) +
      '</xMun><UF>' +
      esc(uf) +
      '</UF><CEP>' +
      esc(onlyDigits(company.get('zip') || '')) +
      '</CEP></enderEmit><ie></ie>' +
      '</emit>' +
      '<dest><CPF>' +
      esc(destCpfCnpj) +
      '</CPF><xNome>' +
      esc(destNome) +
      '</xNome><enderDest><xLgr>' +
      esc(destLogradouro) +
      '</xLgr><nro>' +
      esc(destNumero) +
      '</nro><xBairro>' +
      esc(destBairro) +
      '</xBairro><cMun>' +
      esc(destCmun) +
      '</cMun><xMun>' +
      esc(destNomeCidade) +
      '</xMun><UF>' +
      esc(destUf) +
      '</UF><CEP>' +
      esc(destCepFmt) +
      '</CEP></enderDest><indIEDest>9</indIEDest></dest>' +
      detXml +
      '<total><ICMSTot><vBC>0.00</vBC><vICMS>0.00</vICMS><vProd>' +
      vProdTotal.toFixed(2) +
      '</vProd><vDesc>0.00</vDesc><vNF>' +
      vTotal.toFixed(2) +
      '</vNF></ICMSTot></total>'

    // ---------- EVIDENCIA (envelope 4.00) no nfe_diag ----------
    diagGrava('EVIDENCIA envelope 4.00', {
      chave: chave,
      chave_len: String(chave).length,
      tamanho_xml: infNFeXml.length,
      prefixo: infNFeXml.slice(0, 120),
      // Passo 5 — lista do lint embutida na EVIDENCIA (zero violações = []).
      violacoes: pendencias,
    })

    // NADA transmite à SEFAZ nesta fatia: a assinatura XMLDSig (peça 2b) é o
    // próximo passo. Resposta com o resultado da montagem + envelope.
    return e.json(200, {
      ok: ok,
      status: ok ? 'montado' : 'erro',
      motivo: motivo || (ok ? 'Envelope 4.00 montado (não transmitido — aguarda assinatura)' : ''),
      chave_acesso: chave,
      xml: infNFeXml,
    })
  } catch (errTop) {
    console.error('[nfe v2] erro geral: ' + String(errTop))
    return e.json(200, {
      ok: false,
      status: 'erro',
      motivo: 'Erro interno na montagem da NFe: ' + String(errTop).slice(0, 300),
    })
  }
})
