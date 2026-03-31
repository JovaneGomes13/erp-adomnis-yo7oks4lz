migrate(
  (app) => {
    const collections = ['customers', 'products', 'suppliers', 'accounts_payable']
    for (const name of collections) {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.truncateCollection(col)
      } catch (e) {
        console.log(`Skipping truncation for ${name}`)
      }
    }
  },
  (app) => {
    // no-op
  },
)
