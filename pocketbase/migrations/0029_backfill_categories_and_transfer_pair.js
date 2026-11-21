migrate(
  (app) => {
    // 1. Backfill: categorias semeadas (0023/0026) ficaram com user_id vazio e
    //    invisíveis pelas regras de API (user_id = @request.auth.id).
    //    Atribui todas as categorias órfãs ao primeiro usuário existente (admin, 0028).
    let adminId = ''
    const users = app.findRecordsByFilter('users', 'id != ""', '-created', 1, 0)
    if (users.length > 0) {
      adminId = users[0].id
    }

    if (adminId) {
      const orphanCats = app.findRecordsByFilter('financial_categories', "user_id = ''", '', 0, 0)
      for (const cat of orphanCats) {
        cat.set('user_id', adminId)
        app.save(cat)
      }
      console.log('[0029] Categorias órfãs atribuídas ao usuário:', adminId)
    }

    // 2. Novo campo transfer_pair_id em bank_transactions (relation opcional,
    //    aponta para a transação espelho de uma transferência entre contas).
    const btCol = app.findCollectionByNameOrId('bank_transactions')
    if (!btCol.fields.getByName('transfer_pair_id')) {
      btCol.fields.add(
        new RelationField({
          name: 'transfer_pair_id',
          collectionId: btCol.id,
          maxSelect: 1,
          required: false,
        }),
      )
      app.save(btCol)
    }
  },
  (app) => {
    const btCol = app.findCollectionByNameOrId('bank_transactions')
    if (btCol.fields.getByName('transfer_pair_id')) {
      btCol.fields.removeByName('transfer_pair_id')
      app.save(btCol)
    }
    // Não reverte o backfill de user_id: manter o plano de contas visível é o objetivo.
  },
)
