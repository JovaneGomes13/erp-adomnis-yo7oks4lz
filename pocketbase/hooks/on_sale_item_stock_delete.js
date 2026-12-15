// VENDAS DE PRODUTOS — devolução de estoque no cancelamento da venda.
// O hook on_sale_item_stock.js DESCONTA o estoque (products.stock) quando um
// sale_item de produto é criado. Aqui devolvemos o mesmo valor quando o item
// é EXCLUÍDO (cancelamento de venda de produto ou exclusão via cascata da
// venda) — item a item, no SERVIDOR, nunca pelo frontend (mesma regra own-user
// do hook de criação: o produto tem que pertencer ao mesmo user_id do item).
//
// Padrões consolidados do projeto:
// - onRecordDeleteRequest com e.next() PRIMEIRO (padrão on_title_settlement.js):
//   a exclusão segue o fluxo normal e o efeito (estoque de volta) vem depois.
// - Itens antigos sem item_kind são tratados como produto (espelho do hook de
//   criação). 'servico' NUNCA mexe no estoque.
// - Sem declarações de top-level (convenção JSVM do projeto).
onRecordDeleteRequest((e) => {
  const item = e.record
  const productId = item.get('product_id')
  const quantity = Number(item.get('quantity') || 0)
  const itemKind = item.get('item_kind') || 'produto'
  const isService = itemKind === 'servico'

  e.next()

  if (isService || !productId || quantity <= 0) return

  try {
    const product = $app.findRecordById('products', productId)
    if (product.get('user_id') !== item.get('user_id')) return
    const currentStock = Number(product.get('stock') || 0)
    product.set('stock', currentStock + quantity)
    $app.save(product)
  } catch (err) {
    console.log('Error restoring product stock on sale item delete:', err)
  }
}, 'sale_items')
