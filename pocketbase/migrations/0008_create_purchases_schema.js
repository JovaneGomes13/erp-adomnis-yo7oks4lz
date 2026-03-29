migrate(
  (app) => {
    const suppliers = new Collection({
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
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        { name: 'document', type: 'text', required: true },
        { name: 'name', type: 'text', required: true },
        { name: 'email', type: 'text' },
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
      indexes: ['CREATE UNIQUE INDEX idx_suppliers_document_user ON suppliers (document, user_id)'],
    })
    app.save(suppliers)

    const accountsPayable = new Collection({
      name: 'accounts_payable',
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
          maxSelect: 1,
        },
        {
          name: 'supplier_id',
          type: 'relation',
          required: true,
          collectionId: suppliers.id,
          maxSelect: 1,
        },
        { name: 'description', type: 'text', required: true },
        { name: 'amount', type: 'number', required: true },
        { name: 'due_date', type: 'date', required: true },
        { name: 'status', type: 'select', values: ['Pendente', 'Pago', 'Cancelado'] },
        {
          name: 'category',
          type: 'select',
          values: ['Mercadorias para Revenda', 'Matéria Prima', 'Consumo'],
        },
        { name: 'xml_reference', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(accountsPayable)

    const products = app.findCollectionByNameOrId('products')
    if (!products.fields.getByName('ncm')) {
      products.fields.add(new TextField({ name: 'ncm' }))
    }
    if (!products.fields.getByName('cost_price')) {
      products.fields.add(new NumberField({ name: 'cost_price' }))
    }
    app.save(products)
  },
  (app) => {
    try {
      const ap = app.findCollectionByNameOrId('accounts_payable')
      app.delete(ap)
    } catch (_) {}
    try {
      const suppliers = app.findCollectionByNameOrId('suppliers')
      app.delete(suppliers)
    } catch (_) {}
    try {
      const products = app.findCollectionByNameOrId('products')
      products.fields.removeByName('ncm')
      products.fields.removeByName('cost_price')
      app.save(products)
    } catch (_) {}
  },
)
