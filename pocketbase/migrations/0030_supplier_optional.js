// Torna o campo supplier_id (relation → suppliers) OPCIONAL em accounts_payable.
// O formulário de nova despesa trata fornecedor como opcional; com o campo required,
// qualquer despesa sem fornecedor falhava com "failed to create record".
// Nenhum vínculo existente é perdido: apenas a flag required é removida.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('accounts_payable')
    const field = col.fields.getByName('supplier_id')
    if (!field) {
      throw new Error('campo supplier_id não encontrado em accounts_payable')
    }
    field.required = false
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('accounts_payable')
    const field = col.fields.getByName('supplier_id')
    if (!field) {
      return
    }
    field.required = true
    app.save(col)
  },
)
