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
//   - $app.canAccessRecord CAUSOU PANIC REAL (500 na rodada 17:55): o log
//     mostrou "inicio etapa rule" e NADA depois — o panic escapou do
//     try/catch do JSVM. A etapa foi REMOVIDA: a rota agora é create +
//     limpeza + um NOVO passo "schema" que mostra as COLUNAS FÍSICAS da
//     tabela (via SQLite), que é onde morava o desync que causava o
//     "no column named address".
//   - JSVM: NADA de declarações top-level fora do callback (Hook scoping
//     error); qualquer membro não garantido é tratado como OPCIONAL (typeof).
//
// Etapas (cada uma isolada em try/catch PRÓPRIO — uma etapa que lança vira
// campo no JSON e o fluxo segue para a próxima):
//   0. request — info do request + auth da sessão (não aborta).
//   1. auth    — token superuser OPCIONAL: tenta 'admin', depois 'auth'
//                (o segredo da plataforma é token type "auth").
//   2. user    — usuário ERP alvo: e.auth → body.userId → e-mail fixo.
//   3. schema  — campos do schema da coleção + COLUNAS FÍSICAS da tabela
//                (PRAGMA table_info via raw SQL) — revela desync.
//   4. debug   — monta o record com o payload mínimo, SEM gravar e SEM
//                validate; lista os campos required da coleção.
//   5. create  — create REAL via $app.save. Se falhar, o erro completo
//                (name, message, status, code, data campo a campo, response,
//                raw) volta no JSON.
//   6. limpeza — apaga o registro de teste (delete server-side; se falhar,
//                vira deleteErr no JSON).
//
// TEMPORÁRIA: remover assim que o usuário confirmar que a criação funciona.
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
  const schemaOut = { campos: null, colunasFisicas: null, err: null }
  const debugOut = { ok: null, camposRequired: null, documentDepoisDoSet: '', err: null }
  const createOut = { ok: false, id: '', err: null, errRaw: '', deleted: false, deleteErr: '' }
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

    // ---- 3) SCHEMA vs TABELA FÍSICA (o desync que causava o 400) ----------
    markStage('schema')
    try {
      const collection = appOf().findCollectionByNameOrId('suppliers')
      const camposSchema = []
      try {
        const fields = collection.fields
        const total = Number(fields.length || 0)
        for (let i = 0; i < total; i++) {
          try {
            const f = fields[i]
            camposSchema.push(String(f.name || '(sem nome)'))
          } catch (_fi) {
            camposSchema.push('(campo ' + i + ' inacessivel)')
          }
        }
      } catch (errFields) {
        camposSchema.push('(introspeccao indisponivel: ' + String(errFields) + ')')
      }
      schemaOut.campos = camposSchema

      // Colunas FÍSICAS da tabela via PRAGMA (raw SQL, leitura).
      try {
        const rows = appOf().db().newQuery('PRAGMA table_info(suppliers)').all()
        const colunas = []
        for (let i = 0; i < rows.length; i++) {
          try {
            colunas.push(String(rows[i].name || ''))
          } catch (_ri) {
            colunas.push('(coluna ' + i + ' inacessivel)')
          }
        }
        schemaOut.colunasFisicas = colunas
      } catch (errPragma) {
        schemaOut.colunasFisicas = '(pragma falhou: ' + String(errPragma) + ')'
      }
    } catch (errSchema) {
      schemaOut.err = serializeErr(errSchema)
    }
    logStage('schema', schemaOut)

    // ---- payload mínimo (nunca aborta) ------------------------------------
    try {
      const doc = String(body.document || '').trim() || 'DIAG123456'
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

    // ---- 4) MONTAGEM do record (SEM gravar, SEM validate) -----------------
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

    // ---- 5) CREATE REAL via $app.save (validação campo a campo no erro) ---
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

    // ---- 6) LIMPEZA: apaga o registro de teste (delete server-side) -------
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

    // ---- RESPOSTA FINAL (sempre 200) -------------------------------------
    logStage('fim', { ok: createOut.ok })
    try {
      return e.json(200, {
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
        schema: schemaOut,
        debug: debugOut,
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
