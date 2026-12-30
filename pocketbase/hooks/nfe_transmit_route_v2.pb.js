/**
 * ROTA /backend/v1/nfe/transmit — v2 (passo 3: cascatas município/bairro)
 *
 * Reconstrução em partes do hook de transmissão de NFe. Esta rodada (passo 5)
 * MONTA o envelope <NFe><infNFe Id="NFe{chave}"><ide>…</ide><emit>…</emit>,
 * valida a chave de acesso (44 dígitos + cDV módulo 11), roda o LINT do
 * leiaute 4.00 (checklist de pendências nomeadas ANTES de qualquer envio),
 * grava EVIDENCIAS no nfe_diag e responde com o resultado da montagem.
 *
 * NÃO transmite à SEFAZ e NÃO assina o XML (passos seguintes).
 * Fonte de referência das fórmulas: commit 769473f (0.0.360).
 *
 * PocketBase JSVM: tudo fica DENTRO do callback da rota (o runtime não enxerga
 * declarações de topo a partir de callbacks).
 */

routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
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

    // ---------- rede: leitura COMO TEXTO (a VM tem problemas de conversão com
    // corpo grande — nunca usar e.json/res.json direto em fontes externas) ----------

    var httpGetText = function (url, timeoutMs) {
      var out = { status: 0, body: '' }
      try {
        var client = $httpclient.new()
        var resp = client.get(url, timeoutMs || 15000)
        out.status = resp.statusCode
        out.body = String(resp.body || '')
      } catch (errNet) {
        out.body = ''
        out.error = String(errNet)
      }
      return out
    }

    // ---------- normalização (maiósculas, sem acentos) ----------

    var normalizaCidade = function (v) {
      var s = txt(v)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/[^A-Z0-9 ]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      return s
    }

    // A resposta de rede chega como TEXTO: procurar o par (codigo_ibge, nome)
    // nas DUAS ordens (BrasilAPI) e o formato id/nome da API oficial do IBGE.
    var achaCodigoIbgeNaLista = function (body, nomeNorm) {
      try {
        var s = String(body || '')
        var m
        var reA = /"codigo_ibge"\s*:\s*"?(\d{7})"?\s*,\s*"nome"\s*:\s*"((?:[^"\\]|\\.)*)"/g
        while ((m = reA.exec(s)) !== null) {
          if (normalizaCidade(txt(m[2])) === nomeNorm) return m[1]
        }
        var reB = /"nome"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"codigo_ibge"\s*:\s*"?(\d{7})"?/g
        while ((m = reB.exec(s)) !== null) {
          if (normalizaCidade(txt(m[1])) === nomeNorm) return m[2]
        }
        var reC = /"id"\s*:\s*(\d{7})\s*,\s*"nome"\s*:\s*"((?:[^"\\]|\\.)*)"/g
        while ((m = reC.exec(s)) !== null) {
          if (normalizaCidade(txt(m[2])) === nomeNorm) return m[1]
        }
      } catch (_) {}
      return ''
    }

    // Popula a tabela IBGE local com o município resolvido na rede (as próximas
    // emissões resolvem SEM rede). Idempotente: ignora se o código já existe.
    var gravaMunicipioLocal = function (ufSigla, nome, codigo) {
      try {
        var col = $app.findCollectionByNameOrId('ibge_municipios')
        var ja = $app.findRecordsByFilter('ibge_municipios', 'codigo = {:c}', '', 1, 0, {
          c: codigo,
        })
        if (ja.length > 0) return
        var rec = new Record(col)
        rec.set('uf', ufSigla)
        rec.set('nome', nome)
        rec.set('codigo', codigo)
        $app.save(rec)
      } catch (errMun) {
        console.warn('[nfe v2] ibge_municipios: ' + String(errMun))
      }
    }

    // ---------- EVIDENCIA no nfe_diag (campo test + JSON em detail) ----------

    var diagGrava = function (test, detail) {
      try {
        var diagCol = $app.findCollectionByNameOrId('nfe_diag')
        var diag = new Record(diagCol)
        diag.set('company', companyId)
        diag.set('test', String(test))
        diag.set('status', 'info')
        diag.set('verdict', 'ok')
        diag.set('exit', '')
        diag.set('detail', JSON.stringify(detail))
        $app.save(diag)
      } catch (errDiag) {
        console.error('[nfe v2] falha ao gravar ' + test + ': ' + String(errDiag))
      }
    }

    // ---------- entrada ----------

    const user = e.auth
    if (!user) {
      return e.json(401, { ok: false, motivo: 'Não autenticado.' })
    }

    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (_) {}
    saleId = txt(body.sale_id)
    if (!saleId) {
      return e.json(200, { ok: false, motivo: 'Venda não informada (sale_id).' })
    }

    companyId = ''
    let company = null
    let emitter = null
    let sale = null
    let existing = null
    let customer = null
    try {
      const userRec = $app.findRecordById('users', user.id)
      companyId = txt(userRec.get('company')) || txt(user.get('company'))
      if (!companyId) {
        return e.json(200, { ok: false, motivo: 'Empresa do usuário não identificada.' })
      }
      company = $app.findRecordById('companies', companyId)
      sale = $app.findRecordById('sales', saleId)
      if (txt(sale.get('company')) !== companyId) {
        return e.json(200, { ok: false, motivo: 'Venda não pertence à empresa do usuário.' })
      }
      const emitters = $app.findRecordsByFilter(
        'nfe_emitters',
        'company = {:c}',
        '-updated',
        1,
        0,
        {
          c: companyId,
        },
      )
      if (emitters.length > 0) emitter = emitters[0]
      const notes = $app.findRecordsByFilter(
        'nfe_notes',
        'sale_id = {:s} && company = {:c}',
        '-created',
        1,
        0,
        { s: saleId, c: companyId },
      )
      if (notes.length > 0) existing = notes[0]
      // 0.0.368 — a coleção sales NÃO tem campo de cliente: o vínculo
      // venda → cliente vive nos títulos a receber (accounts_receivable tem
      // customer_id + sale_id). Recarregar SEMPRE o cadastro ATUAL do cliente
      // (o dest_data da nota é um retrato de 21/12, pode estar vazio/defasado).
      try {
        const custId = txt(sale.get('customer_id'))
        if (custId) customer = $app.findRecordById('customers', custId)
      } catch (_) {
        customer = null
      }
      if (!customer) {
        try {
          const ars = $app.findRecordsByFilter(
            'accounts_receivable',
            'sale_id = {:s} && company = {:c}',
            '-created',
            5,
            0,
            { s: saleId, c: companyId },
          )
          for (let i = 0; i < ars.length && !customer; i++) {
            const arCust = txt(ars[i].get('customer_id'))
            if (arCust) {
              try {
                customer = $app.findRecordById('customers', arCust)
              } catch (_) {
                customer = null
              }
            }
          }
        } catch (errAr) {
          console.warn(
            '[nfe v2] recarga do cliente via accounts_receivable falhou: ' + String(errAr),
          )
          customer = null
        }
      }
    } catch (err) {
      return e.json(200, { ok: false, motivo: 'Falha ao ler venda/empresa: ' + String(err) })
    }

    // ---------- Peça 2a — Certificado A1: carregar, decifrar, abrir o .pfx ----
    // Roda ANTES da montagem do envelope. Sem certificado kind='nfe' a rota
    // aborta com motivo nomeado ("certificado ausente"); com o .pfx aberto
    // grava EVIDENCIA do que foi extraído (chave privada? certificado? tamanhos)
    // e segue o fluxo normal ("montado") como antes. NADA é assinado aqui.
    var senhaCert = ''
    var senhaDecifrada = ''
    var certAbertoOk = false
    {
      var motivoCert = ''
      var detalhePfx = {}
      // 0.0.379 — a senha DIGITADA no modal de transmissão (cert_password) é a
      // PRIMEIRA a ser tentada: é descartável e é a que o usuário confirma nesta
      // emissão (mesma convenção da NFS-e). Depois tenta a decifrada do registro
      // (cascata em TENTATIVAS_SENHA abaixo) — o primeiro PFX que abre vence.
      var senhaDigitada = ''
      try {
        var bodyCertPw = (e.requestInfo() && e.requestInfo().body) || {}
        if (bodyCertPw.cert_password) senhaDigitada = String(bodyCertPw.cert_password)
      } catch (errBodyPw) {}
      var buscaCert = []
      try {
        buscaCert = $app.findRecordsByFilter(
          'nfse_certificates',
          'company = {:c} && kind = "nfe"',
          '-updated',
          1,
          0,
          { c: companyId },
        )
      } catch (errCertBusca) {
        motivoCert = 'Falha ao buscar o certificado da empresa: ' + String(errCertBusca)
      }
      // Fallback (bug kind 0.0.377): registro gravado antes da correção ficou
      // com kind='nfse' ou vazio. Se a busca por kind='nfe' não achar, procura
      // por empresa SEM o filtro de kind (mesma coleção, um certificado por
      // empresa) e PROMOVE o registro para kind='nfe' — o arquivo e a senha
      // cifrada são reutilizados; nada é reenviado.
      var promoveuKind = false
      if (!motivoCert && buscaCert.length === 0) {
        try {
          buscaCert = $app.findRecordsByFilter(
            'nfse_certificates',
            'company = {:c}',
            '-updated',
            1,
            0,
            { c: companyId },
          )
        } catch (errCertBusca2) {
          motivoCert = 'Falha ao buscar o certificado da empresa: ' + String(errCertBusca2)
        }
        if (!motivoCert && buscaCert.length > 0) {
          try {
            buscaCert[0].set('kind', 'nfe')
            $app.save(buscaCert[0])
            promoveuKind = true
            console.log(
              '[nfe v2] certificado: registro ' +
                buscaCert[0].id +
                " promovido de kind='" +
                String(buscaCert[0].original().get('kind') || '') +
                "' para 'nfe'",
            )
          } catch (errPromove) {
            console.log('[nfe v2] certificado: promoção de kind falhou — ' + String(errPromove))
          }
        }
      }
      if (!motivoCert && buscaCert.length === 0) {
        motivoCert = 'Certificado ausente'
      }
      if (!motivoCert) {
        var certRec = buscaCert[0]
        var certFile = String(certRec.get('cert_file') || '')
        if (!certFile) motivoCert = 'Certificado sem arquivo .pfx'
        if (!motivoCert) {
          // Lê o .pfx do storage — MESMAS convenções de caminho do
          // nfe_emitter_route.pb.js (pb_data/storage/<colId>/<recId>/<arquivo>).
          var colIdCert = ''
          try {
            colIdCert = String(certRec.collectionId || '')
          } catch (_) {}
          if (!colIdCert) {
            try {
              colIdCert = String(certRec.collection().id || '')
            } catch (_) {}
          }
          var basePathCert = ''
          try {
            basePathCert = String(certRec.baseFilesPath() || '')
          } catch (_) {}
          var candsPfx = []
          if (basePathCert) {
            candsPfx.push('pb_data/' + basePathCert + '/' + certFile)
            candsPfx.push(basePathCert + '/' + certFile)
          }
          if (colIdCert) {
            candsPfx.push('pb_data/storage/' + colIdCert + '/' + certRec.id + '/' + certFile)
          }
          candsPfx.push('storage/' + certFile)
          var pfxBytes = null
          for (var ci2 = 0; ci2 < candsPfx.length && !pfxBytes; ci2++) {
            try {
              var b2 = $os.readFile(candsPfx[ci2])
              if (b2 && (typeof b2.length !== 'number' || b2.length > 0)) {
                pfxBytes = b2
                detalhePfx.pfx_caminho = candsPfx[ci2]
                detalhePfx.pfx_bytes = typeof b2.length === 'number' ? b2.length : -1
              }
            } catch (_) {}
          }
          if (!pfxBytes) motivoCert = 'Arquivo .pfx não encontrado no servidor'
        }
        // ---------- CASCATA DE SENHAS (0.0.379) ----------
        // Cada senha candidata é experimentada no parser; o primeiro PFX que
        // abre vence. Obrigatório ter pelo menos a senha DIGITADA (o modal a
        // exige) — a decifrada do registro é fallback (pode estar com a chave
        // errada ou decifrada duas vezes; nunca bloqueia a digitada).
        if (!motivoCert) {
          var TENTATIVAS_SENHA = []
          if (senhaDigitada) TENTATIVAS_SENHA.push({ fonte: 'digitada', valor: senhaDigitada })
          var passwordEnc = String(certRec.get('password_enc') || '')
          var senhaDecifradaOk = false
          if (passwordEnc) {
            // Decifra a senha — MESMO mecanismo de nfe_emitter_route.pb.js /
            // nfse_transmit_route.pb.js: sha256(segredo + ':nfse-cert-a1')
            // slice(0,32) como chave AES-32 do $security.decrypt.
            var secretRaw = 'adomnis-nfse-cert-v1'
            try {
              if ($secrets.has('NFS_E_CERT_SECRET')) secretRaw = $secrets.get('NFS_E_CERT_SECRET')
            } catch (errSecret) {
              console.log('[nfe v2] NFS_E_CERT_SECRET indisponível — ' + String(errSecret))
            }
            try {
              var dec = String(
                $security.decrypt(
                  passwordEnc,
                  String($security.sha256(secretRaw + ':nfse-cert-a1') || '').slice(0, 32),
                ),
              )
              if (dec) {
                senhaDecifrada = dec
                TENTATIVAS_SENHA.push({ fonte: 'registro', valor: dec })
                senhaDecifradaOk = true
              }
            } catch (errDec) {
              detalhePfx.decrypt_erro = String(errDec).slice(0, 200)
            }
          }
          if (TENTATIVAS_SENHA.length === 0) {
            motivoCert = 'Senha do certificado não cadastrada'
          }
          if (!motivoCert) {
            // Abre o .pfx com o parser puro (p12certlib.pb.js, 0.0.385 — cópia
            // integral do pkcs12.pb.js publicado sob NOME NOVO: em runtime o
            // deploy entregou o pkcs12.pb.js velho/truncado, 182523 bytes sem
            // module.exports na cauda; nome novo força cópia fresca do deploy).
            // Extração APENAS — nada é assinado nesta etapa. O parser distingue
            // senha errada (MAC check falha ⇒ "Senha errada do certificado") de
            // qualquer outra falha de estrutura DER ("PFX não abre").
            var pkcs12 = null
            var senhaErradaEmAlgumaTentativa = false
            var toBytesPfx = function (raw) {
              if (typeof raw === 'string') {
                var outP = new Array(raw.length)
                for (var ip = 0; ip < raw.length; ip++) outP[ip] = raw.charCodeAt(ip) & 0xff
                return outP
              }
              return raw
            }
            try {
              // Caminho ABSOLUTO via __hooks: require relativo ('./p12certlib.pb.js')
              // resolve contra o CWD do processo PocketBase, não contra pb_hooks,
              // e morre com "Invalid module" (docs: js-overview #relative-paths).
              // 0.0.385 — o parser se registra em globalThis.__p12CertLibExports
              // (chave NOVA, só existe se o NOVO arquivo carregou) e mantém
              // globalThis.__pkcs12Exports como compat. A referência DIRETA no
              // globalThis sobrevive a qualquer normalização do objeto devolvido
              // pelo require (na execução de 30/12 ele veio vazio). Se o
              // globalThis não estiver lá, cai para o próprio require do NOVO
              // arquivo e a EVIDENCIA nomeia a fonte usada.
              var pkcs12Req = null
              try {
                pkcs12Req = require(__hooks + '/p12certlib.pb.js')
              } catch (errReqP12) {
                pkcs12Req = null
                detalhePfx.pk12_require_erro = String(errReqP12).slice(0, 200)
              }
              var pkcs12Glob = null
              var pk12FonteGlob = ''
              try {
                if (globalThis && globalThis.__p12CertLibExports) {
                  pkcs12Glob = globalThis.__p12CertLibExports
                  pk12FonteGlob = 'globalThis.__p12CertLibExports'
                } else if (globalThis && globalThis.__pkcs12Exports) {
                  pkcs12Glob = globalThis.__pkcs12Exports
                  pk12FonteGlob = 'globalThis.__pkcs12Exports'
                }
              } catch (_) {
                pkcs12Glob = null
              }
              if (pkcs12Glob && typeof pkcs12Glob.extractCertAndKeyFromPfx === 'function') {
                pkcs12 = pkcs12Glob
                detalhePfx.pk12_fonte = pk12FonteGlob
              } else if (pkcs12Req) {
                pkcs12 = pkcs12Req
                detalhePfx.pk12_fonte = 'require'
              }
              detalhePfx.modulo_carregado = !!pkcs12
              try {
                detalhePfx.pk12_chaves = pkcs12 ? Object.keys(pkcs12).join(',') : ''
              } catch (_) {
                detalhePfx.pk12_chaves = 'erro ao listar'
              }
              // 0.0.384 — PROVA VIA DISCO (hipótese 1): ler o arquivo DO DISCO
              // onde o hook roda e gravar tamanho + cauda (~400 chars finais).
              // Se a cauda não contiver module.exports/extractCertAndKeyFromPfx,
              // o deploy serviu arquivo velho/truncado — a causa é de deploy.
              // 0.0.385 — agora aponta para o NOVO arquivo (p12certlib.pb.js).
              try {
                var pk12Src = $os.readFile(__hooks + '/p12certlib.pb.js')
                // $os.readFile pode devolver string OU array de bytes (mesmo
                // comportamento do .pfx acima): normalizar antes de fatiar.
                var pk12Str = ''
                if (typeof pk12Src === 'string') {
                  pk12Str = pk12Src
                } else if (pk12Src && typeof pk12Src.length === 'number') {
                  var pedacos = []
                  for (var ib = 0; ib < pk12Src.length; ib++) {
                    pedacos.push(String.fromCharCode(pk12Src[ib] & 0xff))
                  }
                  pk12Str = pedacos.join('')
                }
                detalhePfx.pk12_deploy_tamanho = pk12Str.length
                detalhePfx.pk12_deploy_cauda = pk12Str.slice(-400)
                detalhePfx.pk12_deploy_tem_export =
                  pk12Str.indexOf('module.exports') !== -1 &&
                  pk12Str.indexOf('extractCertAndKeyFromPfx') !== -1
              } catch (errLeitura) {
                detalhePfx.pk12_deploy_erro = String(errLeitura).slice(0, 200)
              }
              if (typeof (pkcs12 || {}).extractCertAndKeyFromPfx !== 'function') {
                motivoCert = 'Módulo de certificado indisponível'
                detalhePfx.pfx_abre = false
                detalhePfx.pfx_erro =
                  'extractCertAndKeyFromPfx ausente; fonte: ' +
                  String(detalhePfx.pk12_fonte || 'nenhuma') +
                  '; chaves: ' +
                  detalhePfx.pk12_chaves +
                  '; arquivo no disco (p12certlib.pb.js): ' +
                  detalhePfx.pk12_deploy_tamanho +
                  ' bytes, cauda tem export: ' +
                  String(detalhePfx.pk12_deploy_tem_export)
              }
            } catch (errReqP12) {
              // Erro de CARREGAMENTO do módulo — separado do erro de parse.
              motivoCert = 'Módulo de certificado indisponível'
              detalhePfx.pfx_abre = false
              detalhePfx.modulo_carregado = false
              detalhePfx.pfx_erro =
                'falha ao carregar módulo p12certlib.pb.js: ' + String(errReqP12).slice(0, 200)
            }
            var ultimoErroPfx = ''
            for (var ti = 0; ti < TENTATIVAS_SENHA.length && !certAbertoOk && !motivoCert; ti++) {
              var tent = TENTATIVAS_SENHA[ti]
              senhaCert = tent.valor
              try {
                var extraido = pkcs12.extractCertAndKeyFromPfx(toBytesPfx(pfxBytes), senhaCert)
                certAbertoOk = !!extraido && !!extraido.key && !!extraido.cert
                if (certAbertoOk) {
                  detalhePfx.senha_fonte = tent.fonte
                  detalhePfx.senha_len = String(senhaCert).length
                  detalhePfx.pfx_abre = true
                  detalhePfx.chave_privada_presente = !!(extraido && extraido.key)
                  detalhePfx.certificado_presente = !!(extraido && extraido.cert)
                  detalhePfx.chave_tamanho =
                    extraido && extraido.key ? String(extraido.key).length : 0
                  detalhePfx.cert_tamanho =
                    extraido && extraido.cert ? String(extraido.cert).length : 0
                  detalhePfx.chave_formato_pem = !!(extraido && extraido.key)
                    ? String(extraido.key).indexOf('-----BEGIN') === 0
                    : false
                  detalhePfx.cert_formato_pem = !!(extraido && extraido.cert)
                    ? String(extraido.cert).indexOf('-----BEGIN CERTIFICATE') === 0
                    : false
                } else {
                  ultimoErroPfx =
                    'extração sem ' +
                    (!!(extraido && extraido.key) ? 'certificado' : 'chave privada')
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
              // Falha de estrutura DER ou extração sem cert/chave — o parser agora
              // distingue senha errada (MAC não confere) destas falhas aqui.
              // Se TODAS as tentativas bateram no MAC, o problema é a senha, não
              // o arquivo (não pede reenvio do .pfx).
              motivoCert = senhaErradaEmAlgumaTentativa
                ? 'Senha do certificado incorreta'
                : 'PFX não abre'
              detalhePfx.pfx_abre = false
              detalhePfx.chave_privada_presente = false
              detalhePfx.certificado_presente = false
              detalhePfx.pfx_erro = String(ultimoErroPfx || 'sem detalhe').slice(0, 200)
              detalhePfx.tentativas_senha = TENTATIVAS_SENHA.length
            }
          }
        }
      }

      // EVIDENCIA no nfe_diag (mesma coleção/mechanismo das demais etapas).
      try {
        var diagColC = $app.findCollectionByNameOrId('nfe_diag')
        var diagC = new Record(diagColC)
        diagC.set('company', companyId)
        diagC.set('test', 'EVIDENCIA certificado (etapa: certificado)')
        diagC.set('status', motivoCert ? 'erro' : 'info')
        diagC.set('verdict', motivoCert ? 'erro' : 'ok')
        diagC.set('exit', motivoCert || 'pfx aberto e campos extraídos')
        detalhePfx.kind_promovido_para_nfe = promoveuKind
        // 0.0.379 — diagnóstico rico: fontes de senha tentadas, tamanhos e
        // prefixo dos bytes lidos + erro bruto do parser (nomeia a causa na
        // próxima execução, se ainda falhar).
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
        } else if (motivoCert === 'Módulo de certificado indisponível') {
          // 0.0.384 — o modal NOMEIA a causa real com os dados novos (fonte do
          // módulo, tamanho e cauda do arquivo no disco), nunca genérico.
          motivoResposta =
            'Erro interno no servidor — módulo de leitura do certificado indisponível. Causa: ' +
            String(detalhePfx.pfx_erro || detalhePfx.pk12_require_erro || 'sem detalhe')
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
    }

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
          achado = achaCodigoIbgeNaLista(r1.body, nomeEmitNorm)
          if (achado) fonteEmit = 'BrasilAPI'
        }
      } catch (_) {}
      if (!achado) {
        try {
          const r2 = httpGetText(
            'https://servicodados.ibge.gov.br/api/v1/localidades/estados/' + uf + '/municipios',
          )
          ibgeStatus = r2.status
          if (r2.status === 200 && r2.body) {
            achado = achaCodigoIbgeNaLista(r2.body, nomeEmitNorm)
            if (achado) fonteEmit = 'API IBGE (rede)'
          }
        } catch (_) {}
      }
      cMunEmit = achado
      if (achado) gravaMunicipioLocal(uf, cidadeEmit, achado)
    }

    const dt = new Date()
    const iso = dt.toISOString()
    const aa = iso.slice(2, 4)
    const mm = iso.slice(5, 7)
    const cNF = String(Math.floor(Math.random() * 100000000)).padStart(8, '0')

    let chave = ''
    let cDV = -1
    // Passo 5 — LINT do leiaute 4.00: em vez de parar na primeira violação,
    // cada problema vira uma pendência NOMEADA (campo → onde corrigir) e o
    // checklist completo é devolvido de uma vez.
    if (!nNF) {
      pend(
        'ide.nNF',
        'Emissor NFe',
        'Número da nota (nNF) ausente ou inválido — informe o próximo número no Emissor NFe.',
      )
    }
    if (nNF && Number(nNF) > 999999999) {
      pend('ide.nNF', 'Emissor NFe', 'nNF fora do intervalo 1-999999999 do leiaute 4.00.')
    }
    if (Number(series) > 999) {
      pend(
        'ide.serie',
        'Emissor NFe',
        'Série fora do intervalo 0-999 do leiaute 4.00 — ajuste no Emissor NFe.',
      )
    }
    if (cnpj.length !== 14) {
      pend(
        'emit.CNPJ',
        'Minha Empresa',
        'CNPJ do emitente deve ter 14 dígitos — complete em Configurações → Minha Empresa.',
      )
    }
    if (!cUF) {
      pend(
        'ide.cUF',
        'Minha Empresa',
        'UF do emitente inválida ou ausente — complete em Configurações → Minha Empresa.',
      )
    }
    if (cMunEmit.length !== 7 || cMunEmit.slice(0, 2) !== cUF) {
      pend(
        'ide.cMunFG',
        'Minha Empresa',
        cMunEmit.length === 7 && cMunEmit.slice(0, 2) !== cUF
          ? 'Código IBGE do emitente (' + cMunEmit + ') não confere com a UF da nota (' + uf + ').'
          : 'Município do emitente não encontrado na tabela IBGE (cidade=' +
              (cidadeEmit || 'vazio') +
              ', UF=' +
              (uf || 'vazio') +
              ').',
      )
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(iso)) {
      pend('ide.dhEmi', 'Dados da venda', 'Data/hora de emissão em formato inesperado.')
    }
    if (!/^\d{8}$/.test(cNF)) {
      pend('ide.cNF', 'Dados da venda', 'cNF (número aleatório da chave) sem 8 dígitos.')
    }
    // Campos FIXOS do ide (mod=55, tpNF=1, idDest=1, tpImp=1, tpEmis=1,
    // tpAmb=2, finNFe=1, indFinal=1, indPres=1) são literais da rota — sempre
    // conformes; natOp tem default 'VENDA DE MERCADORIA'; cDV é revalidado na
    // chave de 44 dígitos adiante. nro do emit usa fallback 'S/N' e xBairro
    // tem cascata com fallback — ambos nunca chegam vazios ao XML.

    // LINT emit — xNome e enderEmit (xLgr/nro/xBairro/cMun/xMun/UF/CEP)
    const xNomeEmit = txt(company.get('name')).trim()
    const xLgrEmit = txt(company.get('endereco')).trim()
    const xMunEmit = txt(company.get('city')).trim()
    const cepEmit = onlyDigits(company.get('zip'))
    if (!xNomeEmit) {
      pend(
        'emit.xNome',
        'Minha Empresa',
        'Razão social/nome do emitente vazio — complete em Configurações → Minha Empresa.',
      )
    }
    if (!xLgrEmit) {
      pend(
        'emit.enderEmit.xLgr',
        'Minha Empresa',
        'Logradouro do emitente vazio — complete o endereço em Configurações → Minha Empresa.',
      )
    }
    if (!xMunEmit) {
      pend(
        'emit.enderEmit.xMun',
        'Minha Empresa',
        'Cidade do emitente vazia — complete em Configurações → Minha Empresa.',
      )
    }
    if (!/^\d{8}$/.test(cepEmit)) {
      pend(
        'emit.enderEmit.CEP',
        'Minha Empresa',
        'CEP do emitente ausente ou sem 8 dígitos — complete em Configurações → Minha Empresa.',
      )
    }

    // ---------- CASCATA 2 — cMun do destinatário ----------
    // 0.0.368 — a cidade/UF/código do destinatário vêm SEMPRE do CADASTRO ATUAL
    // do cliente (recarregado acima por accounts_receivable.customer_id); o
    // dest_data da nota é um retrato antigo (21/12, com cidade/UF vazios) e só
    // serve de ÚLTIMO fallback por campo quando o cadastro não tem o dado.
    let cMunDest = ''
    let fonteDest = ''
    let cidadeDest = ''
    let ufDest = ''
    let xBairroDest = ''
    let fonteBairro = ''
    // 0.0.370 — estes campos do destinatário são usados na montagem do XML
    // (FORA deste bloco if), então precisam viver no escopo da rota: com
    // `const` dentro do bloco, a montagem estourava ReferenceError
    // "destIdLine is not defined" e a rota respondia 500 genérico.
    let docDest = ''
    let nomeDest = ''
    let logrDest = ''
    let nroDest = ''
    let cplDest = ''
    let cepDest = ''
    let emailDest = ''
    let indIeDest = 9
    let destIdLine = ''
    // Passo 5 — o bloco do destinatário roda SEMPRE (mesmo com pendência no
    // emitente): as pendências do dest precisam entrar no checklist junto.
    {
      const dd = (() => {
        try {
          const raw = existing ? existing.get('dest_data') : null
          return typeof raw === 'object' && raw ? raw : {}
        } catch (_) {
          return {}
        }
      })()
      // Fallback POR CAMPO: cadastro do cliente → dest_data (retrato) → vazio.
      const custCity = customer ? txt(customer.get('city')).trim() : ''
      const custUf = customer ? txt(customer.get('state')).trim().toUpperCase() : ''
      const custIbge = customer ? onlyDigits(customer.get('ibge_code')) : ''
      cidadeDest = custCity || txt(dd.city).trim()
      ufDest = (custUf || txt(dd.state).trim()).toUpperCase()
      cMunDest = custIbge
      if (cMunDest) {
        fonteDest = 'cadastro do cliente'
      } else if (txt(dd.city_code)) {
        cMunDest = onlyDigits(dd.city_code)
        if (cMunDest) fonteDest = 'dest_data.city_code (retrato)'
      }
      if (!cMunDest && cidadeDest && ufDest) {
        const nomeNormD = normalizaCidade(cidadeDest)
        let achadoD = ''
        try {
          const rowsD = $app.findRecordsByFilter('ibge_municipios', 'uf = {:uf}', '', 5000, 0, {
            uf: ufDest,
          })
          for (let k = 0; k < rowsD.length; k++) {
            if (normalizaCidade(rowsD[k].get('nome')) === nomeNormD) {
              achadoD = onlyDigits(rowsD[k].get('codigo'))
              break
            }
          }
          if (achadoD) fonteDest = 'tabela IBGE (local)'
        } catch (_) {}
        cMunDest = achadoD
      }
      if (!cMunDest && cidadeDest && ufDest) {
        let achadoD2 = ''
        try {
          const r3 = httpGetText(
            'https://brasilapi.com.br/api/ibge/municipios/v1/' + ufDest + '?dados=basicos',
          )
          if (r3.status === 200 && r3.body) {
            achadoD2 = achaCodigoIbgeNaLista(r3.body, normalizaCidade(cidadeDest))
            if (achadoD2) fonteDest = 'BrasilAPI'
          }
        } catch (_) {}
        if (!achadoD2) {
          try {
            const r4 = httpGetText(
              'https://servicodados.ibge.gov.br/api/v1/localidades/estados/' +
                ufDest +
                '/municipios',
            )
            if (r4.status === 200 && r4.body) {
              achadoD2 = achaCodigoIbgeNaLista(r4.body, normalizaCidade(cidadeDest))
              if (achadoD2) fonteDest = 'API IBGE (rede)'
            }
          } catch (_) {}
        }
        cMunDest = achadoD2
        if (achadoD2) gravaMunicipioLocal(ufDest, cidadeDest, achadoD2)
      }
      // LINT dest (cMun: 7 dígitos, 2 primeiros = UF da nota) — pendência
      // nomeada em vez de aborto na primeira violação.
      if (cMunDest.length !== 7 || cMunDest.slice(0, 2) !== cUF) {
        pend(
          'dest.enderDest.cMun',
          'Cadastro do cliente',
          cMunDest.length === 7 && cMunDest.slice(0, 2) !== cUF
            ? 'Código IBGE do destinatário (' +
                cMunDest +
                ') não confere com a UF da nota (' +
                uf +
                '). Complete o cadastro do cliente (combo UF/Município).'
            : 'Município do destinatário não encontrado na tabela IBGE (cidade=' +
                (cidadeDest || 'vazio') +
                ', UF=' +
                (ufDest || 'vazio') +
                '). Complete o cadastro do cliente (combo UF/Município).',
        )
        cMunDest = ''
      }
      // ---------- dados do destinatário para o XML ----------
      docDest = onlyDigits(customer ? customer.get('document') : txt(dd.document))
      nomeDest = txt(customer ? customer.get('name') : txt(dd.name)).trim()
      const endCust = customer ? customer : null
      logrDest = txt(endCust ? endCust.get('street') : txt(dd.street)).trim()
      nroDest = txt(endCust ? endCust.get('number') : txt(dd.number)).trim()
      cplDest = txt(endCust ? endCust.get('complement') : txt(dd.complement)).trim()
      cepDest = onlyDigits(endCust ? endCust.get('zip_code') : txt(dd.cep))
      emailDest = txt(endCust ? endCust.get('email') : txt(dd.email)).trim()
      indIeDest = docDest.length === 14 ? 1 : docDest.length === 11 ? 2 : 9
      destIdLine =
        docDest.length === 14
          ? '      <CNPJ>' + docDest + '</CNPJ>'
          : docDest.length === 11
            ? '      <CPF>' + docDest + '</CPF>'
            : ''

      // LINT dest — documento válido, xNome e enderDest completo.
      if (docDest.length !== 14 && docDest.length !== 11) {
        pend(
          'dest.CNPJ/CPF',
          'Cadastro do cliente',
          'Documento do destinatário ausente ou inválido (esperado CPF com 11 ou CNPJ com 14 dígitos) — complete o cadastro do cliente.',
        )
      }
      if (!nomeDest) {
        pend(
          'dest.xNome',
          'Cadastro do cliente',
          'Nome do destinatário vazio — complete o cadastro do cliente.',
        )
      }
      if (!logrDest) {
        pend(
          'dest.enderDest.xLgr',
          'Cadastro do cliente',
          'Logradouro do destinatário vazio — complete o cadastro do cliente.',
        )
      }
      if (!nroDest) {
        pend(
          'dest.enderDest.nro',
          'Cadastro do cliente',
          'Número do endereço do destinatário vazio — complete o cadastro do cliente.',
        )
      }
      if (!cidadeDest) {
        pend(
          'dest.enderDest.xMun',
          'Cadastro do cliente',
          'Cidade do destinatário vazia — complete o cadastro do cliente.',
        )
      }
      if (!ufDest) {
        pend(
          'dest.enderDest.UF',
          'Cadastro do cliente',
          'UF do destinatário vazia — complete o cadastro do cliente.',
        )
      }
      if (!/^\d{8}$/.test(cepDest)) {
        pend(
          'dest.enderDest.CEP',
          'Cadastro do cliente',
          'CEP do destinatário ausente ou sem 8 dígitos — complete o cadastro do cliente.',
        )
      }

      // ---------- CASCATA 3 — xBairro do destinatário ----------
      const bairroBruto = txt(dd.district || dd.neighborhood || '')
      xBairroDest = txt(customer ? customer.get('neighborhood') : '').trim()
      if (xBairroDest) {
        fonteBairro = 'customers.neighborhood'
      } else if (bairroBruto) {
        xBairroDest = bairroBruto
        fonteBairro = 'dest_data (retrato)'
      } else {
        xBairroDest = txt(customer ? customer.get('address') : '').trim()
        if (!xBairroDest) {
          xBairroDest = 'Sem bairro'
          fonteBairro = 'fallback (endereço legado vazio)'
        } else {
          fonteBairro = 'customers.address (legado)'
        }
      }
      xBairroDest = txt(xBairroDest)
        .replace(/\u00a0/g, ' ')
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      if (!xBairroDest) {
        xBairroDest = 'Sem bairro'
        fonteBairro = 'fallback'
      }
    }

    // ---------- LINT det/total — itens e totais da venda ----------
    // Fonte: sale_items (quantity/unit_price/total_price + produto p/ NCM/CFOP)
    // e sales.total (vNF). Itens de serviço não exigem NCM/CFOP.
    let vNF = 0
    try {
      vNF = Number(sale.get('total')) || 0
    } catch (_) {}
    if (!(vNF > 0)) {
      pend(
        'total.ICMSTot.vNF',
        'Dados da venda',
        'Valor total da venda (vNF) ausente ou menor/igual a zero — revise os itens da venda.',
      )
    }
    try {
      const itens = $app.findRecordsByFilter('sale_items', 'sale_id = {:s}', 'created', 500, 0, {
        s: saleId,
      })
      if (itens.length === 0) {
        pend(
          'det',
          'Dados da venda',
          'Venda sem itens — impossível montar os <det> do leiaute 4.00.',
        )
      }
      for (let i = 0; i < itens.length; i++) {
        const it = itens[i]
        const etiqueta = 'itens[' + i + ']'
        const kind = txt(it.get('item_kind')).trim()
        const qCom = Number(it.get('quantity')) || 0
        const vUn = Number(it.get('unit_price')) || 0
        const vProd = Number(it.get('total_price')) || 0
        const prodId = txt(it.get('product_id'))
        let prod = null
        try {
          prod = prodId ? $app.findRecordById('products', prodId) : null
        } catch (_) {
          prod = null
        }
        const nomeItem = prod ? txt(prod.get('name')).trim() : etiqueta
        if (!(qCom > 0)) {
          pend(
            etiqueta + '.qCom',
            'Dados da venda',
            'Item "' + nomeItem + '" com quantidade ausente ou zero — revise a venda.',
          )
        }
        if (!(vUn > 0)) {
          pend(
            etiqueta + '.vUnCom',
            'Dados da venda',
            'Item "' + nomeItem + '" com valor unitário ausente ou zero — revise a venda.',
          )
        }
        if (!(vProd > 0)) {
          pend(
            etiqueta + '.vProd',
            'Dados da venda',
            'Item "' + nomeItem + '" com valor total ausente ou zero — revise a venda.',
          )
        }
        if (kind !== 'servico') {
          const ncm = prod ? onlyDigits(prod.get('ncm')) : ''
          const cfop = prod ? onlyDigits(prod.get('nfe_cfop')) : ''
          if (!/^\d{8}$/.test(ncm)) {
            pend(
              etiqueta + '.NCM',
              'Cadastro do produto',
              'Item "' + nomeItem + '" sem NCM com 8 dígitos — complete o cadastro do produto.',
            )
          }
          if (!/^\d{4}$/.test(cfop)) {
            pend(
              etiqueta + '.CFOP',
              'Cadastro do produto',
              'Item "' + nomeItem + '" sem CFOP com 4 dígitos — complete o cadastro do produto.',
            )
          }
        }
      }
    } catch (errItens) {
      pend('det', 'Dados da venda', 'Falha ao ler os itens da venda: ' + String(errItens))
    }

    // Passo 5 — veredito do lint: só segue para a chave/XML sem pendência.
    ok = pendencias.length === 0
    if (!ok) {
      motivo = 'Revisão pré-transmissão encontrou ' + pendencias.length + ' pendência(s).'
    }

    // ---------- EVIDENCIAS das cascatas (nfe_diag) ----------
    diagGrava('EVIDENCIA cMunFG', {
      bruto: txt(company.get('ibge_code') || company.get('city_code')),
      cidade: cidadeEmit,
      uf: uf,
      emitido: cMunEmit,
      fonte: fonteEmit || 'não resolvido',
      brasilapi_status: brasilStatus,
      ibge_api_status: ibgeStatus,
    })
    diagGrava('EVIDENCIA xBairro emit', {
      bruto: txt(company.get('neighborhood')),
      endereco_legado: txt(company.get('endereco')),
      emitido: xBairroEmit,
      fonte: fonteBairroEmit || 'não montado',
    })
    diagGrava('EVIDENCIA cMun dest', {
      bruto_retrato: (() => {
        try {
          const rr = existing ? existing.get('dest_data') : null
          return typeof rr === 'object' && rr ? txt(rr.city_code) : ''
        } catch (_) {
          return ''
        }
      })(),
      bruto_retrato_cidade: (() => {
        try {
          const rr3 = existing ? existing.get('dest_data') : null
          return typeof rr3 === 'object' && rr3 ? txt(rr3.city) : ''
        } catch (_) {
          return ''
        }
      })(),
      bruto_retrato_uf: (() => {
        try {
          const rr4 = existing ? existing.get('dest_data') : null
          return typeof rr4 === 'object' && rr4 ? txt(rr4.state) : ''
        } catch (_) {
          return ''
        }
      })(),
      customer_id_usado: customer ? txt(customer.id) : '',
      customer_city: customer ? txt(customer.get('city')) : '',
      customer_state: customer ? txt(customer.get('state')) : '',
      customer_ibge_code: customer ? txt(customer.get('ibge_code')) : '',
      cidade: cidadeDest,
      uf: ufDest,
      emitido: cMunDest,
      fonte: fonteDest || 'não resolvido',
    })
    diagGrava('EVIDENCIA xBairro', {
      bruto_retrato: (() => {
        try {
          const rr2 = existing ? existing.get('dest_data') : null
          return typeof rr2 === 'object' && rr2 ? txt(rr2.district || rr2.neighborhood) : ''
        } catch (_) {
          return ''
        }
      })(),
      customer_neighborhood: customer ? txt(customer.get('neighborhood')) : '',
      emitido: xBairroDest,
      fonte: fonteBairro || 'não montado',
    })
    // Passo 5 — EVIDENCIA do resultado do lint (zero violações ou a lista).
    diagGrava('EVIDENCIA lint 4.00', {
      status: pendencias.length === 0 ? 'limpo' : 'pendente',
      total_pendencias: pendencias.length,
      pendencias: pendencias.map(function (p) {
        return p.campo + ' [' + p.onde + ']: ' + p.mensagem
      }),
    })

    if (ok) {
      // Chave (44): cUF(2) AAMM(4) CNPJ(14) mod(2) serie(3) nNF(9) tpEmis(1) cNF(8) cDV(1).
      // Padding fixo só aqui, na chave.
      const base =
        cUF + aa + mm + cnpj + '55' + series.padStart(3, '0') + nNF.padStart(9, '0') + '1' + cNF
      if (base.length !== 43) {
        ok = false
        motivo = 'Chave de acesso sem 43 dígitos antes do cDV.'
      } else {
        // cDV: módulo 11, pesos 2..9 da direita para a esquerda.
        let weight = 2
        let sum = 0
        for (let i = base.length - 1; i >= 0; i--) {
          sum += Number(base.charAt(i)) * weight
          weight = weight === 9 ? 2 : weight + 1
        }
        const dv = 11 - (sum % 11)
        cDV = dv > 9 ? 0 : dv
        chave = base + String(cDV)
        if (!/^\d{44}$/.test(chave)) {
          ok = false
          motivo = 'Chave de acesso não tem 44 dígitos numéricos.'
          chave = ''
        }
      }
    }

    let xml = ''
    if (ok) {
      const dhEmi = iso.slice(0, 19) + '-00:00'
      xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<NFe xmlns="http://www.portalfiscal.inf.br/nfe">\n' +
        '  <infNFe Id="NFe' +
        chave +
        '" versao="4.00">\n' +
        '    <ide>\n' +
        '      <cUF>' +
        cUF +
        '</cUF>\n' +
        '      <cNF>' +
        cNF +
        '</cNF>\n' +
        '      <natOp>' +
        esc(txt(sale.get('natureza_operacao')) || 'VENDA DE MERCADORIA') +
        '</natOp>\n' +
        '      <mod>55</mod>\n' +
        '      <serie>' +
        series +
        '</serie>\n' +
        '      <nNF>' +
        nNF +
        '</nNF>\n' +
        '      <dhEmi>' +
        esc(dhEmi) +
        '</dhEmi>\n' +
        '      <tpNF>1</tpNF>\n' +
        '      <idDest>1</idDest>\n' +
        '      <cMunFG>' +
        cMunEmit +
        '</cMunFG>\n' +
        '      <tpImp>1</tpImp>\n' +
        '      <tpEmis>1</tpEmis>\n' +
        '      <cDV>' +
        cDV +
        '</cDV>\n' +
        '      <tpAmb>2</tpAmb>\n' +
        '      <finNFe>1</finNFe>\n' +
        '      <indFinal>1</indFinal>\n' +
        '      <indPres>1</indPres>\n' +
        '      <procEmi>0</procEmi>\n' +
        '      <verProc>Adomnis ERP</verProc>\n' +
        '    </ide>\n' +
        '    <emit>\n' +
        '      <CNPJ>' +
        cnpj +
        '</CNPJ>\n' +
        '      <xNome>' +
        esc(company.get('name')) +
        '</xNome>\n' +
        '      <enderEmit>\n' +
        '        <xLgr>' +
        esc(company.get('endereco')) +
        '</xLgr>\n' +
        '        <nro>' +
        esc(company.get('address_number') || 'S/N') +
        '</nro>\n' +
        '        <xBairro>' +
        esc(xBairroEmit) +
        '</xBairro>\n' +
        '        <cMun>' +
        cMunEmit +
        '</cMun>\n' +
        '        <xMun>' +
        esc(company.get('city')) +
        '</xMun>\n' +
        '        <UF>' +
        uf +
        '</UF>\n' +
        '        <CEP>' +
        cepEmit +
        '</CEP>\n' +
        '      </enderEmit>\n' +
        '      <IE>' +
        onlyDigits(emitter ? emitter.get('ie') : '') +
        '</IE>\n' +
        '      <CRT>' +
        (onlyDigits(emitter ? emitter.get('crt') : '') || '1') +
        '</CRT>\n' +
        '    </emit>\n' +
        '    <dest>\n' +
        destIdLine +
        '\n' +
        '      <xNome>' +
        esc(nomeDest) +
        '</xNome>\n' +
        '      <enderDest>\n' +
        '        <xLgr>' +
        esc(logrDest) +
        '</xLgr>\n' +
        '        <nro>' +
        esc(nroDest) +
        '</nro>\n' +
        '        <xCpl>' +
        esc(cplDest) +
        '</xCpl>\n' +
        '        <xBairro>' +
        esc(xBairroDest) +
        '</xBairro>\n' +
        '        <cMun>' +
        cMunDest +
        '</cMun>\n' +
        '        <xMun>' +
        esc(cidadeDest) +
        '</xMun>\n' +
        '        <UF>' +
        esc(ufDest) +
        '</UF>\n' +
        '        <CEP>' +
        esc(cepDest) +
        '</CEP>\n' +
        '        <indIEDest>' +
        indIeDest +
        '</indIEDest>\n' +
        (emailDest ? '        <email>' + esc(emailDest) + '</email>\n' : '') +
        '      </enderDest>\n' +
        '    </dest>\n' +
        '  </infNFe>\n' +
        '</NFe>\n'
    }

    // ---------- EVIDENCIA (envelope 4.00) no nfe_diag ----------

    const evidencia = {
      sale_id: saleId,
      serie_bruta: txt(serieBruta),
      serie_emitida: ok ? series : '',
      nnf_bruto: txt(nNFBruto),
      nnf_emitido: ok ? nNF : '',
      cMunFG: cMunEmit,
      cMun_dest: cMunDest,
      xBairro_dest: xBairroDest,
      cDV: ok ? cDV : null,
      idLength: ok ? ('NFe' + chave).length - 3 : null,
      chaveLength: ok ? chave.length : null,
      xml_inicio: ok ? xml.slice(0, 120) : '',
      transmitido: false,
      assinado: false,
      motivo: motivo,
      // Passo 5 — lista do lint embutida na EVIDENCIA (zero violações = []).
      lint: pendencias.map(function (p) {
        return p.campo + ' [' + p.onde + ']: ' + p.mensagem
      }),
    }

    try {
      const diagCol = $app.findCollectionByNameOrId('nfe_diag')
      const diag = new Record(diagCol)
      diag.set('company', companyId)
      diag.set('test', 'EVIDENCIA envelope 4.00')
      diag.set('status', pendencias.length > 0 ? 'pendente' : ok ? 'montado' : 'erro')
      diag.set('verdict', ok ? 'ok' : 'erro')
      diag.set('exit', ok ? chave : motivo)
      diag.set('detail', JSON.stringify(evidencia))
      $app.save(diag)
    } catch (err) {
      console.error('[nfe v2] falha ao gravar EVIDENCIA no nfe_diag: ' + String(err))
    }

    // Passo 5 — CHECKLIST: com QUALQUER pendência, NÃO transmite e responde a
    // lista completa nomeada (HTTP 400 + pendencias[], formato que o modal
    // Emitir NFe já consome como checklist de revisão).
    if (pendencias.length > 0) {
      console.warn(
        '[nfe v2] revisão pré-transmissão: ' +
          pendencias.length +
          ' pendência(s) — nada transmitido',
      )
      return e.json(400, {
        ok: false,
        status: 'pendente',
        motivo:
          'Revisão pré-transmissão: ' + pendencias.length + ' pendência(s). Nada foi transmitido.',
        pendencias: pendencias,
      })
    }

    if (!ok) {
      console.warn('[nfe v2] envelope não montado: ' + motivo)
      return e.json(200, { ok: false, status: 'erro', motivo: motivo })
    }

    console.log(
      '[nfe v2] envelope 4.00 montado: chave=' +
        chave +
        ' (' +
        chave.length +
        ' dígitos) cDV=' +
        cDV,
    )

    return e.json(200, {
      ok: true,
      status: 'montado',
      motivo: 'Envelope 4.00 montado. Transmissão à SEFAZ e assinatura ainda não implementadas.',
      chave: chave,
      numero: nNF,
      serie: series,
      cDV: cDV,
    })
  } catch (errFatal) {
    // 0.0.370 — nunca responder 500: falha não tratada vira JSON estruturado.
    console.error('[nfe v2] erro não tratado na transmissão: ' + String(errFatal))
    try {
      const diagColF = $app.findCollectionByNameOrId('nfe_diag')
      const diagF = new Record(diagColF)
      diagF.set('company', companyId)
      diagF.set('test', 'ERRO fatal (catch geral)')
      diagF.set('status', 'erro')
      diagF.set('verdict', 'erro')
      diagF.set('exit', String(errFatal))
      diagF.set('detail', JSON.stringify({ sale_id: saleId, erro: String(errFatal) }))
      $app.save(diagF)
    } catch (_) {}
    return e.json(200, {
      ok: false,
      status: 'erro',
      motivo: 'Erro interno na transmissão da NFe: ' + String(errFatal),
    })
  }
})
