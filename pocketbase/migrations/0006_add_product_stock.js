migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('products')
    collection.fields.add(
      new NumberField({
        name: 'stock',
        required: true,
        onlyInt: true,
      }),
    )
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('products')
    collection.fields.removeByName('stock')
    app.save(collection)
  },
)
