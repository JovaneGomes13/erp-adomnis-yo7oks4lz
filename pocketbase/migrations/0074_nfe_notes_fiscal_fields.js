// NFe de produto — campos fiscais que 0072 não criou. IDEMPOTENTE (mesmo
// padrão 0072): só adiciona o que falta em `nfe_notes`. Não toca em sales,
// accounts_receivable, banks — regra permanente do usuário.
migrate(
  (app) => {
    const notes = app.findCollectionByNameOrId('nfe_notes')

    if (!notes.fields.getByName('natureza_operacao')) {
      notes.fields.add(new TextField({ name: 'natureza_operacao' }))
    }
    if (!notes.fields.getByName('cfop')) {
      notes.fields.add(new TextField({ name: 'cfop' }))
    }
    if (!notes.fields.getByName('emit_data')) {
      notes.fields.add(new JSONField({ name: 'emit_data' }))
    }
    if (!notes.fields.getByName('total_icms')) {
      notes.fields.add(new NumberField({ name: 'total_icms' }))
    }
    app.save(notes)
  },
  (app) => {
    try {
      const notes = app.findCollectionByNameOrId('nfe_notes')
      notes.fields.removeByName('total_icms')
      notes.fields.removeByName('emit_data')
      notes.fields.removeByName('cfop')
      notes.fields.removeByName('natureza_operacao')
      app.save(notes)
    } catch {}
  },
)
