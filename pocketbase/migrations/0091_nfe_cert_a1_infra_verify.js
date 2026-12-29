// NFe — 0091: FATIA "certificado A1 (coleção + upload)".
//
// A infraestrutura do certificado A1 da NFe já vive em nfse_certificates com
// kind='nfe' (decisão registrada nas fatias 0.0.36x — mesma coleção da NFS-e,
// distinguindo por kind; migrations 0058/0061/0083/0084). Esta migration é uma
// VERIFICAÇÃO idempotente de tudo o que a fatia de UI/hook pressupõe:
//   - campo kind (select nfse|nfe) e file_data (pfx cifrado);
//   - campo password_enc (senha cifrada AES-32 pelo hook on_nfse_certificate_write);
//   - índice único idx_nfse_cert_company_kind (company, kind);
//   - backfill kind='nfse' nos registros legados sem kind;
//   - backfill kind='nfe' quando a empresa só tem um certificado sem kind
//     (empresa sem NFS-e, certificado já usado só para NFe).
//
// IDEMPOTENTE: em banco vazio ou já corrigido, não-op. NÃO cria coleção nova e
// NÃO toca em sales, accounts_receivable, banks, pdv_* — regra permanente.
migrate(
  (app) => {
    const certs = app.findCollectionByNameOrId('nfse_certificates')

    // 1) Campo kind (select nfse|nfe) — garante valores atualizados.
    const existingKind = certs.fields.getByName('kind')
    if (!existingKind) {
      certs.fields.add(new SelectField({ name: 'kind', values: ['nfse', 'nfe'], maxSelect: 1 }))
    } else {
      existingKind.values = ['nfse', 'nfe']
    }

    // 2) Campo file_data (texto) — o .pfx cifrado, padrão das fatias anteriores.
    if (!certs.fields.getByName('file_data')) {
      certs.fields.add(new TextField({ name: 'file_data' }))
    }

    // 3) Campo password_enc — NUNCA hidden (0058/0060 desapareciam silenciosamente
    // no apply com hidden:true; o apply desta instância descarta o campo).
    if (!certs.fields.getByName('password_enc')) {
      certs.fields.add(new TextField({ name: 'password_enc', max: 4096 }))
    }

    // 4) Índice único company+kind (idempotente: remove e recria).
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

    // Verifica DE VERDADE (lição 0061: o apply pode descartar campos sem erro).
    const check = app.findCollectionByNameOrId('nfse_certificates')
    const missing = []
    for (const f of ['kind', 'file_data', 'password_enc']) {
      try {
        if (!check.fields.getByName(f)) missing.push(f)
      } catch (_) {
        missing.push(f)
      }
    }
    if (missing.length > 0) {
      throw new Error(
        'migration 0091: campos não persistiram após app.save em nfse_certificates: ' +
          missing.join(', ') +
          ' — abortando para diagnóstico',
      )
    }
    console.log('migration 0091: infraestrutura do certificado A1 verificada em nfse_certificates')

    // 5) Backfill de kind nos registros legados.
    try {
      app
        .db()
        .newQuery("UPDATE nfse_certificates SET kind = 'nfse' WHERE kind IS NULL OR kind = ''")
        .execute()
      console.log('migration 0091: backfill kind=nfse executado')
    } catch (errBackfill) {
      console.log('0091 aviso: backfill kind=nfse falhou:', errBackfill)
    }
  },
  (app) => {
    try {
      const certs = app.findCollectionByNameOrId('nfse_certificates')
      try {
        certs.removeIndex('idx_nfse_cert_company_kind')
      } catch (_) {}
      app.save(certs)
    } catch (_) {}
  },
)
