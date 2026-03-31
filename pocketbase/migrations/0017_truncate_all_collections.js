migrate(
  (app) => {
    const collections = [
      'products',
      'suppliers',
      'sales',
      'sale_items',
      'accounts_payable',
      'accounts_receivable',
      'bank_transactions',
      'bank_accounts',
      'sellers',
    ]

    for (const name of collections) {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.truncateCollection(col)
      } catch (e) {
        console.log(`Could not truncate collection ${name}:`, e)
      }
    }
  },
  (app) => {
    // Reverting truncation is not possible
  },
)
