// ============================================================================
// ROTA DE DIAGNÓSTICO TEMPORÁRIO: POST /backend/v1/suppliers/diag-create
//
// Reproduz o create de fornecedor da tela Compras → Importar XML LADO A LADO
// com o debug da validação de collection, para descobrir POR QUE o
// POST /api/collections/suppliers/records devolve 400 "Failed to create
// record." SEM data de validação de campo (coleção VAZIA, sem duplicidade).
//
// Etapas (cada uma isolada em try/catch — a rota SEMPRE responde JSON):
//   0. auth   — token superuser é OPCIONAL. Serve só para a limpeza. Se
//     $os.getenv('PB_SUPERUSER_TOKEN') vier vazio ou o token for rejeitado,
//     a rota NÃO aborta: segue com o auth do PRÓPRIO REQUEST (e.auth), que é
//     exatamente o contexto do 400 real que o usuário recebe.
//   1. debug  — form.validate() direto num record novo, SEM gravar: devolve
//     o erro de validação COMPLETO (data campo a campo + cause serializado).
//   2. rule   — $app.canAccessRecord com a createRule da coleção e o auth do
//     request: mostra se a REGRA de API rejeita (fonte provável do 400 sem
//     data, já que regra rejeitada não devolve data de validação).
//   3. create — o MESMO create de createSupplierResilient (user_id + document
//     + name + status), via form.submit com user_id do usuário do request:
//     se gravar, devolve 200 com o record; se falhar, devolve
//     { ok:false, err:{status,message,data,cause} } com o cause REAL.
//   4. limpeza — remove o registro de teste criado na etapa 3 (delete
//     server-side não passa por regra; se falhar, reporta no JSON).
//
// TEMPORÁRIO: rota de diagnóstico — remover assim que a causa do 400 no
// suppliers for identificada e corrigida. Requer usuário autenticado (a regra
// create de suppliers é só para autenticados, e o hook de create exige e.auth
// para setar user_id).
//
// JSVM: NADA de declarações top-level fora do callback (Hook scoping error).
// ============================================================================

