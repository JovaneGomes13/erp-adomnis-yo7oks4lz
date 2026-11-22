// PDV: valida e desconta o estoque (products.stock) no SERVIDOR, item a item.
// Regra own-user: o produto tem que pertencer ao mesmo user_id do item da
// venda (coleção products tem API rule user_id = @request.auth.id).
//
// Padrões consolidados do projeto:
// - onRecordCreateRequest com e.next() PRIMEIRO (padrão on_title_settlement.js):
//   a gravação segue o fluxo normal do request e o efeito (estoque) vem depois.
// - O frontend NUNCA mexe no estoque — apenas neste hook (espelho de como o
//   saldo bancário só é mexido por on_bank_transaction_balance).

onRecordCreateRequest((e) => {
  const productId = e.record.get('product_id')
  const quantity = Number(e.record.get('quantity') || 0)

  // Validação ANTES de gravar: estoque tem que dar, e o produto tem que ser
  // do próprio usuário (mesma regra own-user da coleção).
  if (e.record.isNew() && productId && quantity > 0) {
    const product = $app.findRecordById('products', productId)
    if (product.get('user_id') !== e.record.get('user_id')) {
      throw new ValidationError('product_id', 'Produto inválido para este usuário.')
    }
    const stock = Number(product.get('stock') || 0)
    if (stock < quantity) {
      throw new ValidationError('quantity', 'Estoque insuficiente. Estoque atual: ' + stock)
    }
  }

  e.next()

  // Depois de gravado o item: desconta o estoque de verdade.
  if (productId && quantity > 0) {
    try {
      const product = $app.findRecordById('products', productId)
      const currentStock = Number(product.get('stock') || 0)
      product.set('stock', currentStock - quantity)
      $app.save(product)
    } catch (err) {
      console.log('Error updating product stock:', err)
    }
  }
}, 'sale_items')
