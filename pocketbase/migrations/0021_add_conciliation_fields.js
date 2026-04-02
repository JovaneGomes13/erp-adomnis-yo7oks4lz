migrate(
  (app) => {
    const ap = app.findCollectionByNameOrId('accounts_payable')
    if (!ap.fields.getByName('competence_date')) {
      ap.fields.add(new DateField({ name: 'competence_date' }))
    }
    if (!ap.fields.getByName('bank_account_id')) {
      ap.fields.add(
        new RelationField({
          name: 'bank_account_id',
          collectionId: app.findCollectionByNameOrId('bank_accounts').id,
          maxSelect: 1,
        }),
      )
    }
    app.save(ap)

    const ar = app.findCollectionByNameOrId('accounts_receivable')
    if (!ar.fields.getByName('competence_date')) {
      ar.fields.add(new DateField({ name: 'competence_date' }))
    }
    if (!ar.fields.getByName('bank_account_id')) {
      ar.fields.add(
        new RelationField({
          name: 'bank_account_id',
          collectionId: app.findCollectionByNameOrId('bank_accounts').id,
          maxSelect: 1,
        }),
      )
    }
    app.save(ar)

    const bt = app.findCollectionByNameOrId('bank_transactions')
    if (!bt.fields.getByName('payable_id')) {
      bt.fields.add(new RelationField({ name: 'payable_id', collectionId: ap.id, maxSelect: 1 }))
    }
    if (!bt.fields.getByName('receivable_id')) {
      bt.fields.add(new RelationField({ name: 'receivable_id', collectionId: ar.id, maxSelect: 1 }))
    }
    app.save(bt)
  },
  (app) => {
    const ap = app.findCollectionByNameOrId('accounts_payable')
    ap.fields.removeByName('competence_date')
    ap.fields.removeByName('bank_account_id')
    app.save(ap)

    const ar = app.findCollectionByNameOrId('accounts_receivable')
    ar.fields.removeByName('competence_date')
    ar.fields.removeByName('bank_account_id')
    app.save(ar)

    const bt = app.findCollectionByNameOrId('bank_transactions')
    bt.fields.removeByName('payable_id')
    bt.fields.removeByName('receivable_id')
    app.save(bt)
  },
)
