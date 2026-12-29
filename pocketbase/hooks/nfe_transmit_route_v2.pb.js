/**
 * ROTA /backend/v1/nfe/transmit — v2 (passo 2: envelope XML 4.00)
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

  // ---------- entrada ----------

  const user = e.auth
  if (!user) {
    return e.json(401, { ok: false, motivo: 'Não autenticado.' })
  }

  let body = {}
  try {
    body = e.requestInfo().body || {}
  } catch (_) {}
  const saleId = txt(body.sale_id)
  if (!saleId) {
    return e.json(200, { ok: false, motivo: 'Venda não informada (sale_id).' })
  }

  let companyId = ''
  let company = null
  let emitter = null
  let sale = null
  let existing = null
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
    const emitters = $app.findRecordsByFilter('nfe_emitters', 'company = {:c}', '-updated', 1, 0, {
      c: companyId,
    })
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
  const cMunEmit = onlyDigits(company.get('ibge_code'))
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
    motivo = 'Código IBGE do município do emitente (cMun, 7 dígitos, da UF) ausente ou inválido.'
  }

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
      esc(company.get('neighborhood')) +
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
      '  </infNFe>\n' +
      '</NFe>\n'
  }

  // ---------- EVIDENCIA no nfe_diag ----------

  const evidencia = {
    sale_id: saleId,
    serie_bruta: txt(serieBruta),
    serie_emitida: ok ? series : '',
    nnf_bruto: txt(nNFBruto),
    nnf_emitido: ok ? nNF : '',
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
    '[nfe v2] envelope 4.00 montado: chave=' + chave + ' (' + chave.length + ' dígitos) cDV=' + cDV,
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
})
