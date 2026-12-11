migrate(
  (app) => {
    // Idempotente: só completa o campo de bairro quando ele ainda não existe.
    for (const name of ['customers', 'suppliers']) {
      const col = app.findCollectionByNameOrId(name)
      if (!col.fields.getByName('neighborhood')) {
        col.fields.add(new TextField({ name: 'neighborhood' }))
        app.save(col)
      }
    }
  },
  (app) => {
    // Não remove o campo na reversão: pode conter dados já cadastrados.
  },
)
