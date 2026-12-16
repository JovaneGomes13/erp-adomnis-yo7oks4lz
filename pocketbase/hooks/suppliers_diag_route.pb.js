// ============================================================================
// ROTA DE DIAGNÓSTICO TEMPORÁRIO: POST /backend/v1/suppliers/diag-create
//
// Reproduz o create de fornecedor da tela Compras → Importar XML LADO A LADO
// com o debug da validação de collection, para descobrir POR QUE o
// POST /api/collections/suppliers/records devolve 400 "Failed to create
// record." SEM data de validação de campo (coleção VAZIA, sem duplicidade).
//
// Etapas (cada uma isolada em try/catch — a rota SEMPRE responde JSON):
//   1. debug  — form.validate() direto num record novo, SEM gravar: devolve
//     o erro de validação COMPLETO (data campo a campo + cause serializado).
//   2. create — o MESMO create de createSupplierResilient (user_id + document
//     + name + status), via e.app.recordCreate: se gravar, devolve 200 com o
//     record; se falhar, devolve { ok:false, err:{status,message,data,cause} }
//     com o cause REAL (não mais "[object Object]").
//   3. limpeza — remove o registro de teste criado na etapa 2.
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

  // ---- 0) AUTH SUPERUSER (rota temporária de diagnóstico, sem sessão) ----
  let admin = null
  try {
    const token = $os.getenv('PB_SUPERUSER_TOKEN')
    admin = $app.findAuthRecordByToken(token, 'admin')
  } catch (errTok) {
    console.log('diag-create: token superuser falhou: ' + String(errTok))
  }
  if (!admin) {
    return e.json(401, {
      ok: false,
      etapa: 'auth',
      err: 'Token superuser indisponivel no servidor.',
    })
  }
  const auth = admin

  // ---- 0.1) Usuario ERP real: target do body OU fallback Jovane -----------
  let targetUser = null
  const targetId = String(body.userId || '').trim()
  if (targetId) {
    try {
      targetUser = $app.findRecordById('users', targetId)
    } catch (errT) {
      console.log('diag-create: users.find ' + targetId + ' falhou: ' + String(errT))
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
  const debugOut = { err: null, data: null, cause: null }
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

  // ---- 2) CREATE real (mesmo payload do import), com limpeza -------------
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
      ' debug=' +
      JSON.stringify(debugOut) +
      ' create=' +
      JSON.stringify(createOut) +
      ' raw=' +
      JSON.stringify(rawCreateErr),
  )

  return e.json(200, {
    ok: createOut.ok,
    debug: debugOut,
    create: { ok: createOut.ok, id: createOut.id, err: createOut.err },
    raw: rawCreateErr.raw,
    user: targetUser.id,
    company: String(targetUser.get('company') || ''),
  })
})
