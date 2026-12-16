// ============================================================================
// ROTA DE DIAGNÓSTICO TEMPORÁRIA: POST /backend/v1/suppliers/diag-create
//
// Reproduz o create de fornecedor (coleção "suppliers") no SERVIDOR e devolve
// JSON com o motivo exato de qualquer falha. Versão BLINDADA: nenhuma etapa
// pode derrubar a rota — qualquer exceção vira campo no JSON de resposta
// (sempre HTTP 200). Cada etapa também grava console.log imediato, para que
// mesmo um crash abaixo do esperado deixe rastro no log de hooks.
//
// Etapas (cada uma isolada em try/catch próprio):
//   0. auth    — token superuser é OPCIONAL e NUNCA aborta: tenta 'admin',
//                depois 'auth' (o segredo da plataforma é token type "auth").
//                O contexto de create usa a SESSÃO do request (e.auth).
//   1. user    — usuário ERP alvo: e.auth → body.userId → e-mail fixo.
//   2. debug   — form.validate() num record novo, SEM gravar: erro de
//                validação campo a campo.
//   3. rule    — $app.canAccessRecord com a createRule da coleção: mostra se a
//                REGRA de API rejeita (regra rejeitada não devolve data).
//   4. create  — create REAL via form.submit (mesmo caminho do app). Se
//                falhar, tenta via $app.save (caminho de baixo nível, sem
//                regras de API) para separar "erro de validação/DB" de "erro
//                de regra/request". Ambos os erros brutos voltam no JSON.
//   5. limpeza — apaga o registro de teste criado (delete server-side).
//
// TEMPORÁRIA: remover assim que a causa do 400 for identificada e corrigida.
// Requer usuário autenticado (a regra create de suppliers é só para
// autenticados e o payload exige user_id).
//
// JSVM: NADA de declarações top-level fora do callback (Hook scoping error).
// ============================================================================

