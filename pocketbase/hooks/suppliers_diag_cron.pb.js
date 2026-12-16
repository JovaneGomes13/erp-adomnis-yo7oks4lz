// ============================================================================
// CRON TEMPORÁRIO DE DIAGNÓSTICO (rodada 0.0.243): executa o create de
// fornecedor server-side com os mesmos hooks de validação e LOGA a causa
// completa (validate + submit, campo a campo + cause). Executa a cada minuto
// enquanto existir; REMOVER junto com suppliers_diag_route.pb.js quando o
// create de suppliers voltar a funcionar.
//
// JSVM: NADA de declarações top-level fora do callback (Hook scoping error).
// ============================================================================

cronAdd('suppliers_diag_cron', '* * * * *', () => {
  let user = null
  try {
    user = $app.findAuthRecordByEmail('jovanegomes13@gmail.com')
  } catch (errU) {
    console.log('diag-cron: usuario nao encontrado: ' + String(errU))
    return
  }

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

  const debugOut = { err: null, data: null }
  const createOut = { ok: false, id: '', err: null }
  const rawCreateErr = { raw: '' }

  try {
    const collection = $app.findCollectionByNameOrId('suppliers')
    const rec = new Record(collection)
    rec.set('user_id', user.id)
    rec.set('document', 'DIAG-CRON-SEM-DOC')
    rec.set('name', 'DIAG CRON Fornecedor')
    rec.set('status', 'Ativo')
    try {
      const companyId = user.get('company')
      if (companyId) {
        rec.set('company', companyId)
      }
    } catch (errComp) {
      console.log('diag-cron: company lookup falhou: ' + String(errComp))
    }

    const form = new RecordUpsertForm($app, rec)
    try {
      form.validate()
    } catch (errV) {
      debugOut.err = serializeErr(errV)
    }
    try {
      debugOut.data = rec.get('document')
    } catch (errG) {}

    try {
      form.submit()
      createOut.ok = true
      try {
        createOut.id = String(rec.id || '')
      } catch (errId) {}
    } catch (errC) {
      rawCreateErr.raw = String(errC)
      createOut.err = serializeErr(errC)
    }
  } catch (errBig) {
    console.log('diag-cron: erro geral: ' + String(errBig))
    createOut.err = serializeErr(errBig)
  }

  if (createOut.ok && createOut.id) {
    try {
      $app.delete($app.findRecordById('suppliers', createOut.id))
      createOut.limpeza = 'registro de teste removido'
    } catch (errDel) {
      createOut.limpeza = 'falhou: ' + String(errDel)
    }
  }

  // Sem streaming de logs legível nesta plataforma: grava o resultado em
  // nfse_notes (collectionId existente) para leitura via db_query.
  try {
    const nfseCol = $app.findCollectionByNameOrId('nfse_notes')
    const note = new Record(nfseCol)
    note.set('company', String(user.get('company') || ''))
    note.set('status', 'cancelada')
    note.set('competence_date', '2026-12-16')
    note.set('gross_value', 0)
    note.set('number', 'DIAG-CRON')
    note.set('user_id', user.id)
    note.set(
      'dps_payload',
      JSON.stringify({ debug: debugOut, create: createOut, raw: rawCreateErr.raw }),
    )
    $app.save(note)
  } catch (errNote) {
    console.log('DIAG-CRON falhou ao persistir resultado: ' + String(errNote))
  }
})
