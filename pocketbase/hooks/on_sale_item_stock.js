onRecordValidate((e) => {
  const productId = e.record.get('product_id')
  const quantity = e.record.get('quantity') || 0

  if (e.record.isNew() && productId && quantity > 0) {
    const product = $app.findRecordById('products', productId)
    const stock = product.get('stock')
    if (stock < quantity) {
      throw new ValidationError('quantity', 'Estoque insuficiente. Estoque atual: ' + stock)
    }
  }
  e.next()
}, 'sale_items')

onRecordAfterCreateSuccess((e) => {
  const record = e.record
  const productId = record.get('product_id')
  const quantity = record.get('quantity') || 0

  if (productId && quantity > 0) {
    try {
      const product = $app.findRecordById('products', productId)
      const currentStock = product.get('stock') || 0
      product.set('stock', currentStock - quantity)
      $app.save(product)
    } catch (err) {
      console.log('Error updating product stock:', err)
    }
  }
  e.next()
}, 'sale_items')
