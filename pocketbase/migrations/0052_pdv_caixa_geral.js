//
// PDV COMPLETO — caixa do operador sobre a conta "Caixa Geral":
//   1) bank_accounts.kind (select: bancaria | caixa_geral) — identifica a
//      conta "Caixa Geral" que o PDV usa para reforço e sangria.
//   2) Coleção nova cash_movements — entrada (reforço) e saída (sangria) de
//      caixa feitas no PDV, sempre sobre o Caixa Geral da empresa:
//        user_id (dono), company, kind (reforco|sangria), amount > 0,
//        description, method (dinheiro|pix|cartao), movement_date, account_id.
//   O saldo do Caixa Geral continua sendo derivado de bank_transactions
//   (on_bank_transaction_balance) — cash_movements é o registro de auditoria
//   do operador; a baixa financeira vira bank_transaction.
//   Down: remove a coleção e o campo kind.
//
migrate(
  (app) => {
    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    if (!bankAccounts.fields.getByName('kind')) {
      bankAccounts.fields.add(
        new SelectField({
          name: 'kind',
          values: ['bancaria', 'caixa_geral'],
          maxSelect: 1,
        }),
      )
      app.save(bankAccounts)
    }

    if (app.findCollectionByNameOrId('cash_movements') === null) {
      const col = new Collection({
        type: 'base',
        name: 'cash_movements',
        fields: [
          new TextField({ name: 'user_id', required: true, max: 100 }),
          new TextField({ name: 'company', required: false, max: 100 }),
          new SelectField({
            name: 'kind',
            values: ['reforco', 'sangria'],
            maxSelect: 1,
            required: true,
          }),
          new NumberField({ name: 'amount', required: false, onlyInt: false, min: 0 }),
          new TextField({ name: 'description', required: true, max: 300 }),
          new SelectField({
            name: 'method',
            values: ['dinheiro', 'pix', 'cartao'],
            maxSelect: 1,
          }),
          new DateField({ name: 'movement_date' }),
          new RelationField({
            name: 'account_id',
            collectionId: bankAccounts.id,
            maxSelect: 1,
            cascadeDelete: false,
          }),
        ],
        listRule: 'user_id = @request.auth.id',
        viewRule: 'user_id = @request.auth.id',
        createRule: 'user_id = @request.auth.id',
        updateRule: null,
        deleteRule: null,
      })
      app.save(col)
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('cash_movements'))
    } catch (_) {}
    const bankAccounts = app.findCollectionByNameOrId('bank_accounts')
    if (bankAccounts.fields.getByName('kind')) {
      bankAccounts.fields.removeByName('kind')
      app.save(bankAccounts)
    }
  },
)
