//
// PDV COMPLETO — caixa do operador sobre a conta "Caixa Geral":
//   1) bank_accounts.kind (select: bancaria | caixa_geral) — identifica a
//      conta "Caixa Geral" que o PDV usa para reforço e sangria.
//   2) Coleção nova cash_movements — entrada (reforço) e saída (sangria) de
//      caixa feitas no PDV (sintaxe de campos no padrão da migration 0047,
//      objetos {name, type}; inclui created/updated autodate obrigatórios).
//   O saldo do Caixa Geral continua sendo derivado de bank_transactions
//   (on_bank_transaction_balance) — cash_movements é o registro de auditoria
//   do operador e o espelho financeiro vira bank_transaction via hook
//   on_cash_movement. Down: remove a coleção e o campo kind.
//
migrate(
  (app) => {
    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    if (!bankAccounts.fields.getByName('kind')) {
      bankAccounts.fields.add(
        new SelectField({
          name: 'kind',
          values: ['bancaria', 'caixa_geral'],
          maxSelect: 1,
        }),
      )
      app.save(bankAccounts)
    }

    // findCollectionByNameOrId LANÇA erro quando a coleção não existe
    // ("sql: no rows in result set") — nunca retorna null. O teste de
    // existência da coleção nova precisa de try/catch, senão a migration
    // morre justamente na primeira execução.
    let cashMovements = null
    try {
      cashMovements = app.findCollectionByNameOrId('cash_movements')
    } catch (_) {
      cashMovements = null
    }

    if (!cashMovements) {
      const collection = new Collection({
        name: 'cash_movements',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
        viewRule:
          "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
        createRule: "@request.auth.id != ''",
        updateRule:
          "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
        fields: [
          {
            name: 'user_id',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
          },
          {
            name: 'company',
            type: 'relation',
            required: false,
            collectionId: app.findCollectionByNameOrId('companies').id,
            maxSelect: 1,
          },
          {
            name: 'account_id',
            type: 'relation',
            required: true,
            collectionId: bankAccounts.id,
            maxSelect: 1,
          },
          {
            name: 'kind',
            type: 'select',
            required: true,
            values: ['reforco', 'sangria'],
            maxSelect: 1,
          },
          {
            name: 'amount',
            type: 'number',
            required: false,
            min: 0,
          },
          {
            name: 'method',
            type: 'select',
            required: false,
            values: ['dinheiro', 'pix', 'cartao'],
            maxSelect: 1,
          },
          {
            name: 'description',
            type: 'text',
            required: false,
            max: 300,
          },
          {
            name: 'movement_date',
            type: 'date',
            required: true,
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: ['CREATE INDEX idx_cash_mov_account ON cash_movements (account_id)'],
      })
      app.save(collection)
    }

    // SEMENTE do Caixa Geral por empresa existente: cada company sem nenhuma
    // conta com kind='caixa_geral' ganha uma (conta de caixa físico do PDV,
    // saldo zerado — o dono ajusta pelo saldo inicial na tela de contas).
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
    try {
      app.delete(app.findCollectionByNameOrId('cash_movements'))
    } catch (_) {}
    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    if (bankAccounts.fields.getByName('kind')) {
      bankAccounts.fields.removeByName('kind')
      app.save(bankAccounts)
    }
  },
)
