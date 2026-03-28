migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    let user
    try {
      user = app.findAuthRecordByEmail('_pb_users_auth_', 'jovanegomes13@hotmail.com')
    } catch (e) {
      user = new Record(users)
      user.setEmail('jovanegomes13@hotmail.com')
      user.setPassword('securepassword123')
      user.setVerified(true)
      app.save(user)
    }

    const customers = app.findCollectionByNameOrId('customers')

    const seedData = [
      {
        user_id: user.id,
        document: '12.345.678/0001-90',
        name: 'Tech Solutions S/A',
        email: 'financeiro@techsol.com',
        phone: '(11) 98765-4321',
        zip_code: '01310-100',
        street: 'Av. Paulista',
        number: '1000',
        complement: 'Andar 5',
        city: 'São Paulo',
        state: 'SP',
        status: 'Ativo',
      },
      {
        user_id: user.id,
        document: '98.765.432/0001-10',
        name: 'Comércio Varejista Ltda',
        email: 'contato@varejista.com.br',
        phone: '(19) 97654-3210',
        zip_code: '13010-000',
        street: 'Rua Conceição',
        number: '250',
        complement: '',
        city: 'Campinas',
        state: 'SP',
        status: 'Ativo',
      },
    ]

    for (const data of seedData) {
      try {
        const record = new Record(customers)
        for (const [key, value] of Object.entries(data)) {
          record.set(key, value)
        }
        app.save(record)
      } catch (err) {
        // Ignore if exists
      }
    }
  },
  (app) => {
    const records = app.findRecordsByFilter(
      'customers',
      "document = '12.345.678/0001-90' || document = '98.765.432/0001-10'",
    )
    for (const record of records) {
      app.delete(record)
    }
  },
)
