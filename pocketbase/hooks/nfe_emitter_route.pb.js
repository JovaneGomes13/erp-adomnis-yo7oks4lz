/**
 * ROTA /backend/v1/nfe/emitter e /backend/v1/nfe/certificate
 *
 * Suporte à tela de configuração do Emissor NFe e Certificado Digital A1.
 * Segue o padrão de segurança e criptografia de nfse_transmit_route e nfe_crypto.js.
 */

routerAdd('GET', '/backend/v1/nfe/emitter', (e) => {
  const user = e.auth
  if (!user) {
    return e.json(401, { ok: false, error: 'Não autenticado.' })
  }

  const userRec = $app.findRecordById('users', user.id)
  const companyId = userRec.get('company') || user.company || ''

  let companyData = null
  if (companyId) {
    try {
      const comp = $app.findRecordById('companies', companyId)
      companyData = {
        razao_social: comp.get('name') || '',
        cnpj: comp.get('cnpj') || '',
      }
    } catch (_) {}
  }

  // Busca configuração do emissor
  let emitter = null
  try {
    const list = $app.findRecordsByFilter('nfe_emitters', 'company = {:c}', '-updated', 1, 0, {
      c: companyId,
    })
    if (list.length > 0) {
      const em = list[0]
      emitter = {
        id: em.id,
        company: em.get('company'),
        ambiente: em.get('ambiente') || 'homologacao',
        serie: Number(em.get('serie')) || 1,
        proximo_numero: Number(em.get('proximo_numero')) || 1,
        regime_tributario: em.get('regime_tributario') || '1',
        crt: em.get('crt') || '1',
        ie: em.get('ie') || '',
        cst_padrao: em.get('cst_padrao') || '',
        csosn_padrao: em.get('csosn_padrao') || '102',
        origem_padrao: em.get('origem_padrao') || '0',
        cfop_padrao: em.get('cfop_padrao') || '5102',
        ncm_padrao: em.get('ncm_padrao') || '',
        aliquota_icms_padrao: Number(em.get('aliquota_icms_padrao')) || 0,
        razao_social: companyData ? companyData.razao_social : '',
        cnpj: companyData ? companyData.cnpj : '',
      }
    }
  } catch (_) {}

  // Busca certificado digital A1 (kind='nfe' ou fallback)
  let certificate = null
  let certificate_saved_password = false
  try {
    let certList = $app.findRecordsByFilter(
      'nfse_certificates',
      'company = {:c} && kind = "nfe"',
      '-updated',
      1,
      0,
      { c: companyId },
    )
    if (certList.length === 0) {
      certList = $app.findRecordsByFilter('nfse_certificates', 'company = {:c}', '-updated', 1, 0, {
        c: companyId,
      })
    }
    if (certList.length > 0) {
      const cr = certList[0]
      certificate = {
        id: cr.id,
        cert_filename: cr.get('cert_filename') || cr.get('cert_file') || 'certificado.pfx',
        cert_expires_at: cr.get('cert_expires_at') || '',
        parse_ok: !!cr.get('parse_ok'),
        updated: cr.get('updated') || '',
      }
      certificate_saved_password = !!cr.get('password_enc')
    }
  } catch (_) {}

  return e.json(200, {
    ok: true,
    emitter,
    company: companyData,
    certificate,
    certificate_saved_password,
  })
})

routerAdd('POST', '/backend/v1/nfe/emitter', (e) => {
  const user = e.auth
  if (!user) {
    return e.json(401, { ok: false, error: 'Não autenticado.' })
  }

  const userRec = $app.findRecordById('users', user.id)
  const companyId = userRec.get('company') || user.company || ''
  if (!companyId) {
    return e.json(400, { ok: false, error: 'Empresa do usuário não identificada.' })
  }

  let body = {}
  try {
    body = e.requestInfo().body || {}
  } catch (_) {}

  const emitterInput = body.emitter || body || {}

  let emitterRec = null
  try {
    const list = $app.findRecordsByFilter('nfe_emitters', 'company = {:c}', '-updated', 1, 0, {
      c: companyId,
    })
    if (list.length > 0) {
      emitterRec = list[0]
    }
  } catch (_) {}

  if (!emitterRec) {
    const col = $app.findCollectionByNameOrId('nfe_emitters')
    emitterRec = new Record(col)
    emitterRec.set('company', companyId)
  }

  if (emitterInput.ambiente !== undefined) emitterRec.set('ambiente', emitterInput.ambiente)
  if (emitterInput.serie !== undefined) emitterRec.set('serie', Number(emitterInput.serie) || 1)
  if (emitterInput.proximo_numero !== undefined)
    emitterRec.set('proximo_numero', Number(emitterInput.proximo_numero) || 1)
  if (emitterInput.regime_tributario !== undefined)
    emitterRec.set('regime_tributario', String(emitterInput.regime_tributario))
  if (emitterInput.crt !== undefined) emitterRec.set('crt', String(emitterInput.crt))
  if (emitterInput.ie !== undefined) emitterRec.set('ie', String(emitterInput.ie || ''))
  if (emitterInput.cst_padrao !== undefined)
    emitterRec.set('cst_padrao', String(emitterInput.cst_padrao || ''))
  if (emitterInput.csosn_padrao !== undefined)
    emitterRec.set('csosn_padrao', String(emitterInput.csosn_padrao || '102'))
  if (emitterInput.origem_padrao !== undefined)
    emitterRec.set('origem_padrao', String(emitterInput.origem_padrao || '0'))
  if (emitterInput.cfop_padrao !== undefined)
    emitterRec.set('cfop_padrao', String(emitterInput.cfop_padrao || '5102'))
  if (emitterInput.ncm_padrao !== undefined)
    emitterRec.set('ncm_padrao', String(emitterInput.ncm_padrao || ''))
  if (emitterInput.aliquota_icms_padrao !== undefined)
    emitterRec.set('aliquota_icms_padrao', Number(emitterInput.aliquota_icms_padrao) || 0)

  $app.save(emitterRec)

  return e.json(200, {
    ok: true,
    emitter: {
      id: emitterRec.id,
      company: emitterRec.get('company'),
      ambiente: emitterRec.get('ambiente') || 'homologacao',
      serie: Number(emitterRec.get('serie')) || 1,
      proximo_numero: Number(emitterRec.get('proximo_numero')) || 1,
      regime_tributario: emitterRec.get('regime_tributario') || '1',
      crt: emitterRec.get('crt') || '1',
      ie: emitterRec.get('ie') || '',
      cst_padrao: emitterRec.get('cst_padrao') || '',
      csosn_padrao: emitterRec.get('csosn_padrao') || '102',
      origem_padrao: emitterRec.get('origem_padrao') || '0',
      cfop_padrao: emitterRec.get('cfop_padrao') || '5102',
      ncm_padrao: emitterRec.get('ncm_padrao') || '',
      aliquota_icms_padrao: Number(emitterRec.get('aliquota_icms_padrao')) || 0,
    },
  })
})