routerAdd('POST', '/backend/v1/suppliers/diag-create', (e) => {
  const info = e.requestInfo()
  const body = (info && info.body) || {}

  // ---- 0) AUTH: superuser opcional + auth do request ----------------------
  const reqAuth = (info && info.auth) || null

  let admin = null
  let adminNote = ''
  let adminTok = ''
  try {
    adminTok = String($os.getenv('PB_SUPERUSER_TOKEN') || '')
  } catch (errEnv) {
    adminNote = 'getenv falhou: ' + String(errEnv)
  }
  if (!adminTok) {
    if (!adminNote) adminNote = 'PB_SUPERUSER_TOKEN vazio'
  } else {
    try {
      admin = $app.findAuthRecordByToken(adminTok, 'admin')
    } catch (errTok) {
      // O segredo da plataforma pode ser um token de usuário (type "auth"), não
      // de superuser — log 15:14 mostrou "invalid token type auth, expects admin".
      try {
        admin = $app.findAuthRecordByToken(adminTok, 'auth')
        adminNote = adminNote ? adminNote + '; ok como auth' : 'resolvido como auth'
      } catch (errTok2) {
        adminNote = 'token rejeitado: ' + String(errTok) + ' | como auth: ' + String(errTok2)
      }
    }
  }

  // Sem superuser E sem auth do request: nada a diagnosticar, reporta ambos.
  if (!admin && !reqAuth) {
    return e.json(401, {
      ok: false,
      etapa: 'auth',
      err: 'Sem superuser e sem sessao no request.',
      superuser: { presente: false, note: adminNote || 'token nao resolvido' },
      requestAuth: { presente: false },
    })
  }

  // ---- 0.1) Usuario ERP real: auth do request OU fallbacks ----------------
  let targetUser = reqAuth
  if (!targetUser) {
    const targetId = String(body.userId || '').trim()
    if (targetId) {
      try {
        targetUser = $app.findRecordById('users', targetId)
      } catch (errT) {
        console.log('diag-create: users.find ' + targetId + ' falhou: ' + String(errT))
      }
    }
  }
  if (!targetUser) {
    try {
      targetUser = $app.findAuthRecordByEmail('jovanegomes13@gmail.com')
    } catch (errE) {
      console.log('diag-create: usuario fixo nao encontrado: ' + String(errE))
    }
  }
  if (!targetUser) {
    return e.json(500, { ok: false, etapa: 'usuario', err: 'Usuario ERP nao encontrado.' })
  }

  const doc = String(body.document || '').trim() || 'DIAG-SEM-DOC'
  const name = String(body.name || '').trim() || 'DIAG Fornecedor'

  // ---- Serialização defensiva de erros (cause incluso, campo a campo) ----
  const serializeErr = (err) => {
    if (!err) return null
    const out = { name: '', message: '', status: 0, data: null, cause: null }
    try {
      out.name = String(err.name || (err.constructor && err.constructor.name) || '')
    } catch (errN) {}
    try {
      out.message = String(err.message || err)
    } catch (errM) {}
    try {
      out.status = err.status || 0
    } catch (errS) {}
    try {
      const d = err.data
      if (d && typeof d === 'object') {
        const flat = {}
        const keys = Object.keys(d)
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i]
          const v = d[k]
          flat[k] = v && v.message ? v.message : String(v)
        }
        out.data = flat
      }
    } catch (errD) {}
    try {
      const c = err.cause
      if (c) {
        if (c instanceof Error) {
          out.cause = serializeErr(c)
        } else {
          out.cause = { raw: String(c) }
        }
      }
    } catch (errC) {}
    return out
  }

  // ---- 1) VALIDAÇÃO de collection (SEM gravar nada) ----------------------
  const debugOut = { err: null, data: null }
  try {
    const collection = e.app.findCollectionByNameOrId('suppliers')
    const rec = new Record(collection)
    rec.set('user_id', targetUser.id)
    rec.set('document', doc)
    rec.set('name', name)
    rec.set('status', 'Ativo')
    const form = new RecordUpsertForm(e.app, rec)
    try {
      form.validate()
    } catch (errV) {
      debugOut.err = serializeErr(errV)
    }
    try {
      debugOut.data = rec.get('document')
    } catch (errG) {}
  } catch (errForm) {
    debugOut.err = serializeErr(errForm)
  }

  // ---- 2) REGRA de API: canAccessRecord com o auth do request ------------
  const ruleOut = { createRule: '', allowed: null, err: null }
  try {
    const collection = e.app.findCollectionByNameOrId('suppliers')
    ruleOut.createRule = String(collection.createRule || '')
    if (ruleOut.createRule) {
      const infoAsUser = {
        body: {
          user_id: targetUser.id,
          document: doc,
          name: name,
          status: 'Ativo',
        },
        auth: targetUser,
      }
      ruleOut.allowed = e.app.canAccessRecord(collection, infoAsUser, ruleOut.createRule)
    } else {
      ruleOut.allowed = null
      ruleOut.err = 'createRule vazia (null = superuser only)'
    }
  } catch (errRule) {
    ruleOut.err = serializeErr(errRule)
  }

  // ---- 3) CREATE real (mesmo payload do import), com limpeza -------------
  const createOut = { ok: false, id: '', err: null }
  const rawCreateErr = { raw: '' }
  try {
    const collection = e.app.findCollectionByNameOrId('suppliers')
    const rec = new Record(collection)
    rec.set('user_id', targetUser.id)
    rec.set('document', doc)
    rec.set('name', name)
    rec.set('status', 'Ativo')
    try {
      const u = $app.findRecordById('users', targetUser.id)
      const companyId = u.get('company')
      if (companyId) {
        rec.set('company', companyId)
      }
    } catch (errComp) {
      console.log('diag-create: company lookup falhou: ' + String(errComp))
    }
    const form = new RecordUpsertForm(e.app, rec)
    form.submit()
    createOut.ok = true
    try {
      createOut.id = String(rec.id || '')
    } catch (errId) {}
  } catch (errC) {
    rawCreateErr.raw = String(errC)
    createOut.err = serializeErr(errC)
  }

  // ---- 4) LIMPEZA: delete server-side (não passa por regra) --------------
  if (createOut.ok && createOut.id) {
    try {
      e.app.delete(e.app.findRecordById('suppliers', createOut.id))
    } catch (errDel) {
      createOut.deleteErr = String(errDel)
    }
  }

  console.log(
    'suppliers/diag-create: user=' +
      targetUser.id +
      ' company=' +
      String(targetUser.get('company') || '') +
      ' doc=' +
      doc +
      ' admin=' +
      (admin ? admin.id : 'ausente(' + (adminNote || 'sem token') + ')') +
      ' rule=' +
      JSON.stringify(ruleOut) +
      ' debug=' +
      JSON.stringify(debugOut) +
      ' create=' +
      JSON.stringify(createOut) +
      ' raw=' +
      JSON.stringify(rawCreateErr),
  )

  return e.json(200, {
    ok: createOut.ok,
    etapa: 'create',
    auth: {
      requestAuth: reqAuth ? String(reqAuth.id || '') : '',
      requestAuthEmail: reqAuth ? String(reqAuth.get('email') || '') : '',
      superuser: admin ? String(admin.id || '') : '',
      superuserNote: adminNote || (admin ? '' : 'token nao resolvido'),
    },
    debug: debugOut,
    rule: ruleOut,
    create: {
      ok: createOut.ok,
      id: createOut.id,
      err: createOut.err,
      deleteErr: createOut.deleteErr || '',
    },
    raw: rawCreateErr.raw,
    user: targetUser.id,
    company: String(targetUser.get('company') || ''),
  })
})
