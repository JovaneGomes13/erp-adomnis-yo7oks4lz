migrate(
  (app) => {
    const cat = app.findCollectionByNameOrId('financial_categories')

    const ap = app.findCollectionByNameOrId('accounts_payable')
    if (!ap.fields.getByName('category_id')) {
      ap.fields.add(new RelationField({ name: 'category_id', collectionId: cat.id, maxSelect: 1 }))
      app.save(ap)
    }

    const ar = app.findCollectionByNameOrId('accounts_receivable')
    if (!ar.fields.getByName('category_id')) {
      ar.fields.add(new RelationField({ name: 'category_id', collectionId: cat.id, maxSelect: 1 }))
      ar.fields.add(
        new RelationField({
          name: 'sale_id',
          collectionId: app.findCollectionByNameOrId('sales').id,
          maxSelect: 1,
        }),
      )
      app.save(ar)
    }
  },
  (app) => {
    const ap = app.findCollectionByNameOrId('accounts_payable')
    if (ap.fields.getByName('category_id')) {
      ap.fields.removeByName('category_id')
      app.save(ap)
    }

    const ar = app.findCollectionByNameOrId('accounts_receivable')
    if (ar.fields.getByName('category_id')) {
      ar.fields.removeByName('category_id')
    }
    if (ar.fields.getByName('sale_id')) {
      ar.fields.removeByName('sale_id')
    }
    app.save(ar)
  },
)
