// ============================================================================
// ROTA DE DIAGNÓSTICO TEMPORÁRIA: POST /backend/v1/suppliers/diag-create
//
// Reproduz o create de fornecedor (coleção "suppliers") no SERVIDOR e devolve
// JSON com o motivo exato de qualquer falha. Versão BLINDADA: nenhuma etapa
// pode derrubar a rota — qualquer exceção vira campo no JSON de resposta
// (sempre HTTP 200). Cada etapa também grava console.log imediato (início e
// resultado), para que mesmo um crash imprevisto deixe rastro no log de hooks.
//
// IMPORTANTE (JSVM v0.36): RecordUpsertForm.validate() NÃO EXISTE no JSVM
// ("Object has no member 'validate'") — derrubava a rota com 500. A validação
// campo a campo acontece no próprio SAVE: o erro devolvido por $app.save()
// já traz status/message/data de cada campo. Por isso NÃO usamos nem
// .validate() nem RecordUpsertForm aqui — só a API garantida do JSVM:
// new Record(collection), record.set, $app.save, $app.delete.
//
// Etapas (cada uma isolada em try/catch próprio):
//   0. auth    — token superuser é OPCIONAL e NUNCA aborta: tenta 'admin',
//                depois 'auth' (o segredo da plataforma é token type "auth").
//                O contexto de create usa a SESSÃO do request (e.auth).
//   1. user    — usuário ERP alvo: e.auth → body.userId → e-mail fixo.
//   2. debug   — monta o record com o payload mínimo, SEM gravar e SEM
//                validate: só confirma que os sets funcionam e lista os
//                campos required da coleção (para achar exigências faltando).
//   3. rule    — $app.canAccessRecord com a createRule da coleção: mostra se a
//                REGRA de API rejeita (regra rejeitada não devolve data).
//   4. create  — create REAL via $app.save (caminho de baixo nível, o mesmo
//                que o form usa por baixo). Se falhar, o erro completo
//                (status, message, data campo a campo) volta no JSON — é o
//                mesmo erro que o usuário recebe como 400 "Failed to create
//                record." sem data.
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

  // Marcador de início de etapa: se a rota morrer DENTRO de uma etapa antes
  // do logStage dela, o log ainda mostra onde estava.
  const markStage = (name) => {
    try {
      console.log('diag-create: inicio etapa ' + name)
    } catch (_m) {}
  }

  // Serialização defensiva: name, message, status, code, data (campo a
  // campo — como propriedade OU como função, o JSVM varia), response e
  // String() cru — nada pode estourar aqui.
  const serializeErr = (err) => {
    if (!err) return null
    const out = { name: '', message: '', raw: '', status: 0, code: '', data: null, response: null }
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
      out.code = String(err.code || '')
    } catch (_c) {}

    // data: pode vir como propriedade (objeto campo→{message}) ou como
    // método err.data(). Tenta os dois, cada um no seu try/catch.
    const flatData = (d) => {
      if (!d || typeof d !== 'object')
        return d === undefined || d === null ? null : { raw: String(d) }
      const flat = {}
      const keys = Object.keys(d)
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i]
        const v = d[k]
        try {
          flat[k] =
            v && v.message
              ? String(v.message)
              : v && typeof v === 'object'
                ? JSON.stringify(v)
                : String(v)
        } catch (_fv) {
          flat[k] = '(inacessivel)'
        }
      }
      return flat
    }
    try {
      const d = err.data
      if (typeof d === 'function') {
        out.data = flatData(d())
      } else if (d !== undefined && d !== null) {
        out.data = flatData(d)
      }
    } catch (_dProp) {
      try {
        out.data = flatData(err.data())
      } catch (_dFn) {}
    }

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
    markStage('request')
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
    markStage('user')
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
    if (targetCompanyId) {
      payload.company = targetCompanyId
    }

    // ---- 2) MONTAGEM do record (SEM gravar, SEM validate) ----------------
    // O JSVM não tem RecordUpsertForm.validate(); a validação real acontece
    // no $app.save (etapa create). Aqui só confirmamos que o record aceita os
    // sets e listamos os campos required da coleção.
    markStage('debug')
    const debugOut = { ok: null, camposRequired: null, documentDepoisDoSet: '', err: null }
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
      debugOut.ok = true
      try {
        debugOut.documentDepoisDoSet = String(rec.get('document') || '')
      } catch (_g) {}
      // Lista de campos required: ajuda a apontar exigência faltando no
      // payload. Se a introspecção não existir no JSVM, só anota e segue.
      try {
        const required = []
        const fields = collection.fields
        const total = Number(fields.length || 0)
        for (let i = 0; i < total; i++) {
          try {
            const f = fields[i]
            if (f && f.required) required.push(String(f.name || ''))
          } catch (_fi) {
            required.push('(campo ' + i + ' inacessivel)')
          }
        }
        debugOut.camposRequired = required
      } catch (errFields) {
        debugOut.camposRequired = '(introspeccao indisponivel: ' + String(errFields) + ')'
      }
    } catch (errForm) {
      debugOut.ok = false
      debugOut.err = serializeErr(errForm)
    }
    logStage('debug', debugOut)

    // ---- 3) REGRA de API: canAccessRecord com a sessão do request ---------
    markStage('rule')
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
            company: targetCompanyId,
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

    // ---- 4) CREATE REAL via $app.save (validação campo a campo no erro) ---
    markStage('create')
    const createOut = { ok: false, id: '', err: null, deleteErr: '' }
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
      $app.save(rec)
      createOut.ok = true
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
      id: createOut.id,
      err: createOut.err,
      errRaw: createOut.errRaw || '',
    })

    // ---- 5) LIMPEZA: apaga o registro de teste (delete server-side) -------
    if (createOut.ok && createdRecord) {
      markStage('limpeza')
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
        id: createOut.id,
        err: createOut.err,
        errRaw: createOut.errRaw || '',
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
