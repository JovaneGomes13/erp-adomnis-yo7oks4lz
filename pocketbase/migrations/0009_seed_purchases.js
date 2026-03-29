migrate(
  (app) => {
    let user
    try {
      user = app.findAuthRecordByEmail('_pb_users_auth_', 'jovanegomes13@hotmail.com')
    } catch (_) {
      return
    }

    const suppliersCol = app.findCollectionByNameOrId('suppliers')
    const supplier = new Record(suppliersCol)
    supplier.set('user_id', user.id)
    supplier.set('document', '12345678000199')
    supplier.set('name', 'Fornecedor Exemplo LTDA')
    supplier.set('city', 'São Paulo')
    supplier.set('state', 'SP')
    app.save(supplier)

    const apCol = app.findCollectionByNameOrId('accounts_payable')
    const ap = new Record(apCol)
    ap.set('user_id', user.id)
    ap.set('supplier_id', supplier.id)
    ap.set('description', 'Compra de Mercadorias (Seed)')
    ap.set('amount', 1500.5)
    ap.set('due_date', '2026-04-10 12:00:00.000Z')
    ap.set('status', 'Pendente')
    ap.set('category', 'Mercadorias para Revenda')
    ap.set('xml_reference', '35180512345678000199550010000000011000000001')
    app.save(ap)
  },
  (app) => {
    try {
      const ap = app.findFirstRecordByData(
        'accounts_payable',
        'xml_reference',
        '35180512345678000199550010000000011000000001',
      )
      app.delete(ap)
    } catch (_) {}

    try {
      const sup = app.findFirstRecordByData('suppliers', 'document', '12345678000199')
      app.delete(sup)
    } catch (_) {}
  },
)
