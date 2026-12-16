// ============================================================================
// ROTA DE DIAGNÓSTICO TEMPORÁRIA: POST /backend/v1/suppliers/diag-create
//
// Reproduz o create de fornecedor (coleção "suppliers") no SERVIDOR e devolve
// JSON com o motivo exato de qualquer falha. Sempre responde HTTP 200 —
// nenhuma etapa pode derrubar a rota.
//
// LIÇÕES APRENDIDAS (JSVM PocketBase v0.36, à custa de bugs reais):
//   - RecordUpsertForm.validate() NÃO EXISTE ("Object has no member 'validate'")
//     → validação campo a campo acontece no próprio $app.save().
//   - $app.canAccessRecord ESTEVE EM CAUSA NUM CRASH REAL: na rodada anterior o
//     log mostrou "inicio etapa rule" e NADA depois — a etapa rule crashou a
//     rota inteira (panic que escapou do try/catch) e o create nunca rodou.
//     Por isso a etapa rule agora é SÓ INFORMATIVA, roda POR ÚLTIMO (depois do
//     create e da limpeza), com guarda de typeof, e um snapshot completo do
//     diagnóstico é gravado no log de hooks ANTES dela (sobrevive a um panic).
//   - JSVM: NADA de declarações top-level fora do callback (Hook scoping
//     error); qualquer membro não garantido é tratado como OPCIONAL (typeof).
//
// Etapas (cada uma isolada em try/catch PRÓPRIO — uma etapa que lança vira
// campo no JSON e o fluxo segue para a próxima):
//   0. request — info do request + auth da sessão (não aborta).
//   1. auth    — token superuser OPCIONAL: tenta 'admin', depois 'auth'
//                (o segredo da plataforma é token type "auth").
//   2. user    — usuário ERP alvo: e.auth → body.userId → e-mail fixo.
//   3. debug   — monta o record com o payload mínimo, SEM gravar e SEM
//                validate; lista os campos required da coleção.
//   4. create  — create REAL via $app.save. Se falhar, o erro completo
//                (name, message, status, code, data campo a campo, response,
//                raw) volta no JSON.
//   5. limpeza — apaga o registro de teste (delete server-side; se falhar,
//                vira deleteErr no JSON).
//   6. rule    — SÓ INFORMATIVA, POR ÚLTIMO: canAccessRecord com a createRule.
//
// TEMPORÁRIA: remover assim que a causa do 400 for identificada e corrigida.
// ============================================================================

