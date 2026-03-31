migrate(
  (app) => {
    const rules = {
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
    }

    const sales = new Collection({
      name: 'sales',
      type: 'base',
      ...rules,
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        { name: 'total', type: 'number', required: true },
        { name: 'payment_method', type: 'text', required: true },
        { name: 'status', type: 'text', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(sales)

    const items = new Collection({
      name: 'sale_items',
      type: 'base',
      ...rules,
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        {
          name: 'sale_id',
          type: 'relation',
          required: true,
          collectionId: sales.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'product_id',
          type: 'relation',
          required: false,
          collectionId: app.findCollectionByNameOrId('products').id,
          maxSelect: 1,
        },
        { name: 'quantity', type: 'number', required: true },
        { name: 'unit_price', type: 'number', required: true },
        { name: 'total_price', type: 'number', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(items)
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('sale_items'))
    app.delete(app.findCollectionByNameOrId('sales'))
  },
)
