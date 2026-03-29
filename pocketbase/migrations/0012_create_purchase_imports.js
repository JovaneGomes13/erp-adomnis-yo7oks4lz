migrate(
  (app) => {
    const usersCollection = app.findCollectionByNameOrId('users')
    const usersId = usersCollection.id || usersCollection.Id

    let suppliersCollection
    try {
      suppliersCollection = app.findCollectionByNameOrId('suppliers')
    } catch (err) {
      // Se a coleção de fornecedores não existir, cria-a dinamicamente para garantir que a relação funcione
      suppliersCollection = new Collection({
        name: 'suppliers',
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
            collectionId: usersId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'document', type: 'text', required: true },
          { name: 'name', type: 'text', required: true },
          { name: 'phone', type: 'text' },
          { name: 'zip_code', type: 'text' },
          { name: 'street', type: 'text' },
          { name: 'number', type: 'text' },
          { name: 'complement', type: 'text' },
          { name: 'city', type: 'text' },
          { name: 'state', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(suppliersCollection)
    }

    const suppliersId = suppliersCollection.id || suppliersCollection.Id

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
          collectionId: usersId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'nfe_key', type: 'text', required: true },
        { name: 'invoice_number', type: 'text' },
        {
          name: 'supplier_id',
          type: 'relation',
          required: true,
          collectionId: suppliersId,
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
    try {
      const collection = app.findCollectionByNameOrId('purchase_imports')
      app.delete(collection)
    } catch (err) {
      // Ignorar erro se não existir durante o revert
    }
  },
)
