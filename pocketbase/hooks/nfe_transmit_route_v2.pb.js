/**
 * ROTA /backend/v1/nfe/transmit — v2 (passo 3: cascatas município/bairro)
 *
 * Reconstrução em partes do hook de transmissão de NFe. Esta rodada apenas
 * MONTA o envelope <NFe><infNFe Id="NFe{chave}"><ide>…</ide><emit>…</emit>,
 * valida a chave de acesso (44 dígitos + cDV módulo 11), grava uma EVIDENCIA
 * no nfe_diag e responde com o resultado da montagem.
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
    if (!nNF) {
      ok = false
      motivo = 'Número da nota (nNF) ausente ou inválido.'
    } else if (Number(series) > 999) {
      ok = false
      motivo = 'Série fora do intervalo 0-999 do leiaute.'
    } else if (Number(nNF) > 999999999) {
      ok = false
      motivo = 'nNF fora do intervalo 1-999999999.'
    } else if (cnpj.length !== 14) {
      ok = false
      motivo = 'CNPJ do emitente deve ter 14 dígitos.'
    } else if (!cUF) {
      ok = false
      motivo = 'UF do emitente inválida ou ausente.'
    } else if (cMunEmit.length !== 7 || cMunEmit.slice(0, 2) !== cUF) {
      ok = false
      motivo =
        'Município do emitente não encontrado na tabela IBGE (cidade=' +
        (cidadeEmit || 'vazio') +
        ', UF=' +
        (uf || 'vazio') +
        '). Complete o cadastro em Configurações → Minha Empresa.'
      if (cMunEmit.length === 7 && cMunEmit.slice(0, 2) !== cUF) {
        motivo =
          'Código IBGE do emitente (' +
          cMunEmit +
          ') não confere com a UF da nota (' +
          uf +
          '). Complete o cadastro em Configurações → Minha Empresa.'
      }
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
    if (ok) {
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
      // guardas de formato (cMun: 7 dígitos, 2 primeiros = UF da nota)
      if (cMunDest.length !== 7 || cMunDest.slice(0, 2) !== cUF) {
        ok = false
        motivo =
          'Município do destinatário não encontrado na tabela IBGE (cidade=' +
          (cidadeDest || 'vazio') +
          ', UF=' +
          (ufDest || 'vazio') +
          '). Complete o cadastro do cliente (combo UF/Município).'
        if (cMunDest.length === 7 && cMunDest.slice(0, 2) !== cUF) {
          motivo =
            'Código IBGE do destinatário (' +
            cMunDest +
            ') não confere com a UF da nota (' +
            uf +
            '). Complete o cadastro do cliente (combo UF/Município).'
        }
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
    }

    try {
      const diagCol = $app.findCollectionByNameOrId('nfe_diag')
      const diag = new Record(diagCol)
      diag.set('company', companyId)
      diag.set('test', 'EVIDENCIA envelope 4.00')
      diag.set('status', ok ? 'montado' : 'erro')
      diag.set('verdict', ok ? 'ok' : 'erro')
      diag.set('exit', ok ? chave : motivo)
      diag.set('detail', JSON.stringify(evidencia))
      $app.save(diag)
    } catch (err) {
      console.error('[nfe v2] falha ao gravar EVIDENCIA no nfe_diag: ' + String(err))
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
