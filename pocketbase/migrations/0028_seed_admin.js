migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')

    try {
      app.findAuthRecordByEmail('users', 'jovanegomes13@hotmail.com')
      return // already seeded
    } catch (_) {}

    const record = new Record(users)
    record.setEmail('jovanegomes13@hotmail.com')
    record.setPassword('Skip@Pass')
    record.setVerified(true)
    record.set('name', 'Admin')
    app.save(record)
  },
  (app) => {
    try {
      const record = app.findAuthRecordByEmail('users', 'jovanegomes13@hotmail.com')
      app.delete(record)
    } catch (_) {}
  },
)
