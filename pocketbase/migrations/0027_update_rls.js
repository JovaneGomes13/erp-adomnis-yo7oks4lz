migrate(
  (app) => {
    const collections = [
      'customers',
      'products',
      'suppliers',
      'accounts_payable',
      'accounts_receivable',
      'bank_accounts',
      'bank_transactions',
      'sales',
      'sale_items',
      'sellers',
      'financial_categories',
    ]

    collections.forEach((name) => {
      try {
        const col = app.findCollectionByNameOrId(name)
        col.listRule = "@request.auth.id != '' && user_id = @request.auth.id"
        col.viewRule = "@request.auth.id != '' && user_id = @request.auth.id"
        col.createRule = "@request.auth.id != ''"
        col.updateRule = "@request.auth.id != '' && user_id = @request.auth.id"
        col.deleteRule = "@request.auth.id != '' && user_id = @request.auth.id"
        app.save(col)
      } catch (e) {
        console.log('Could not update RLS rules for', name)
      }
    })

    try {
      const usersCol = app.findCollectionByNameOrId('users')
      usersCol.listRule = 'id = @request.auth.id'
      usersCol.viewRule = 'id = @request.auth.id'
      usersCol.createRule = ''
      usersCol.updateRule = 'id = @request.auth.id'
      usersCol.deleteRule = 'id = @request.auth.id'
      app.save(usersCol)
    } catch (e) {
      console.log('Could not update RLS rules for users')
    }
  },
  (app) => {
    // Revert usually isn't strict for rules, we keep the previous state if possible but for safety leaving it as is.
  },
)
