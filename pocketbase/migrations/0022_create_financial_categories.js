migrate(
  (app) => {
    const collection = new Collection({
      name: 'financial_categories',
      type: 'base',
      listRule: "@request.auth.id != '' && (user_id = '' || user_id = @request.auth.id)",
      viewRule: "@request.auth.id != '' && (user_id = '' || user_id = @request.auth.id)",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && (user_id = '' || user_id = @request.auth.id)",
      deleteRule: "@request.auth.id != '' && (user_id = '' || user_id = @request.auth.id)",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: false,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        { name: 'type', type: 'select', required: true, values: ['Receita', 'Despesa'] },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(collection)

    const saved = app.findCollectionByNameOrId('financial_categories')
    saved.fields.add(new RelationField({ name: 'parent_id', collectionId: saved.id, maxSelect: 1 }))
    app.save(saved)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('financial_categories')
    app.delete(collection)
  },
)
