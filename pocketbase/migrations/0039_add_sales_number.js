// Campo `number` (numeração sequencial por usuário) na coleção `sales` — usado
// pela nova tela "Vendas de serviços" (/servicos/vendas). Backfill: vendas
// existentes do PDV recebem número por ordem de criação (created asc), por
// usuário — mesma semântica do hook on_sale_create_number.js para vendas novas.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('sales')
    if (!col.fields.getByName('number')) {
      col.fields.add(new NumberField({ name: 'number', onlyInt: true }))
      app.save(col)
    }

    // Backfill por usuário, na ordem de criação. Idempotente: só grava quando o
    // número está vazio/zero.
    const sales = app.findRecordsByFilter('sales', '', 'created', 0, 0)
    const counters = {}
    for (const sale of sales) {
      const user = sale.get('user_id') || ''
      counters[user] = (counters[user] || 0) + 1
      if (!Number(sale.get('number') || 0)) {
        sale.set('number', counters[user])
        app.save(sale)
      }
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('sales')
    if (col.fields.getByName('number')) {
      col.fields.removeByName('number')
      app.save(col)
    }
  },
)
