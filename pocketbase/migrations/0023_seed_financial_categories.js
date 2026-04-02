migrate(
  (app) => {
    const catCol = app.findCollectionByNameOrId('financial_categories')

    const categories = [
      { name: 'Vendas de Produtos', type: 'Receita' },
      { name: 'Serviços Prestados', type: 'Receita' },
      { name: 'Rendimentos Financeiros', type: 'Receita' },
      { name: 'Despesas com Pessoal', type: 'Despesa' },
      { name: 'Impostos e Taxas', type: 'Despesa' },
      { name: 'Despesas Administrativas', type: 'Despesa' },
      { name: 'Despesas com Vendas', type: 'Despesa' },
      { name: 'Custo da Mercadoria', type: 'Despesa' },
      { name: 'Matéria Prima', type: 'Despesa' },
      { name: 'Consumo', type: 'Despesa' },
      { name: 'Outras Despesas', type: 'Despesa' },
    ]

    for (const c of categories) {
      try {
        app.findFirstRecordByData('financial_categories', 'name', c.name)
      } catch (_) {
        const record = new Record(catCol)
        record.set('name', c.name)
        record.set('type', c.type)
        app.save(record)
      }
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('financial_categories')
    app.truncateCollection(col)
  },
)
