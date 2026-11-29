//
// BACKFILL idempotente: conta "Caixa Geral" (kind='caixa_geral', type
// 'caixinha') de cada empresa. A migration 0052 criou a conta para as
// empresas que não tinham; esta cobre as que JÁ tinham uma conta chamada
// "Caixa Geral" criada antes do campo kind existir (ex.: S2) — marca a kind
// para o PDV encontrá-la por regra. Cria apenas quando a empresa não tem
// NENHUMA (mesma regra da 0052).
//
migrate(
  (app) => {
    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    const companies = app.findRecordsByFilter('companies', '', '', 0, 0)
    for (const company of companies) {
      const existing = app.findRecordsByFilter(
        'bank_accounts',
        "company = '" + company.id + "' && kind = 'caixa_geral'",
        '',
        1,
        0,
      )
      if (existing.length > 0) continue

      // Já tem uma chamada "Caixa Geral" (sem kind)? Marca a primeira.
      const byName = app.findRecordsByFilter(
        'bank_accounts',
        "company = '" + company.id + "' && name = 'Caixa Geral'",
        'created',
        1,
        0,
      )
      if (byName.length > 0) {
        byName[0].set('kind', 'caixa_geral')
        app.save(byName[0])
        continue
      }

      const owner = company.get('owner_user')
      if (!owner) continue // bank_accounts.user_id é required — sem dono, pula
      const account = new Record(bankAccounts)
      account.set('name', 'Caixa Geral')
      account.set('type', 'caixinha')
      account.set('kind', 'caixa_geral')
      account.set('company', company.id)
      account.set('user_id', owner)
      account.set('current_balance', 0)
      account.set('opening_balance_date', new Date().toISOString())
      app.save(account)
    }
  },
  (app) => {
    // Down: no-op deliberado — desmarcar a kind apagaria o vínculo do PDV
    // com o caixa físico que o dono já usa. Reverter exige decisão nova.
  },
)
