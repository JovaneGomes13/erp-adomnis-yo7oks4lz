migrate(
  (app) => {
    let user
    try {
      user = app.findFirstRecordByData('users', 'email', 'jovanegomes13@hotmail.com')
    } catch (e) {
      return // Cannot seed securely without known user
    }

    let supplier, customer
    try {
      supplier = app.findFirstRecordByData('suppliers', 'user_id', user.id)
    } catch (e) {}
    try {
      customer = app.findFirstRecordByData('customers', 'user_id', user.id)
    } catch (e) {}

    if (!supplier || !customer) return

    const now = new Date()
    const thisMonth = now.toISOString().split('T')[0]

    const payables = app.findCollectionByNameOrId('accounts_payable')
    const receivables = app.findCollectionByNameOrId('accounts_receivable')

    if (app.countRecords('accounts_payable') < 10) {
      const p1 = new Record(payables)
      p1.set('user_id', user.id)
      p1.set('supplier_id', supplier.id)
      p1.set('description', 'Consumo - Água')
      p1.set('amount', 49.44)
      p1.set('due_date', thisMonth + ' 12:00:00.000Z')
      p1.set('status', 'Pendente')
      p1.set('category', 'Consumo')
      app.save(p1)

      const p2 = new Record(payables)
      p2.set('user_id', user.id)
      p2.set('supplier_id', supplier.id)
      p2.set('description', 'Energia Elétrica')
      p2.set('amount', 150.0)
      p2.set('due_date', thisMonth + ' 12:00:00.000Z')
      p2.set('status', 'Pago')
      p2.set('category', 'Consumo')
      app.save(p2)
    }

    if (app.countRecords('accounts_receivable') < 10) {
      const r1 = new Record(receivables)
      r1.set('user_id', user.id)
      r1.set('customer_id', customer.id)
      r1.set('description', 'Venda 1281')
      r1.set('amount', 300.0)
      r1.set('due_date', thisMonth + ' 12:00:00.000Z')
      r1.set('status', 'Pendente')
      app.save(r1)

      const r2 = new Record(receivables)
      r2.set('user_id', user.id)
      r2.set('customer_id', customer.id)
      r2.set('description', 'Venda 1269')
      r2.set('amount', 2200.0)
      r2.set('due_date', thisMonth + ' 12:00:00.000Z')
      r2.set('status', 'Recebido')
      app.save(r2)
    }
  },
  (app) => {
    // down logic is mostly optional for generic seed data
  },
)
