migrate(
  (app) => {
    try {
      const user = app.findAuthRecordByEmail('_pb_users_auth_', 'jovanegomes13@hotmail.com')

      const products = app.findCollectionByNameOrId('products')

      const items = [
        {
          name: 'Notebook Pro',
          sku: 'NB-PRO-01',
          price: 4500.0,
          description: 'Notebook 16GB RAM 512GB SSD',
        },
        {
          name: 'Mouse Wireless',
          sku: 'MW-001',
          price: 150.0,
          description: 'Mouse sem fio ergonômico',
        },
        {
          name: "Monitor 24''",
          sku: 'MON-24-FHD',
          price: 800.0,
          description: 'Monitor Full HD IPS',
        },
        {
          name: 'Teclado Mecânico',
          sku: 'KB-MEC-87',
          price: 350.0,
          description: 'Teclado mecânico switch brown',
        },
      ]

      for (const item of items) {
        const record = new Record(products)
        record.set('user_id', user.id)
        record.set('name', item.name)
        record.set('sku', item.sku)
        record.set('price', item.price)
        record.set('description', item.description)
        app.save(record)
      }
    } catch (err) {
      console.error('Failed to seed products:', err)
    }
  },
  (app) => {
    try {
      const user = app.findAuthRecordByEmail('_pb_users_auth_', 'jovanegomes13@hotmail.com')
      const products = app.findRecordsByFilter('products', `user_id = '${user.id}'`, '', 100, 0)
      for (const p of products) {
        app.delete(p)
      }
    } catch (err) {}
  },
)
