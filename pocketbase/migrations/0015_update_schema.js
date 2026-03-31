migrate(
  (app) => {
    const sellers = new Collection({
      name: 'sellers',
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
        { name: 'name', type: 'text', required: true },
        { name: 'email', type: 'email', required: false },
        { name: 'phone', type: 'text', required: false },
        { name: 'commission_percentage', type: 'number', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(sellers)

    const sales = app.findCollectionByNameOrId('sales')
    sales.fields.add(
      new RelationField({
        name: 'seller_id',
        collectionId: sellers.id,
        required: false,
        maxSelect: 1,
      }),
    )
    app.save(sales)

    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    bankAccounts.fields.add(new TextField({ name: 'agency', required: false }))
    bankAccounts.fields.add(new TextField({ name: 'account_number', required: false }))
    app.save(bankAccounts)
  },
  (app) => {
    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    bankAccounts.fields.removeByName('agency')
    bankAccounts.fields.removeByName('account_number')
    app.save(bankAccounts)

    const sales = app.findCollectionByNameOrId('sales')
    sales.fields.removeByName('seller_id')
    app.save(sales)

    const sellers = app.findCollectionByNameOrId('sellers')
    app.delete(sellers)
  },
)
