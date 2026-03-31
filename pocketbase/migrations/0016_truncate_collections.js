migrate(
  (app) => {
    const collections = [
      'products',
      'suppliers',
      'sales',
      'sale_items',
      'accounts_payable',
      'accounts_receivable',
      'bank_accounts',
      'bank_transactions',
    ]
    collections.forEach((name) => {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.truncateCollection(col)
      } catch (e) {
        console.log('Could not truncate ' + name, e)
      }
    })
  },
  (app) => {},
)
