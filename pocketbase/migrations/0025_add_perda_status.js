migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('accounts_receivable')
    const statusField = col.fields.getByName('status')
    if (statusField) {
      statusField.values = ['Pendente', 'Recebido', 'Cancelado', 'Perda']
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('accounts_receivable')
    const statusField = col.fields.getByName('status')
    if (statusField) {
      statusField.values = ['Pendente', 'Recebido', 'Cancelado']
      app.save(col)
    }
  },
)
