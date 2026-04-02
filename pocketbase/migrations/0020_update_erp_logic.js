migrate(
  (app) => {
    const products = app.findCollectionByNameOrId('products')

    if (!products.fields.getByName('unit_of_measure')) {
      products.fields.add(new TextField({ name: 'unit_of_measure' }))
    }
    if (!products.fields.getByName('status')) {
      products.fields.add(new SelectField({ name: 'status', values: ['Ativo', 'Inativo'] }))
    }
    app.save(products)

    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    if (!bankAccounts.fields.getByName('opening_balance_date')) {
      bankAccounts.fields.add(new DateField({ name: 'opening_balance_date' }))
    }
    app.save(bankAccounts)
  },
  (app) => {
    const products = app.findCollectionByNameOrId('products')
    products.fields.removeByName('unit_of_measure')
    products.fields.removeByName('status')
    app.save(products)

    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    bankAccounts.fields.removeByName('opening_balance_date')
    app.save(bankAccounts)
  },
)
