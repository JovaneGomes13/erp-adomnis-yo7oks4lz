migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('bank_accounts')
    if (!col.fields.getByName('bank_statement_final_balance')) {
      col.fields.add(new NumberField({ name: 'bank_statement_final_balance' }))
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('bank_accounts')
    if (col.fields.getByName('bank_statement_final_balance')) {
      col.fields.removeByName('bank_statement_final_balance')
    }
    app.save(col)
  },
)
