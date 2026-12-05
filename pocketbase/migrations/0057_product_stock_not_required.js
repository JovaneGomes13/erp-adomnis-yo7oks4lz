// 0057: o campo `stock` de products não é mais obrigatório.
// Serviço (item_kind='servico') não movimenta estoque e o formulário de serviço
// não envia `stock`; com required=true o backend recusava todo cadastro de
// serviço com HTTP 400 "stock: Cannot be blank". Produto continua exigindo o
// preenchimento na UI; stock ausente/null é tratado como 0 nos renders.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('products')
    const field = col.fields.getByName('stock')
    if (!field) throw new Error('campo stock não encontrado em products')
    field.required = false
    app.save(col)
  },
  (app) => {
    // Reverte: preenche nulos antes de religar a exigência (required=true
    // rejeita registros com valor vazio apenas em NOVAS escritas, mas a
    // normalização mantém o estado consistente).
    app.db().newQuery('UPDATE products SET stock = 0 WHERE stock IS NULL').execute()
    const col = app.findCollectionByNameOrId('products')
    const field = col.fields.getByName('stock')
    if (!field) throw new Error('campo stock não encontrado em products')
    field.required = true
    app.save(col)
  },
)
