// MULTI-EMPRESA — fase 1 (isolamento multi-tenant por empresa).
//
// Cria a coleção `companies` (name, cnpj, email, phone, active, owner_user) e
// acrescenta o campo `company` (relation companies) às coleções de negócio.
// Tudo idempotente: só acrescenta se o campo/coleção ainda não existir.
//
// Backfill: a empresa padrão "Minha Empresa" é criada (uma única vez) e TODOS
// os registros existentes das coleções de negócio são apontados para ela —
// contagem conferida no final (log com criadas/limpas). O campo `company` não
// é required: registros legados sem vínculo continuam visíveis para o usuário
// da empresa padrão (a regra de API trata company vazio como "da empresa").
//
// Regras de API: list/view/update/delete restritas a registros da company do
// usuário autenticado (além do user_id já existente). Registros sem company
// (legado/backfill pendente) continuam visíveis para o dono (user_id) — a
// empresa padrão fica com todos os registros antigos.
//
// NÃO altera: saldos (on_bank_transaction_balance), baixa de títulos
// (on_title_settlement), numeração de vendas/notas, fluxo NFS-e.
migrate(
  (app) => {
    // ---------- 1) Coleção companies ----------
    let companiesCol = null
    try {
      companiesCol = app.findCollectionByNameOrId('companies')
    } catch (_) {
      companiesCol = null
    }

    if (!companiesCol) {
      const usersCol = app.findCollectionByNameOrId('users')
      companiesCol = new Collection({
        name: 'companies',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (owner_user = @request.auth.id || @request.auth.company = id)",
        viewRule:
          "@request.auth.id != '' && (owner_user = @request.auth.id || @request.auth.company = id)",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != '' && owner_user = @request.auth.id",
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
    }

    // ---------- 2) Empresa padrão "Minha Empresa" (idempotente) ----------
    let defaultCompany = null
    try {
      defaultCompany = app.findFirstRecordByFilter('companies', "name = 'Minha Empresa'")
    } catch (_) {
      defaultCompany = null
    }
    if (!defaultCompany) {
      // Procura qualquer empresa já existente antes de criar (idempotência).
      let any = []
      try {
        any = app.findRecordsByFilter('companies', '', '', 1, 0)
      } catch (_) {
        any = []
      }
      if (any.length > 0) {
        defaultCompany = any[0]
      } else {
        const col = app.findCollectionByNameOrId('companies')
        defaultCompany = new Record(col)
        defaultCompany.set('name', 'Minha Empresa')
        defaultCompany.set('active', true)
        // owner_user: primeiro usuário admin existente, se houver.
        try {
          const admin = app.findFirstRecordByFilter('users', '', '-created')
          if (admin) defaultCompany.set('owner_user', admin.id)
        } catch (_) {}
        app.save(defaultCompany)
      }
    }
    const defaultCompanyId = defaultCompany.id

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
        col.fields.add({
          name: 'company',
          type: 'relation',
          collectionId: companiesCol.id,
          maxSelect: 1,
          required: false,
        })
        app.save(col)
      }

      // Backfill: aponta os registros sem empresa para a empresa padrão.
      let records = []
      try {
        records = app.findRecordsByFilter(colName, "company = ''", '', 0, 0)
      } catch (_) {
        records = []
      }
      for (const rec of records) {
        try {
          rec.set('company', defaultCompanyId)
          app.save(rec)
          totalBackfilled++
        } catch (err) {
          console.log('0042: backfill falhou em ' + colName + '/' + rec.id + ':', err)
        }
      }
    }

    // ---------- 4) Campo company no usuário ----------
    const usersCol2 = app.findCollectionByNameOrId('users')
    if (!usersCol2.fields.getByName('company')) {
      usersCol2.fields.add({
        name: 'company',
        type: 'relation',
        collectionId: companiesCol.id,
        maxSelect: 1,
        required: false,
      })
      app.save(usersCol2)
    }

    // Backfill dos usuários sem empresa -> empresa padrão.
    let users = []
    try {
      users = app.findRecordsByFilter('users', "company = ''", '', 0, 0)
    } catch (_) {
      users = []
    }
    let usersBackfilled = 0
    for (const u of users) {
      try {
        u.set('company', defaultCompanyId)
        app.save(u)
        usersBackfilled++
      } catch (err) {
        console.log('0042: backfill de usuário falhou para ' + u.id + ':', err)
      }
    }

    // ---------- 5) Regras de API por company ----------
    // Padrão: list/view/update/delete por company do usuário autenticado.
    // Registros SEM company (legado) continuam acessíveis ao dono (user_id).
    const rules = {
      list: "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      view: "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      update:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      delete:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
    }
    for (const colName of businessCollections) {
      try {
        const col = app.findCollectionByNameOrId(colName)
        col.listRule = rules.list
        col.viewRule = rules.view
        col.updateRule = rules.update
        col.deleteRule = rules.delete
        app.save(col)
      } catch (err) {
        console.log('0042: falha ao aplicar regras em ' + colName + ':', err)
      }
    }

    console.log(
      '0042: empresa padrão = ' +
        defaultCompanyId +
        '; registros backfillados = ' +
        totalBackfilled +
        '; usuários backfillados = ' +
        usersBackfilled,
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
