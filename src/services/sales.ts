import pb from '@/lib/pocketbase/client'

export const getSales = () =>
  pb.collection('sales').getFullList({ sort: '-created', expand: 'user_id' })
export const getSaleItems = () =>
  pb.collection('sale_items').getFullList({ sort: '-created', expand: 'product_id,sale_id' })

export const createSale = async (data: any, items: any[]) => {
  const sale = await pb.collection('sales').create(data)
  for (const item of items) {
    await pb.collection('sale_items').create({
      ...item,
      sale_id: sale.id,
      user_id: data.user_id,
    })
  }
  return sale
}
