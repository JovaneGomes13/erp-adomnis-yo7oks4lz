migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('products')
    if (!collection.fields.getByName('unit')) {
      collection.fields.add(new TextField({ name: 'unit' }))
    }
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('products')
    collection.fields.removeByName('unit')
    app.save(collection)
  },
)
