// Cria a coleção conciliation_adjustments: registra os ajustes de diferença
// lançados na Conciliação Bancária quando o valor da movimentação do banco não
// casa exatamente com o título (desconto concedido, juros/tarifa recebido etc).
//
// O ajuste NÃO altera o valor do título nem o valor da bank_transaction —
// serve de memória contábil e de filtro na DRE (ver services/dre.ts).
// Convenções: base collection precisa de created/updated autodate; regras de
// API no mesmo padrão das coleções financeiras (multi-empresa via company).
migrate(
  (app) => {
    const companiesId = app.findCollectionByNameOrId('companies').id
    const usersId = '_pb_users_auth_'
    const bankTxId = app.findCollectionByNameOrId('bank_transactions').id
    const arId = app.findCollectionByNameOrId('accounts_receivable').id
    const apId = app.findCollectionByNameOrId('accounts_payable').id
    const catId = app.findCollectionByNameOrId('financial_categories').id

    const collection = new Collection({
      name: 'conciliation_adjustments',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      viewRule:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: usersId,
          maxSelect: 1,
        },
        {
          name: 'company',
          type: 'relation',
          required: false,
          collectionId: companiesId,
          maxSelect: 1,
        },
        {
          name: 'bank_transaction',
          type: 'relation',
          required: true,
          collectionId: bankTxId,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          name: 'receivable_id',
          type: 'relation',
          required: false,
          collectionId: arId,
          maxSelect: 1,
        },
        {
          name: 'payable_id',
          type: 'relation',
          required: false,
          collectionId: apId,
          maxSelect: 1,
        },
        {
          name: 'type',
          type: 'select',
          required: true,
          values: ['desconto', 'juros', 'multa', 'tarifa', 'outros'],
          maxSelect: 1,
        },
        {
          name: 'amount',
          type: 'number',
          required: false,
          min: 0,
        },
        {
          name: 'direction',
          type: 'select',
          required: true,
          values: ['favor_empresa', 'favor_cliente'],
          maxSelect: 1,
        },
        {
          name: 'category_id',
          type: 'relation',
          required: true,
          collectionId: catId,
          maxSelect: 1,
        },
        {
          name: 'date',
          type: 'date',
          required: true,
        },
        {
          name: 'notes',
          type: 'text',
          required: false,
          max: 500,
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: ['CREATE INDEX idx_conc_adj_bank_tx ON conciliation_adjustments (bank_transaction)'],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('conciliation_adjustments')
    app.delete(collection)
  },
)
