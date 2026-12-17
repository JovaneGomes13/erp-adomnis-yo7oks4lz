onRecordValidate(
  (e) => {
    const record = e.record
    const document = record.get('document')
    const userId = record.get('user_id')
    const id = record.get('id')

    if (document && userId) {
      // Duplicidade detectada por FLAG (não por rethrow dentro do try): no JSVM
      // o "sql: no rows" do findFirstRecordByFilter chega como Error genérico e
      // o padrão antigo (throw dentro do try + rethrow por err.name) podia
      // vazar um erro SEM dados de campo para o request — o cliente via só o
      // 400 "Failed to create record." genérico, mesmo sem duplicidade real.
      const safeDoc = String(document).replace(/'/g, '')
      const filter =
        "document = '" +
        safeDoc +
        "' && user_id = '" +
        userId +
        "'" +
        (id ? " && id != '" + id + "'" : '')
      let found = false
      try {
        const dup = $app.findFirstRecordByFilter(record.collection().name, filter)
        // Encontrou de fato um registro de OUTRO id = duplicidade real.
        if (dup && dup.id && String(dup.id) !== String(id)) found = true
      } catch (err) {
        // "sql: no rows in result set" -> sem duplicidade, segue normalmente.
        found = false
      }
      if (found) {
        throw new ValidationError('document', 'Documento já cadastrado para este usuário.')
      }
    }
    e.next()
  },
  'customers',
  'suppliers',
)
