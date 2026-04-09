onRecordValidate(
  (e) => {
    const record = e.record
    const document = record.get('document')
    const userId = record.get('user_id')
    const id = record.get('id')

    if (document && userId) {
      try {
        const safeDoc = document.replace(/'/g, '')
        const filter =
          "document = '" +
          safeDoc +
          "' && user_id = '" +
          userId +
          "'" +
          (id ? " && id != '" + id + "'" : '')
        $app.findFirstRecordByFilter(record.collection().name, filter)

        throw new ValidationError('document', 'Documento já cadastrado para este usuário.')
      } catch (err) {
        if (err.name === 'ValidationError') throw err
        // "sql: no rows in result set" -> Means no duplicate found, proceed normally
      }
    }
    e.next()
  },
  'customers',
  'suppliers',
)