routerAdd('POST', '/backend/v1/suppliers/diag-create', (e) => {
  const stages = []

  // Log por etapa: sobrevive mesmo se uma etapa seguinte crashar de forma
  // imprevista — o log de hooks mostra exatamente até onde a rota chegou.
  const logStage = (name, obj) => {
    stages.push(name)
    try {
      console.log('diag-create[' + name + ']: ' + JSON.stringify(obj || {}))
    } catch (_) {
      try {
        console.log('diag-create[' + name + '] (obj nao serializavel)')
      } catch (_2) {}
    }
  }

  // Serialização defensiva: message, name, status, data (campo a campo),
  // response (se existir no JSVM) e String() cru — nada pode estourar aqui.
  const serializeErr = (err) => {
    if (!err) return null
    const out = { name: '', message: '', raw: '', status: 0, data: null, response: null }
    try {
      out.raw = String(err)
    } catch (_r) {}
    try {
      out.name = String(err.name || (err.constructor && err.constructor.name) || '')
    } catch (_n) {}
    try {
      out.message = String(err.message || err)
    } catch (_m) {}
    try {
      out.status = Number(err.status || 0)
    } catch (_s) {}
    try {
      const d = err.data
      if (d && typeof d === 'object') {
        const flat = {}
        const keys = Object.keys(d)
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i]
          const v = d[k]
          flat[k] = v && v.message ? String(v.message) : String(v)
        }
        out.data = flat
      } else if (d !== undefined && d !== null) {
        out.data = { raw: String(d) }
      }
    } catch (_d) {}
    try {
      const r = err.response
      if (r) {
        if (typeof r === 'object') {
          const flat = {}
          const keys = Object.keys(r)
          for (let i = 0; i < keys.length; i++) {
            const k = keys[i]
            try {
              const v = r[k]
              flat[k] = v && typeof v === 'object' ? JSON.stringify(v) : String(v)
            } catch (_rv) {
              flat[k] = '(inacessivel)'
            }
          }
          out.response = flat
        } else {
          out.response = { raw: String(r) }
        }
      }
    } catch (_resp) {}
    return out
  }

  try {
    // ---- 0) REQUEST INFO + AUTH (superuser opcional, nunca aborta) --------
    let info = null
    let body = {}
    let reqAuth = null
    try {
      info = e.requestInfo()
      body = (info && info.body) || {}
      reqAuth = (info && info.auth) || null
      logStage('request', {
        temAuth: !!reqAuth,
        requestAuthId: reqAuth ? String(reqAuth.id || '') : '',
        bodyKeys: body && typeof body === 'object' ? Object.keys(body) : [],
      })
    } catch (errInfo) {
      logStage('request', { err: serializeErr(errInfo) })
    }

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
        adminNote = 'ok como admin'
      } catch (errTok) {
        try {
          admin = $app.findAuthRecordByToken(adminTok, 'auth')
          adminNote = 'admin rejeitado (' + String(errTok) + '); ok como auth'
        } catch (errTok2) {
          adminNote = 'token rejeitado: ' + String(errTok) + ' | como auth: ' + String(errTok2)
        }
      }
    }
    logStage('auth', { adminResolvido: !!admin, note: adminNote })

    // ---- 1) USUÁRIO ERP ALVO: sessão do request → body.userId → fixo ------
    let targetUser = reqAuth
    let userSource = reqAuth ? 'request-auth' : ''
    if (!targetUser) {
      const targetId = String(body.userId || '').trim()
      if (targetId) {
        try {
          targetUser = $app.findRecordById('users', targetId)
          userSource = 'body.userId'
        } catch (errT) {
          logStage('user', { err: 'findRecordById ' + targetId + ': ' + String(errT) })
        }
      }
    }
    if (!targetUser) {
      try {
        targetUser = $app.findAuthRecordByEmail('jovanegomes13@gmail.com')
        userSource = 'email-fixo'
      } catch (errE) {
        logStage('user', { err: 'email fixo: ' + String(errE) })
      }
    }
    if (!targetUser) {
      logStage('fim', { ok: false, motivo: 'usuario ERP nao encontrado' })
      return e.json(200, {
        ok: false,
        etapa: 'user',
        err: 'Usuario ERP nao encontrado (sem sessao no request, sem userId no body e email fixo inexistente).',
        superuser: { presente: !!admin, note: adminNote },
        stages: stages,
      })
    }

    let targetCompanyId = ''
    try {
      targetCompanyId = String(targetUser.get('company') || '')
    } catch (_c) {}
    logStage('user', {
      id: String(targetUser.id || ''),
      company: targetCompanyId,
      fonte: userSource,
    })

    const doc = String(body.document || '').trim() || 'DIAG-SEM-DOC'
    const name = String(body.name || '').trim() || 'DIAG Fornecedor'
    const payload = {
      user_id: String(targetUser.id || ''),
      document: doc,
      name: name,
      status: 'Ativo',
    }

    // ---- 2) VALIDAÇÃO de collection (SEM gravar nada) ---------------------
    const debugOut = { ok: null, err: null, documentDepoisDoSet: '' }
    try {
      const collection = e.app.findCollectionByNameOrId('suppliers')
      const rec = new Record(collection)
      rec.set('user_id', payload.user_id)
      rec.set('document', payload.document)
      rec.set('name', payload.name)
      rec.set('status', payload.status)
      const form = new RecordUpsertForm(e.app, rec)
      try {
        form.validate()
        debugOut.ok = true
      } catch (errV) {
        debugOut.ok = false
        debugOut.err = serializeErr(errV)
      }
      try {
        debugOut.documentDepoisDoSet = String(rec.get('document') || '')
      } catch (_g) {}
    } catch (errForm) {
      debugOut.ok = false
      debugOut.err = serializeErr(errForm)
    }
    logStage('debug', debugOut)

    // ---- 3) REGRA de API: canAccessRecord com a sessão do request ---------
    const ruleOut = { createRule: '', allowed: null, err: null }
    try {
      const collection = e.app.findCollectionByNameOrId('suppliers')
      ruleOut.createRule = String(collection.createRule || '')
      if (ruleOut.createRule) {
        const infoAsUser = {
          body: {
            user_id: payload.user_id,
            document: payload.document,
            name: payload.name,
            status: payload.status,
          },
          auth: targetUser,
        }
        ruleOut.allowed = e.app.canAccessRecord(collection, infoAsUser, ruleOut.createRule)
      } else {
        ruleOut.err = 'createRule vazia (null = somente superuser)'
      }
    } catch (errRule) {
      ruleOut.err = serializeErr(errRule)
    }
    logStage('rule', ruleOut)

    // ---- 4) CREATE REAL — via form.submit (mesmo caminho do app) ----------
    const createOut = { ok: false, via: '', id: '', err: null, saveErr: null, deleteErr: '' }
    let createdRecord = null
    try {
      const collection = e.app.findCollectionByNameOrId('suppliers')
      const rec = new Record(collection)
      rec.set('user_id', payload.user_id)
      rec.set('document', payload.document)
      rec.set('name', payload.name)
      rec.set('status', payload.status)
      if (targetCompanyId) {
        rec.set('company', targetCompanyId)
      }
      const form = new RecordUpsertForm(e.app, rec)
      form.submit()
      createOut.ok = true
      createOut.via = 'form.submit'
      createdRecord = rec
      try {
        createOut.id = String(rec.id || '')
      } catch (_i) {}
    } catch (errC) {
      createOut.err = serializeErr(errC)
      createOut.errRaw = String(errC)
    }
    logStage('create', {
      ok: createOut.ok,
      via: createOut.via,
      id: createOut.id,
      err: createOut.err,
      errRaw: createOut.errRaw || '',
    })

    // ---- 4b) Fallback baixo nível: $app.save (sem regras de API) ----------
    // Se o form.submit falhou, isola se o problema é validação/DB (aqui tb
    // falha) ou camada de request/regra (aqui passa).
    if (!createOut.ok) {
      try {
        const collection = e.app.findCollectionByNameOrId('suppliers')
        const rec2 = new Record(collection)
        rec2.set('user_id', payload.user_id)
        rec2.set('document', payload.document)
        rec2.set('name', payload.name)
        rec2.set('status', payload.status)
        if (targetCompanyId) {
          rec2.set('company', targetCompanyId)
        }
        $app.save(rec2)
        createdRecord = rec2
        createOut.ok = true
        createOut.via = '$app.save'
        try {
          createOut.id = String(rec2.id || '')
        } catch (_i2) {}
      } catch (errS) {
        createOut.saveErr = serializeErr(errS)
        createOut.saveErrRaw = String(errS)
      }
      logStage('create-save', {
        ok: createOut.ok,
        via: createOut.via,
        id: createOut.id,
        err: createOut.saveErr,
        errRaw: createOut.saveErrRaw || '',
      })
    }

    // ---- 5) LIMPEZA: apaga o registro de teste (delete server-side) -------
    if (createOut.ok && createdRecord) {
      try {
        $app.delete(createdRecord)
        createOut.deleted = true
      } catch (errDel) {
        try {
          $app.delete($app.findRecordById('suppliers', createOut.id))
          createOut.deleted = true
        } catch (errDel2) {
          createOut.deleteErr = String(errDel) + ' | ' + String(errDel2)
        }
      }
      logStage('limpeza', { deleted: !!createOut.deleted, err: createOut.deleteErr || '' })
    }

    // ---- RESPOSTA FINAL (sempre 200) -------------------------------------
    logStage('fim', { ok: createOut.ok })
    return e.json(200, {
      ok: createOut.ok,
      etapa: 'create',
      auth: {
        requestAuthPresente: !!reqAuth,
        requestAuthId: reqAuth ? String(reqAuth.id || '') : '',
        requestAuthEmail: (() => {
          try {
            return reqAuth ? String(reqAuth.get('email') || '') : ''
          } catch (_e) {
            return '(indisponivel)'
          }
        })(),
        superuserResolvido: !!admin,
        superuserNote: adminNote,
        targetUser: String(targetUser.id || ''),
        targetUserFonte: userSource,
        company: targetCompanyId,
      },
      payload: payload,
      debug: debugOut,
      rule: ruleOut,
      create: {
        ok: createOut.ok,
        via: createOut.via,
        id: createOut.id,
        err: createOut.err,
        errRaw: createOut.errRaw || '',
        saveErr: createOut.saveErr,
        saveErrRaw: createOut.saveErrRaw || '',
        deleted: !!createOut.deleted,
        deleteErr: createOut.deleteErr || '',
      },
      stages: stages,
    })
  } catch (fatal) {
    // Rede final: qualquer exceção não prevista vira JSON 200 — a rota NUNCA
    // responde 500.
    const ser = serializeErr(fatal)
    logStage('fatal', ser)
    try {
      return e.json(200, {
        ok: false,
        etapa: 'fatal',
        err: ser,
        raw: String(fatal),
        stages: stages,
      })
    } catch (_json) {
      return e.json(200, { ok: false, etapa: 'fatal', raw: String(fatal) })
    }
  }
})
