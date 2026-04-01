migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('bank_accounts')
    if (!col.fields.getByName('type')) {
      col.fields.add(
        new SelectField({
          name: 'type',
          values: [
            'conta_corrente',
            'caixinha',
            'cartao_credito',
            'investimento',
            'poupanca',
            'recebimento',
            'aplicacao',
            'outros',
          ],
        }),
      )
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('bank_accounts')
    col.fields.removeByName('type')
    app.save(col)
  },
)
