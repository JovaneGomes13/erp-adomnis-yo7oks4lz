import { createStore, formatDate } from './main'

export type Product = {
  id: string
  sku: string
  ean: string
  name: string
  unit: string
  currentStock: number
  minStock: number
  costPrice: number
  sellPrice: number
}

export type KardexEntry = {
  id: string
  productId: string
  date: string
  type: 'in' | 'out'
  document: string
  qty: number
  balance: number
}

type InventoryState = {
  products: Product[]
  kardex: KardexEntry[]
}

const MOCK_PRODUCTS: Product[] = [
  {
    id: '1',
    sku: 'PRD-001',
    ean: '789100000001',
    name: 'Servidor Rack 1U',
    unit: 'UN',
    currentStock: 12,
    minStock: 5,
    costPrice: 2500,
    sellPrice: 4500,
  },
  {
    id: '2',
    sku: 'PRD-002',
    ean: '789100000002',
    name: 'Licença Software Anual',
    unit: 'UN',
    currentStock: 999,
    minStock: 10,
    costPrice: 500,
    sellPrice: 1200,
  },
  {
    id: '3',
    sku: 'PRD-003',
    ean: '789100000003',
    name: 'Switch 24 Portas PoE',
    unit: 'UN',
    currentStock: 4,
    minStock: 5,
    costPrice: 1200,
    sellPrice: 2350,
  },
  {
    id: '4',
    sku: 'AC-001',
    ean: '789100000004',
    name: 'Cabo de Rede Cat6 2m',
    unit: 'UN',
    currentStock: 2,
    minStock: 10,
    costPrice: 8,
    sellPrice: 25,
  },
]

const MOCK_KARDEX: KardexEntry[] = [
  {
    id: 'k1',
    productId: '3',
    date: '15/03/2026 10:00',
    type: 'in',
    document: 'Saldo Inicial',
    qty: 4,
    balance: 4,
  },
  {
    id: 'k2',
    productId: '4',
    date: '16/03/2026 14:20',
    type: 'in',
    document: 'Compra NF-e 450',
    qty: 20,
    balance: 20,
  },
  {
    id: 'k3',
    productId: '4',
    date: '17/03/2026 09:15',
    type: 'out',
    document: 'Venda PDV',
    qty: 18,
    balance: 2,
  },
]

const useInventoryStore = createStore<InventoryState>({
  products: MOCK_PRODUCTS,
  kardex: MOCK_KARDEX,
})

export const adjustStock = (
  productId: string,
  qty: number,
  type: 'in' | 'out',
  document: string,
) => {
  useInventoryStore.setState((state) => {
    const prodIndex = state.products.findIndex((p) => p.id === productId)
    if (prodIndex === -1) return state

    const newProducts = [...state.products]
    const product = newProducts[prodIndex]
    const change = type === 'in' ? qty : -qty
    const newBalance = product.currentStock + change

    newProducts[prodIndex] = { ...product, currentStock: newBalance }

    const newKardexEntry: KardexEntry = {
      id: Date.now().toString(),
      productId,
      date: formatDate(new Date()),
      type,
      document,
      qty,
      balance: newBalance,
    }

    return { ...state, products: newProducts, kardex: [newKardexEntry, ...state.kardex] }
  })
}

export const registerSaleInInventory = (
  items: { productId: string | null; qty: number; document: string }[],
) => {
  items.forEach((item) => {
    if (item.productId) {
      adjustStock(item.productId, item.qty, 'out', item.document)
    }
  })
}

export default useInventoryStore