routerAdd('POST', '/backend/v1/suppliers/diag-create', (e) => {
  const stages = []

  // App garantido: e.app quando existir, senão $app (global do JSVM).
  const appOf = () => {
    try {
      if (e && e.app) return e.app
    } catch (_ea) {}
    return $app
  }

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
  // String() cru — nada pode estourar aqui. A própria serialização está
  // envolvida em try/catch: no pior caso devolve { raw }.
  const serializeErr = (err) => {
    const fallback = () => {
      try {
        return { raw: String(err) }
      } catch (_r2) {
        return { raw: '(erro nao serializavel)' }
      }
    }
    try {
      if (!err) return null
      const out = {
        name: '',
        message: '',
        raw: '',
        status: 0,
        code: '',
        data: null,
        response: null,
      }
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
    } catch (_fatalSer) {
      return fallback()
    }
  }

  // Estado compartilhado entre as etapas (declarado no topo do callback —
  // JSVM não tolera declarações top-level fora dele).
  let info = null
  let body = {}
  let reqAuth = null
  let admin = null
  let adminNote = ''
  let targetUser = null
  let userSource = ''
  let targetCompanyId = ''
  let payload = null
  const debugOut = { ok: null, camposRequired: null, documentDepoisDoSet: '', err: null }
  const createOut = { ok: false, id: '', err: null, errRaw: '', deleted: false, deleteErr: '' }
  const ruleOut = { createRule: '', allowed: null, nota: '', err: null }
  let createdRecord = null

  try {
    // ---- 0) REQUEST INFO (nunca aborta) -----------------------------------
    markStage('request')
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

    // ---- 1) AUTH SUPERUSER (opcional, nunca aborta) ------------------------
    markStage('auth')
    try {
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
          admin = appOf().findAuthRecordByToken(adminTok, 'admin')
          adminNote = 'ok como admin'
        } catch (errTok) {
          try {
            admin = appOf().findAuthRecordByToken(adminTok, 'auth')
            adminNote = 'admin rejeitado (' + String(errTok) + '); ok como auth'
          } catch (errTok2) {
            adminNote = 'token rejeitado: ' + String(errTok) + ' | como auth: ' + String(errTok2)
          }
        }
      }
      logStage('auth', { adminResolvido: !!admin, note: adminNote })
    } catch (errAuth) {
      logStage('auth', { err: serializeErr(errAuth) })
    }

    // ---- 2) USUÁRIO ERP ALVO: sessão do request → body.userId → fixo ------
    markStage('user')
    try {
      targetUser = reqAuth
      userSource = reqAuth ? 'request-auth' : ''
      if (!targetUser) {
        const targetId = String(body.userId || '').trim()
        if (targetId) {
          try {
            targetUser = appOf().findRecordById('users', targetId)
            userSource = 'body.userId'
          } catch (errT) {
            logStage('user', { err: 'findRecordById ' + targetId + ': ' + String(errT) })
          }
        }
      }
      if (!targetUser) {
        try {
          targetUser = appOf().findAuthRecordByEmail('jovanegomes13@gmail.com')
          userSource = 'email-fixo'
        } catch (errE) {
          logStage('user', { err: 'email fixo: ' + String(errE) })
        }
      }
    } catch (errUser) {
      logStage('user', { err: serializeErr(errUser) })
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
    try {
      targetCompanyId = String(targetUser.get('company') || '')
    } catch (_c) {}
    logStage('user', {
      id: String(targetUser.id || ''),
      company: targetCompanyId,
      fonte: userSource,
    })

    // ---- payload mínimo (nunca aborta) ------------------------------------
    try {
      const doc = String(body.document || '').trim() || 'DIAG-SEM-DOC'
      const name = String(body.name || '').trim() || 'DIAG Fornecedor'
      payload = {
        user_id: String(targetUser.id || ''),
        document: doc,
        name: name,
        status: 'Ativo',
      }
      if (targetCompanyId) {
        payload.company = targetCompanyId
      }
    } catch (errPayload) {
      logStage('payload', { err: serializeErr(errPayload) })
    }
    if (!payload) {
      logStage('fim', { ok: false, motivo: 'payload nao montado' })
      return e.json(200, {
        ok: false,
        etapa: 'payload',
        err: 'Falha ao montar o payload de teste.',
        stages: stages,
      })
    }

    // ---- 3) MONTAGEM do record (SEM gravar, SEM validate) -----------------
    markStage('debug')
    try {
      const collection = appOf().findCollectionByNameOrId('suppliers')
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

    // ---- 4) CREATE REAL via $app.save (validação campo a campo no erro) ---
    // RODA ANTES da etapa rule: a rule é só informativa e foi ela que
    // crashou a rota na rodada anterior — o create não pode ficar atrás dela.
    markStage('create')
    try {
      const collection = appOf().findCollectionByNameOrId('suppliers')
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
      try {
        createOut.errRaw = String(errC)
      } catch (_rc) {}
    }
    logStage('create', {
      ok: createOut.ok,
      id: createOut.id,
      err: createOut.err,
      errRaw: createOut.errRaw,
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
          try {
            createOut.deleteErr = String(errDel) + ' | ' + String(errDel2)
          } catch (_de) {
            createOut.deleteErr = '(falha na limpeza, erro nao serializavel)'
          }
        }
      }
      logStage('limpeza', { deleted: createOut.deleted, err: createOut.deleteErr })
    }

    // ---- snapshot no log ANTES da etapa rule -------------------------------
    // Se canAccessRecord causar panic (como na rodada anterior), o log de
    // hooks já tem TODO o diagnóstico do create — a etapa rule nunca pode
    // custar a informação principal.
    const responseSemRule = {
      ok: createOut.ok,
      etapa: 'create',
      auth: {
        requestAuthPresente: !!reqAuth,
        requestAuthId: reqAuth ? String(reqAuth.id || '') : '',
        superuserResolvido: !!admin,
        superuserNote: adminNote,
        targetUser: String(targetUser.id || ''),
        targetUserFonte: userSource,
        company: targetCompanyId,
      },
      payload: payload,
      debug: debugOut,
      create: createOut,
      stages: stages,
    }
    try {
      console.log('diag-create[pre-rule]: ' + JSON.stringify(responseSemRule))
    } catch (_snap) {
      try {
        console.log('diag-create[pre-rule]: createOk=' + createOut.ok + ' id=' + createOut.id)
      } catch (_snap2) {}
    }

    // ---- 6) REGRA de API (SÓ INFORMATIVA, POR ÚLTIMO) ----------------------
    // canAccessRecord é membro NÃO GARANTIDO: tratado como opcional (typeof).
    // Se lançar (incluindo "Object has no member"), captura, registra e segue
    // — NUNCA impede o create (que já rodou) nem a resposta.
    markStage('rule')
    try {
      const collection = appOf().findCollectionByNameOrId('suppliers')
      try {
        ruleOut.createRule = String(collection.createRule || '')
      } catch (errCR) {
        ruleOut.nota = 'createRule ilegivel: ' + String(errCR)
      }
      if (!ruleOut.createRule) {
        ruleOut.err = 'createRule vazia (null = somente superuser)'
      } else {
        const canFn = appOf().canAccessRecord
        if (typeof canFn !== 'function') {
          ruleOut.err = 'canAccessRecord indisponivel no JSVM (typeof: ' + typeof canFn + ')'
        } else {
          try {
            // Usa o requestInfo REAL do request (completo) com a auth trocada
            // pelo usuário alvo — um objeto sintético mínimo pode ser a causa
            // de panic na avaliação da regra.
            let infoForRule = null
            try {
              infoForRule = e.requestInfo()
              if (infoForRule && typeof infoForRule === 'object') {
                infoForRule.auth = targetUser
                try {
                  infoForRule.body = {
                    user_id: payload.user_id,
                    document: payload.document,
                    name: payload.name,
                    status: payload.status,
                    company: targetCompanyId,
                  }
                } catch (_ib) {}
              }
            } catch (_ri) {
              infoForRule = null
            }
            if (!infoForRule) {
              infoForRule = {
                body: {
                  user_id: payload.user_id,
                  document: payload.document,
                  name: payload.name,
                  status: payload.status,
                  company: targetCompanyId,
                },
                auth: targetUser,
              }
            }
            ruleOut.allowed = canFn.call(appOf(), collection, infoForRule, ruleOut.createRule)
          } catch (errRule) {
            ruleOut.err = serializeErr(errRule)
          }
        }
      }
    } catch (errRuleOuter) {
      ruleOut.err = serializeErr(errRuleOuter)
    }
    logStage('rule', ruleOut)

    // ---- RESPOSTA FINAL (sempre 200) -------------------------------------
    logStage('fim', { ok: createOut.ok })
    try {
      return e.json(200, {
        ok: createOut.ok,
        etapa: 'create',
        auth: responseSemRule.auth,
        payload: payload,
        debug: debugOut,
        rule: ruleOut,
        create: createOut,
        stages: stages,
      })
    } catch (errJson) {
      // Até a montagem do JSON final tem rede própria: devolve versão mínima.
      try {
        console.log('diag-create[json-final-err]: ' + String(errJson))
      } catch (_lj) {}
      return e.json(200, {
        ok: createOut.ok,
        etapa: 'create',
        createOk: createOut.ok,
        createErrRaw: createOut.errRaw,
        createId: createOut.id,
        stages: stages,
      })
    }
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
        createOk: createOut.ok,
        createErrRaw: createOut.errRaw,
        createId: createOut.id,
        stages: stages,
      })
    } catch (_json) {
      return e.json(200, { ok: false, etapa: 'fatal', raw: String(fatal) })
    }
  }
})
