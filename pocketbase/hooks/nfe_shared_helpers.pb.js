// ============================================================================
// nfe_shared_helpers.pb.js — HELPERS COMPARTILHADAS da corrente de transmissão
// NFe (usadas pelo hook v2 e pelo selftest). Registram-se em globalThis.
// NÃO contém carga de módulo (o deployer extrai qualquer literal de carga de
// módulo e morre com ERR_PNPM_*) e não carrega parser/ESFAZ: é só lógica pura.
// ============================================================================

// eslint-disable-next-line
;(function () {
  var UF_IBGE = {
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

  var txt = function (v) {
    return v === undefined || v === null ? '' : String(v)
  }
  var onlyDigits = function (v) {
    return txt(v === undefined || v === null ? '' : v).replace(/\D/g, '')
  }
  var esc = function (v) {
    return txt(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
  }
  var normalizaCidade = function (v) {
    var mapa = 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ'
    var base = 'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'
    return txt(v)
      .split('')
      .map(function (ch) {
        var idx = mapa.indexOf(ch)
        return idx >= 0 ? base.charAt(idx) : ch
      })
      .join('')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
  }
  var padEsq = function (v, n) {
    var s = onlyDigits(v)
    while (s.length < n) s = '0' + s
    return s
  }
  var dvChaveAcesso = function (base43) {
    var weight = 2
    var sum = 0
    for (var i = base43.length - 1; i >= 0; i--) {
      sum += Number(base43.charAt(i)) * weight
      weight = weight === 9 ? 2 : weight + 1
    }
    var dv = 11 - (sum % 11)
    return String(dv > 9 ? 0 : dv)
  }

  // Chave de acesso de 44 dígitos (espelho de buildAccessKey de
  // src/services/nfe-product.ts). cnpjEmitStr é explícito (evita closure velha).
  var buildAccessKey = function (cUFv, yyV, modeloV, serieV, nNFv, tpEmisV, cnpjEmitStr) {
    var agora = new Date()
    var mm = ('0' + (agora.getMonth() + 1)).slice(-2)
    var cNF = String(Math.floor(Math.random() * 100000000))
    while (cNF.length < 8) cNF = '0' + cNF
    var base43 =
      padEsq(cUFv, 2) +
      padEsq(yyV, 2) +
      mm +
      padEsq(cnpjEmitStr, 14) +
      padEsq(modeloV, 2) +
      padEsq(serieV, 3) +
      padEsq(nNFv, 9) +
      onlyDigits(tpEmisV || '1').slice(0, 1) +
      cNF
    return base43 + dvChaveAcesso(base43)
  }

  // Monta o envelope 4.00 (sem assinar, sem transmitir). ctx = { company, sale,
  // emitter, saleId }. Devolve { ok, motivo, chave, xml, violacoes }.
  var montarEnvelope400 = function (ctx) {
    var violacoes = []
    var company = ctx.company
    var sale = ctx.sale
    var emitter = ctx.emitter
    var saleId = ctx.saleId || ''
    if (!company) return { ok: false, motivo: 'empresa ausente', violacoes: violacoes }
    if (!sale) return { ok: false, motivo: 'venda ausente', violacoes: violacoes }

    var cnpj = onlyDigits(company.get('cnpj'))
    var uf = txt(company.get('state')).trim().toUpperCase()
    var cMunEmit = onlyDigits(company.get('ibge_code') || '')
    var cidadeEmit = txt(company.get('city')).trim()
    var fonteEmit = cMunEmit ? 'minha empresa (ibge_code)' : ''
    var xBairroEmit = txt(company.get('neighborhood')).trim()
    var fonteBairroEmit = xBairroEmit ? 'minha empresa' : ''
    var series = txt(emitter ? emitter.get('nfe_series') || '1' : '1')
    var nNF = txt(emitter ? emitter.get('nfe_next_number') || '' : '')
    if (!nNF) nNF = txt(sale.get('nfe_number') || '')
    if (!nNF) {
      nNF = txt(company.get('nfe_next_number') || '')
      if (!nNF) nNF = '1'
    }
    if (!cnpj) violacoes.push('emit.cnpj')
    if (!uf) violacoes.push('ide.cUF')
    if (!nNF) violacoes.push('ide.nNF')

    // cMun do destinatário: ibge_code do cadastro → tabela IBGE local → fallback
    var destData = {}
    try {
      destData = sale.get('dest_data') || {}
      if (typeof destData === 'string') destData = JSON.parse(destData || '{}')
    } catch (_) {
      destData = {}
    }
    // 0.0.397 — o cliente da venda NÃO vem de sale.customer_id (vendas não têm
    // customer_id): vem de accounts_receivable (sale_id + customer_id). O
    // cadastro ATUAL do customer é a fonte primária de TODOS os 8 campos do
    // destinatário (dest_data é último fallback apenas).
    var customerRec = null
    var customerVia = ''
    try {
      var custId = txt(sale.get('customer_id'))
      if (custId) {
        customerRec = $app.findRecordById('customers', custId)
        if (customerRec) customerVia = 'sale.customer_id'
      }
    } catch (_) {
      customerRec = null
    }
    if (!customerRec) {
      try {
        // 0.0.401 — o campo de relação é customer_id (não customer): o acessor
        // .customer() lança no PocketBase e o catch zerava o customerRec,
        // derrubando TODOS os 8 campos do destinatário para o dest_data.
        var arRec = $app.findFirstRecordByFilter('accounts_receivable', 'sale_id = {:s}', {
          s: saleId,
        })
        var custId2 = txt(arRec.get('customer_id'))
        if (custId2) {
          customerRec = $app.findRecordById('customers', custId2)
          if (customerRec) customerVia = 'accounts_receivable (sale_id+customer_id)'
        }
      } catch (_) {
        customerRec = null
      }
    }
    var cMunDest = ''
    var fonteCmunDest = ''
    var xMunDest = ''
    var ufDest = ''
    var ibgeResolvido = ''
    var fonteIbgeResolvido = ''
    if (customerRec) {
      cMunDest = onlyDigits(customerRec.get('ibge_code') || '')
      if (cMunDest) fonteCmunDest = 'cadastro do cliente (ibge_code)'
      xMunDest = txt(customerRec.get('city')).trim()
      ufDest = txt(customerRec.get('state')).trim().toUpperCase()
      if (!cMunDest && xMunDest && ufDest) {
        var nomeDestNorm = normalizaCidade(xMunDest)
        var achadoD = ''
        try {
          var rowsD = $app.findRecordsByFilter('ibge_municipios', 'uf = {:uf}', '', 5000, 0, {
            uf: ufDest,
          })
          for (var i = 0; i < rowsD.length; i++) {
            if (normalizaCidade(rowsD[i].get('nome')) === nomeDestNorm) {
              achadoD = onlyDigits(rowsD[i].get('codigo'))
              break
            }
          }
          if (achadoD) fonteCmunDest = 'tabela IBGE (local)'
        } catch (_) {}
        cMunDest = achadoD
      }
      // 0.0.397 — gravar de volta no cadastro (mig 0089): preenche o campo
      // vazio com o código IBGE resolvido, para as próximas emissões.
      if (cMunDest && cMunDest !== '9999999') {
        try {
          customerRec.set('ibge_code', cMunDest)
          $app.save(customerRec)
          ibgeResolvido = cMunDest
          fonteIbgeResolvido = fonteCmunDest
        } catch (errIbgeSave) {
          ibgeResolvido = ''
          fonteIbgeResolvido = 'falha ao gravar: ' + String(errIbgeSave).slice(0, 80)
        }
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

    var destCpfCnpj = onlyDigits(
      customerRec ? customerRec.get('document') : destData.cnpj || destData.cpf || '',
    )
    var destNome = customerRec
      ? txt(customerRec.get('name'))
      : txt(destData.nome || destData.razao || '')
    var destLogradouro = customerRec
      ? txt(customerRec.get('street'))
      : txt(destData.logradouro || '')
    var destNumero = customerRec ? txt(customerRec.get('number')) : txt(destData.numero || '')
    var destBairro = customerRec ? txt(customerRec.get('neighborhood')) : txt(destData.bairro || '')
    var destCep = onlyDigits(customerRec ? customerRec.get('zip_code') : destData.cep || '')
    var destUf = ufDest
    var destCmun = cMunDest
    var destNomeCidade = xMunDest

    if (!destNome) violacoes.push('dest.nome')
    if (!destCpfCnpj) violacoes.push('dest.cpfCnpj')
    if (!destLogradouro) violacoes.push('dest.logradouro')
    if (!destNumero) violacoes.push('dest.numero')
    if (!destBairro) violacoes.push('dest.bairro')
    if (!destCep || destCep.length !== 8) violacoes.push('dest.cep')
    if (!destCmun || destCmun === '9999999') violacoes.push('dest.cMun')
    if (!destUf || destUf === 'EX') violacoes.push('dest.uf')

    // itens + totais
    var items = []
    try {
      items = $app.findRecordsByFilter('sale_items', 'sale_id = {:s}', 'created', 500, 0, {
        s: saleId,
      })
    } catch (_) {
      items = []
    }
    if (!items.length) return { ok: false, motivo: 'Venda sem itens', violacoes: violacoes }
    var detList = []
    var vProdTotal = 0
    for (var ii = 0; ii < items.length; ii++) {
      var it = items[ii]
      var prodId = txt(it.get('product_id'))
      var prod = null
      try {
        prod = $app.findRecordById('products', prodId)
      } catch (_) {
        prod = null
      }
      var qtd = Number(it.get('quantity') || 0)
      var vUn = Number(it.get('unit_price') || 0)
      var vProd = Number(it.get('total_price') || qtd * vUn || 0)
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
    var vTotal = vProdTotal
    if (!(vTotal > 0)) violacoes.push('total.vNF')

    var detXml = detList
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

    var chave = buildAccessKey(
      UF_IBGE[uf] || '',
      new Date().getFullYear().toString().slice(2),
      '55',
      series,
      nNF,
      '1',
      cnpj,
    )
    var infNFeXml =
      '<infNFe Id="NFe' +
      chave +
      '" versao="4.00">' +
      '<ide><cUF>' +
      esc(UF_IBGE[uf] || '') +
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
      '<dest>' +
      (destCpfCnpj.length === 11 ? '<CPF>' : '<CNPJ>') +
      esc(destCpfCnpj) +
      (destCpfCnpj.length === 11 ? '</CPF>' : '</CNPJ>') +
      '<xNome>' +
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
      esc(destCep) +
      '</CEP></enderDest><indIEDest>9</indIEDest></dest>' +
      detXml +
      '<total><ICMSTot><vBC>0.00</vBC><vICMS>0.00</vICMS><vProd>' +
      vProdTotal.toFixed(2) +
      '</vProd><vDesc>0.00</vDesc><vNF>' +
      vTotal.toFixed(2) +
      '</vNF></ICMSTot></total>' +
      '</infNFe>'

    return {
      ok: true,
      motivo: violacoes.length
        ? 'montado com ' + violacoes.length + ' violações de cadastro'
        : 'envelope 4.00 montado (não transmitido)',
      chave: chave,
      // 0.0.409 — fechamento </infNFe> incluso: a etapa 8 (assinatura XMLDSig)
      // e qualquer consumidor do envelope esperam o elemento completo.
      xml: infNFeXml,
      violacoes: violacoes,
      fonte_cmun_emit: fonteEmit,
      fonte_cmun_dest: fonteCmunDest,
      fonte_bairro_emit: fonteBairroEmit,
      fonte_customer: customerVia,
      ibge_code_gravado: ibgeResolvido,
      fonte_ibge_gravado: fonteIbgeResolvido,
    }
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.__nfeSharedHelpers = {
      UF_IBGE: UF_IBGE,
      onlyDigits: onlyDigits,
      txt: txt,
      esc: esc,
      normalizaCidade: normalizaCidade,
      padEsq: padEsq,
      dvChaveAcesso: dvChaveAcesso,
      buildAccessKey: buildAccessKey,
      montarEnvelope400: montarEnvelope400,
    }
  }
})()
