// ORÇAMENTOS DE PRODUTO — total do cabeçalho é recalculado no SERVIDOR a cada
// gravação de item (espelho do padrão de on_sale_item_stock.js: frontend não
// mantém derivados). `discount` do pai é um desconto adicional sobre a soma
// dos itens; `total` nunca fica negativo. SEM declarações top-level: no JSVM
// do PocketBase funções/const declarados no topo não são visíveis dentro dos
// callbacks (Hook scoping error) — toda a lógica fica INLINE no corpo.

onRecordCreateRequest((e) => {
  const quoteId = e.record.get('quote_id')
  e.next()
  if (!quoteId) return
  try {
    const quote = $app.findRecordById('quotes', quoteId)
    const items = $app.findRecordsByFilter('quote_items', 'quote_id = "' + quoteId + '"', '', 0, 0)
    let sum = 0
    for (const it of items) {
      sum += Number(it.get('total_price') || 0)
    }
    const discount = Number(quote.get('discount') || 0)
    const total = Math.max(0, Math.round((sum - discount) * 100) / 100)
    quote.set('total', total)
    $app.save(quote)
  } catch (err) {
    console.log('on_quote_item_sync_total:', err)
  }
}, 'quote_items')

onRecordUpdateRequest((e) => {
  const quoteId = e.record.get('quote_id')
  e.next()
  if (!quoteId) return
  try {
    const quote = $app.findRecordById('quotes', quoteId)
    const items = $app.findRecordsByFilter('quote_items', 'quote_id = "' + quoteId + '"', '', 0, 0)
    let sum = 0
    for (const it of items) {
      sum += Number(it.get('total_price') || 0)
    }
    const discount = Number(quote.get('discount') || 0)
    const total = Math.max(0, Math.round((sum - discount) * 100) / 100)
    quote.set('total', total)
    $app.save(quote)
  } catch (err) {
    console.log('on_quote_item_sync_total:', err)
  }
}, 'quote_items')

onRecordDeleteRequest((e) => {
  const quoteId = e.record.get('quote_id')
  e.next()
  if (!quoteId) return
  try {
    const quote = $app.findRecordById('quotes', quoteId)
    const items = $app.findRecordsByFilter('quote_items', 'quote_id = "' + quoteId + '"', '', 0, 0)
    let sum = 0
    for (const it of items) {
      sum += Number(it.get('total_price') || 0)
    }
    const discount = Number(quote.get('discount') || 0)
    const total = Math.max(0, Math.round((sum - discount) * 100) / 100)
    quote.set('total', total)
    $app.save(quote)
  } catch (err) {
    console.log('on_quote_item_sync_total:', err)
  }
}, 'quote_items')
