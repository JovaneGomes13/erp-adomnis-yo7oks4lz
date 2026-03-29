migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('products')
    const stockField = collection.fields.getByName('stock')

    if (stockField) {
      stockField.onlyInt = false
      app.save(collection)
    }
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('products')
    const stockField = collection.fields.getByName('stock')

    if (stockField) {
      stockField.onlyInt = true
      app.save(collection)
    }
  },
)
