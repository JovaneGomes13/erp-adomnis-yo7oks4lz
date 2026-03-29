migrate(
  (app) => {
    const suppliersCollection = app.findCollectionByNameOrId('suppliers')

    const collection = new Collection({
      name: 'purchase_imports',
      type: 'base',
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'nfe_key', type: 'text', required: true },
        { name: 'invoice_number', type: 'text' },
        {
          name: 'supplier_id',
          type: 'relation',
          required: true,
          collectionId: suppliersCollection.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'total_amount', type: 'number' },
        { name: 'issue_date', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_purchase_imports_nfe_key_user ON purchase_imports (nfe_key, user_id)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('purchase_imports')
    app.delete(collection)
  },
)
