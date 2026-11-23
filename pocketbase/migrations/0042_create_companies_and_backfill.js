// MULTI-EMPRESA — fase 1 (isolamento multi-tenant por empresa).
//
// Cria a coleção `companies` (name, cnpj, email, phone, active, owner_user) e
// acrescenta o campo `company` (relation companies) às coleções de negócio.
// Tudo idempotente: só acrescenta se o campo/coleção ainda não existir.
//
// Backfill: a empresa padrão "Minha Empresa" é criada (uma única vez) e TODOS
// os registros existentes das coleções de negócio são apontados para ela.
// O backfill usa SQL BRUTO (UPDATE ... SET company) — NUNCA record.save:
// salvar registros existentes dispararia os hooks de negócio (baixa de títulos,
// saldo bancário) e duplicaria movimentações. O campo `company` não é required:
// registros criados sem vínculo continuam visíveis (a regra de API trata
// company vazio como "da empresa").
//
// Regras de API: list/view/update/delete restritas a registros da company do
// usuário autenticado (além do user_id já existente). Registros sem company
// (legado) continuam visíveis para o dono (user_id).
//
// NÃO altera: saldos (on_bank_transaction_balance), baixa de títulos
// (on_title_settlement), numeração de vendas/notas, fluxo NFS-e.
migrate(
  (app) => {
    // ---------- 1) Coleção companies ----------
    let companiesCol = null
    try {
      companiesCol = app.findCollectionByNameOrId('companies')
    } catch (err) {
      companiesCol = null
    }

    if (!companiesCol) {
      const usersCol = app.findCollectionByNameOrId('users')
      companiesCol = new Collection({
        name: 'companies',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (owner_user.id = @request.auth.id || @request.auth.company.id = id)",
        viewRule:
          "@request.auth.id != '' && (owner_user.id = @request.auth.id || @request.auth.company.id = id)",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != '' && owner_user.id = @request.auth.id",
        deleteRule: null,
        fields: [
          new TextField({ name: 'name', required: true, max: 200 }),
          new TextField({ name: 'cnpj', max: 20 }),
          new TextField({ name: 'email', max: 200 }),
          new TextField({ name: 'phone', max: 40 }),
          new BoolField({ name: 'active' }),
          {
            name: 'owner_user',
            type: 'relation',
            collectionId: usersCol.id,
            maxSelect: 1,
          },
          new AutodateField({ name: 'created', onCreate: true }),
          new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }),
        ],
      })
      app.save(companiesCol)
      console.log('0042: coleção companies criada')
    }
    const companiesColId = app.findCollectionByNameOrId('companies').id

    // ---------- 2) Campo company no usuário (ANTES das regras que usam
    // @request.auth.company) + empresa padrão ----------
    const usersCol = app.findCollectionByNameOrId('users')
    if (!usersCol.fields.getByName('company')) {
      usersCol.fields.add(
        new RelationField({ name: 'company', collectionId: companiesColId, maxSelect: 1 }),
      )
      app.save(usersCol)
    }

    // Empresa padrão "Minha Empresa" (idempotente; reaproveita qualquer empresa
    // já existente antes de criar uma nova).
    let defaultCompanyId = ''
    try {
      const existing = app.findRecordsByFilter('companies', '', '-created', 1, 0)
      if (existing.length > 0) {
        defaultCompanyId = existing[0].id
      }
    } catch (err) {
      defaultCompanyId = ''
    }
    if (!defaultCompanyId) {
      const col = app.findCollectionByNameOrId('companies')
      const defaultCompany = new Record(col)
      defaultCompany.set('name', 'Minha Empresa')
      defaultCompany.set('active', true)
      // owner_user: usuário admin existente, se houver.
      try {
        const admin = app.findRecordsByFilter('users', '', '-created', 1, 0)
        if (admin.length > 0) defaultCompany.set('owner_user', admin[0].id)
      } catch (err) {}
      app.save(defaultCompany)
      defaultCompanyId = defaultCompany.id
      console.log('0042: empresa padrão criada: ' + defaultCompanyId)
    }

    // Backfill dos usuários sem empresa -> empresa padrão (SQL bruto).
    app
      .db()
      .newQuery("UPDATE users SET company = {:cid} WHERE company IS NULL OR company = ''")
      .bind({ cid: defaultCompanyId })
      .execute()

    // ---------- 3) Campo company nas coleções de negócio + backfill ----------
    const businessCollections = [
      'sales',
      'sale_items',
      'accounts_receivable',
      'accounts_payable',
      'bank_accounts',
      'bank_transactions',
      'customers',
      'suppliers',
      'products',
      'nfse_notes',
      'nfse_emitters',
      'sellers',
      'financial_categories',
    ]

    let totalBackfilled = 0
    for (const colName of businessCollections) {
      let col = null
      try {
        col = app.findCollectionByNameOrId(colName)
      } catch (err) {
        console.log('0042: coleção não encontrada (ignorada): ' + colName)
        continue
      }

      if (!col.fields.getByName('company')) {
        col.fields.add(
          new RelationField({ name: 'company', collectionId: companiesColId, maxSelect: 1 }),
        )
        app.save(col)
      }

      // Backfill por SQL bruto: aponta os registros sem empresa para a empresa
      // padrão. Nunca via record.save (dispararia hooks de negócio).
      let count = 0
      try {
        const pending = app.findRecordsByFilter(colName, "company = ''", '', 0, 0)
        count = pending.length
      } catch (err) {
        count = 0
      }
      if (count > 0) {
        app
          .db()
          .newQuery(
            'UPDATE ' + colName + " SET company = {:cid} WHERE company IS NULL OR company = ''",
          )
          .bind({ cid: defaultCompanyId })
          .execute()
        totalBackfilled += count
      }
    }

    // ---------- 4) Regras de API por company ----------
    // Padrão: list/view/update/delete por company do usuário autenticado.
    // Registros SEM company (legado) continuam acessíveis ao dono (user_id).
    const rule =
      "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)"
    for (const colName of businessCollections) {
      try {
        const col = app.findCollectionByNameOrId(colName)
        col.listRule = rule
        col.viewRule = rule
        col.updateRule = rule
        col.deleteRule = rule
        app.save(col)
      } catch (err) {
        console.log('0042: falha ao aplicar regras em ' + colName + ':', err)
      }
    }

    console.log(
      '0042: empresa padrão = ' +
        defaultCompanyId +
        '; registros backfillados = ' +
        totalBackfilled,
    )
  },
  (app) => {
    // Down: remove o campo company das coleções de negócio e do usuário.
    // A coleção companies e a empresa padrão permanecem (histórico).
    const businessCollections = [
      'sales',
      'sale_items',
      'accounts_receivable',
      'accounts_payable',
      'bank_accounts',
      'bank_transactions',
      'customers',
      'suppliers',
      'products',
      'nfse_notes',
      'nfse_emitters',
      'sellers',
      'financial_categories',
    ]
    for (const colName of businessCollections) {
      try {
        const col = app.findCollectionByNameOrId(colName)
        if (col.fields.getByName('company')) {
          col.fields.removeByName('company')
          app.save(col)
        }
      } catch (err) {}
    }
    try {
      const usersCol = app.findCollectionByNameOrId('users')
      if (usersCol.fields.getByName('company')) {
        usersCol.fields.removeByName('company')
        app.save(usersCol)
      }
    } catch (err) {}
  },
)
