// NFe — 0092: CORREÇÃO do bug do kind do certificado do Emissor NFe.
//
// O usuário salvou o certificado A1 pela tela "Configurar Emissor NFe", mas o
// registro existente em nfse_certificates foi ATUALIZADO sem trocar o campo
// kind — ficou kind='nfse' e a rota v2 da NFe (que filtra kind='nfe')
// respondia "Certificado ausente". O frontend (nfe-emitter.ts) já passou a
// gravar kind='nfe' em create E update; esta migration corrige o BANCO.
//
// Regra do usuário (NÃO reenviar o .pfx): o arquivo e a senha cifrada já estão
// no registro/storage — aqui só o kind é trocado, nada mais é alterado.
//
// IMPACTO NFS-e (analisado antes de trocar o kind): nenhum código do projeto
// lê kind='nfse'. A rota NFS-e de transmissão (nfse_transmit_route.pb.js) e a
// de teste (nfse_cert_test_route.pb.js) buscam por company SEM filtro de kind
// (findFirstRecordByFilter('nfse_certificates', 'company = {:cid}')) — seguem
// funcionando com kind='nfe'. O service frontend nfse-certificate.ts também
// filtra só por user/company. A NFS-e é transmitida FORA da plataforma.
//
// IDEMPOTENTE: em banco vazio ou já corrigido, não-op. NÃO cria coleção e NÃO
// toca em sales, accounts_receivable, banks, pdv_* — regra permanente.
migrate(
  (app) => {
    // 0) nfse_certificates pode não existir em cópias novas do projeto.
    let certsCol = null
    try {
      certsCol = app.findCollectionByNameOrId('nfse_certificates')
    } catch (_) {
      console.log('migration 0092: nfse_certificates não existe — nada a corrigir')
      return
    }

    // 1) Garante o campo kind (select nfse|nfe) — padrão das fatias 0083/0084/0091.
    const existingKind = certsCol.fields.getByName('kind')
    if (!existingKind) {
      certsCol.fields.add(new SelectField({ name: 'kind', values: ['nfse', 'nfe'], maxSelect: 1 }))
    } else {
      existingKind.values = ['nfse', 'nfe']
    }

    // 2) Garante o campo password_enc (lição 0061: o apply pode descartar campos).
    if (!certsCol.fields.getByName('password_enc')) {
      certsCol.fields.add(new TextField({ name: 'password_enc', max: 4096 }))
    }

    // 3) Índice único company+kind (idempotente: remove e recria).
    try {
      certsCol.removeIndex('idx_nfse_cert_company')
    } catch (_) {}
    try {
      certsCol.removeIndex('idx_nfse_cert_company_kind')
    } catch (_) {}
    certsCol.addIndex(
      'idx_nfse_cert_company_kind',
      true,
      'company, kind',
      "coalesce(company, '') != '' AND coalesce(kind, '') != ''",
    )
    app.save(certsCol)

    // Verifica de verdade se os campos persistiram (lição 0061/0091).
    const check = app.findCollectionByNameOrId('nfse_certificates')
    const missing = []
    for (const f of ['kind', 'password_enc']) {
      try {
        if (!check.fields.getByName(f)) missing.push(f)
      } catch (_) {
        missing.push(f)
      }
    }
    if (missing.length > 0) {
      throw new Error(
        'migration 0092: campos não persistiram após app.save em nfse_certificates: ' +
          missing.join(', '),
      )
    }

    // 4) Backfill legado: registros SEM kind → 'nfse' (comportamento de 0084/0091).
    try {
      app
        .db()
        .newQuery("UPDATE nfse_certificates SET kind = 'nfse' WHERE kind IS NULL OR kind = ''")
        .execute()
    } catch (errBackfill) {
      console.log('0092 aviso: backfill kind=nfse falhou:', errBackfill)
    }

    // 5) A CORREÇÃO do bug: para cada empresa com UM ÚNICO certificado em
    //    kind='nfse', troca para kind='nfe' — a empresa usa ESTE certificado
    //    para NFe (foi salvo pela tela do Emissor NFe), e a NFS-e lê por
    //    empresa sem filtro de kind, então nada quebra. Empresa com DOIS
    //    certificados (um por kind) NÃO é tocada (o de kind='nfe' já existe).
    let trocados = 0
    try {
      const legados = app.findRecordsByFilter(
        'nfse_certificates',
        "kind = 'nfse'",
        '-updated',
        0,
        0,
      )
      const porEmpresa = {}
      for (let i = 0; i < legados.length; i++) {
        const emp = String(legados[i].get('company') || '')
        if (!emp) continue
        if (!porEmpresa[emp]) porEmpresa[emp] = []
        porEmpresa[emp].push(legados[i])
      }
      for (const emp in porEmpresa) {
        const grupo = porEmpresa[emp]
        if (grupo.length !== 1) continue // >1 registro: ambíguo, não mexe
        const rec = grupo[0]
        rec.set('kind', 'nfe')
        try {
          app.save(rec)
          trocados++
        } catch (errSave) {
          console.log('0092 aviso: falha ao trocar kind do registro ' + rec.id + ':', errSave)
        }
      }
      console.log('migration 0092: registros com kind trocado para nfe — ' + trocados)
    } catch (errTroca) {
      console.log('0092 aviso: troca de kind para nfe falhou:', errTroca)
    }
  },
  (app) => {
    // down: idempotente — apenas tenta devolver o kind='nfse' (sem efeito em
    // banco vazio). Não desfaz a troca de propósito: o bug foi corrigido.
    try {
      app
        .db()
        .newQuery("UPDATE nfse_certificates SET kind = 'nfse' WHERE kind IS NULL OR kind = ''")
        .execute()
    } catch (_) {}
  },
)
