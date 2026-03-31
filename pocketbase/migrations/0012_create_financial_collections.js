migrate(
  (app) => {
    const rules = {
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
    }

    const ar = new Collection({
      name: 'accounts_receivable',
      type: 'base',
      ...rules,
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        {
          name: 'customer_id',
          type: 'relation',
          required: false,
          collectionId: app.findCollectionByNameOrId('customers').id,
          maxSelect: 1,
        },
        { name: 'description', type: 'text', required: true },
        { name: 'amount', type: 'number', required: true },
        { name: 'due_date', type: 'date', required: true },
        {
          name: 'status',
          type: 'select',
          required: false,
          values: ['Pendente', 'Recebido', 'Cancelado'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(ar)

    const ba = new Collection({
      name: 'bank_accounts',
      type: 'base',
      ...rules,
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        { name: 'bank_name', type: 'text', required: false },
        { name: 'current_balance', type: 'number', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(ba)

    const bt = new Collection({
      name: 'bank_transactions',
      type: 'base',
      ...rules,
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        {
          name: 'bank_account_id',
          type: 'relation',
          required: true,
          collectionId: ba.id,
          maxSelect: 1,
        },
        { name: 'description', type: 'text', required: true },
        { name: 'amount', type: 'number', required: true },
        { name: 'date', type: 'date', required: true },
        {
          name: 'type',
          type: 'select',
          required: false,
          values: ['Entrada', 'Saída'],
          maxSelect: 1,
        },
        { name: 'ofx_id', type: 'text', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE UNIQUE INDEX idx_bt_ofx_id ON bank_transactions (ofx_id) WHERE ofx_id != '' AND ofx_id IS NOT NULL",
      ],
    })
    app.save(bt)
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('bank_transactions'))
    app.delete(app.findCollectionByNameOrId('bank_accounts'))
    app.delete(app.findCollectionByNameOrId('accounts_receivable'))
  },
)
