// NFe de produto — 0084:
// A migration 0083 foi registrada como aplicada mas:
// 1) O índice único idx_nfse_cert_company_kind não foi criado (permaneceu idx_nfse_cert_company em nfse_certificates).
// 2) O campo status de nfe_notes permaneceu com os valores antigos ['autorizada', 'cancelada'] em vez de
//    ['em_digitacao', 'processando', 'autorizada', 'rejeitada', 'cancelada', 'erro'].
// 3) O backfill de kind='nfse' nos registros legados de nfse_certificates precisa ser garantido.
//
// Esta migration é 100% IDEMPOTENTE e corretiva:
// - Atualiza os valores do SelectField 'status' de nfe_notes
// - Atualiza o SelectField 'kind' de nfse_certificates
// - Substitui o índice idx_nfse_cert_company por idx_nfse_cert_company_kind
// - Executa o backfill de kind='nfse' em nfse_certificates
//
// NÃO toca em sales, accounts_receivable, banks, pdv_* — regra permanente do projeto.

migrate(
  (app) => {
    // ---------- 1) nfse_certificates ----------
    const certs = app.findCollectionByNameOrId('nfse_certificates')

    // 1.1) Campo kind
    const existingKind = certs.fields.getByName('kind')
    if (!existingKind) {
      certs.fields.add(
        new SelectField({
          name: 'kind',
          values: ['nfse', 'nfe'],
          maxSelect: 1,
        }),
      )
    } else {
      existingKind.values = ['nfse', 'nfe']
    }

    // 1.2) Campo file_data
    if (!certs.fields.getByName('file_data')) {
      certs.fields.add(new TextField({ name: 'file_data' }))
    }

    // 1.3) Substituição do índice único para company + kind
    try {
      certs.removeIndex('idx_nfse_cert_company')
    } catch (_) {}

    try {
      certs.removeIndex('idx_nfse_cert_company_kind')
    } catch (_) {}

    certs.addIndex(
      'idx_nfse_cert_company_kind',
      true,
      'company, kind',
      "coalesce(company, '') != '' AND coalesce(kind, '') != ''",
    )

    app.save(certs)

    // 1.4) Backfill de kind='nfse' nos registros legados sem kind
    try {
      app
        .db()
        .newQuery("UPDATE nfse_certificates SET kind = 'nfse' WHERE kind IS NULL OR kind = ''")
        .execute()
    } catch (errBackfill) {
      console.log('0084 aviso: backfill kind=nfse falhou:', errBackfill)
    }

    // ---------- 2) nfe_notes (ampliação do campo status) ----------
    const notes = app.findCollectionByNameOrId('nfe_notes')
    const statusField = notes.fields.getByName('status')
    if (statusField) {
      statusField.values = [
        'em_digitacao',
        'processando',
        'autorizada',
        'rejeitada',
        'cancelada',
        'erro',
      ]
    } else {
      notes.fields.add(
        new SelectField({
          name: 'status',
          values: ['em_digitacao', 'processando', 'autorizada', 'rejeitada', 'cancelada', 'erro'],
          maxSelect: 1,
        }),
      )
    }
    app.save(notes)
  },
  (app) => {
    // down: reversão idempotente
    try {
      const notes = app.findCollectionByNameOrId('nfe_notes')
      const statusField = notes.fields.getByName('status')
      if (statusField) {
        statusField.values = ['autorizada', 'cancelada']
        app.save(notes)
      }
    } catch (_) {}

    try {
      const certs = app.findCollectionByNameOrId('nfse_certificates')
      try {
        certs.removeIndex('idx_nfse_cert_company_kind')
      } catch (_) {}
      certs.addIndex('idx_nfse_cert_company', true, 'company', "coalesce(company, '') != ''")
      app.save(certs)
    } catch (_) {}
  },
)
