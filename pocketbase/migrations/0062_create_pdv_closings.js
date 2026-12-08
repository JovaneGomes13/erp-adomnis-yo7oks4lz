// Cria a coleção pdv_closings: registro do FECHAMENTO DIÁRIO do caixa do PDV.
//
// Cada registro é um snapshot (valores por forma de pagamento) do dia, com o
// responsável. Um dia só pode ter um fechamento por empresa (índice UNIQUE).
// Fechamento é imutável: não há regra de update/delete para usuários comuns.
// Não altera vendas, títulos, bancos nem saldos — é só memória de conferência.
migrate(
  (app) => {
    const companiesId = app.findCollectionByNameOrId('companies').id
    const usersId = '_pb_users_auth_'

    const collection = new Collection({
      name: 'pdv_closings',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      viewRule:
        "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)",
      createRule: "@request.auth.id != ''",
      updateRule: null,
      deleteRule: null,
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
          name: 'closing_date',
          type: 'date',
          required: true,
        },
        {
          name: 'responsible_name',
          type: 'text',
          required: false,
          max: 200,
        },
        {
          name: 'dinheiro',
          type: 'number',
          required: false,
        },
        {
          name: 'credito',
          type: 'number',
          required: false,
        },
        {
          name: 'debito',
          type: 'number',
          required: false,
        },
        {
          name: 'pix',
          type: 'number',
          required: false,
        },
        {
          name: 'outros',
          type: 'number',
          required: false,
        },
        {
          name: 'total',
          type: 'number',
          required: false,
        },
        {
          name: 'sales_count',
          type: 'number',
          required: false,
          min: 0,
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
      indexes: [
        'CREATE UNIQUE INDEX idx_pdv_closings_company_date ON pdv_closings (company, closing_date)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pdv_closings')
    app.delete(collection)
  },
)
