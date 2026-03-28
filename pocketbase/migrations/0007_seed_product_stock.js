migrate(
  (app) => {
    const records = app.findRecordsByFilter('products', '1=1', '-created', 1000, 0)
    for (const record of records) {
      record.set('stock', 50)
      app.save(record)
    }
  },
  (app) => {
    const records = app.findRecordsByFilter('products', '1=1', '-created', 1000, 0)
    for (const record of records) {
      record.set('stock', 0)
      app.save(record)
    }
  },
)
