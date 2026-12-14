// Campo `number` (numeração sequencial por usuário) na coleção `quotes` — já
// existe desde a 0072, mas todos os orçamentos criados antes do hook
// on_quote_create_number.js nasceram com number=0 ("Converter orçamento nº 0
// em venda?"). Backfill por usuário, na ordem de criação (created asc) — mesma
// semântica da migration 0039_add_sales_number.js para vendas. Idempotente:
// só grava quando o número está vazio/zero.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('quotes')
    if (!col.fields.getByName('number')) {
      col.fields.add(new NumberField({ name: 'number', onlyInt: true }))
      app.save(col)
    }

    const quotes = app.findRecordsByFilter('quotes', '', 'created', 0, 0)
    // 1º passo: maior número JÁ usado por usuário — orçamentos numerados
    // manualmente nunca podem receber número duplicado no backfill.
    const counters = {}
    for (const quote of quotes) {
      const user = quote.get('user_id') || ''
      counters[user] = Math.max(counters[user] || 0, Number(quote.get('number') || 0))
    }
    // 2º passo: atribui max+1 em ordem de criação, só onde está vazio/zero.
    for (const quote of quotes) {
      if (!Number(quote.get('number') || 0)) {
        const user = quote.get('user_id') || ''
        counters[user] = (counters[user] || 0) + 1
        quote.set('number', counters[user])
        app.save(quote)
      }
    }
  },
  (app) => {
    // Nada na reversão: o campo nasceu na 0072 e os números gravados podem ser
    // referenciados por conversões já feitas.
  },
)
