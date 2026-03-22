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
  ncm?: string
  cfop?: string
  csosn?: string
  pisCofins?: string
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
    ncm: '8471.50.10',
    cfop: '5102',
    csosn: '102',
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
    ncm: '0000.00.00',
    cfop: '5102',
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
    ncm: '8517.62.39',
    cfop: '5102',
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
    ncm: '8544.42.00',
    cfop: '5102',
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

const useInventoryStore = createStore<InventoryState>(
  {
    products: MOCK_PRODUCTS,
    kardex: MOCK_KARDEX,
  },
  'erp-inventory-store',
)

export const addProduct = (product: Omit<Product, 'id'>) => {
  useInventoryStore.setState((s) => ({
    ...s,
    products: [
      { ...product, id: `prd_${Date.now()}_${Math.floor(Math.random() * 1000)}` },
      ...s.products,
    ],
  }))
}

export const updateProduct = (id: string, updatedData: Partial<Product>) => {
  useInventoryStore.setState((state) => ({
    ...state,
    products: state.products.map((p) => (p.id === id ? { ...p, ...updatedData } : p)),
  }))
}

export const deleteProduct = (id: string) => {
  const state = useInventoryStore.getState()
  const hasHistory = state.kardex.some((k) => k.productId === id)

  if (hasHistory) {
    return {
      success: false,
      message:
        'Produto possui histórico de movimentação (Kardex) e não pode ser excluído permanentemente.',
    }
  }

  useInventoryStore.setState((state) => ({
    ...state,
    products: state.products.filter((p) => p.id !== id),
  }))
  return { success: true }
}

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

    const numQty = Number(qty)
    const currentStock = Number(product.currentStock)
    const change = type === 'in' ? numQty : -numQty
    const newBalance = currentStock + change

    newProducts[prodIndex] = { ...product, currentStock: newBalance }

    const newKardexEntry: KardexEntry = {
      id: Date.now().toString() + Math.random().toString(36).substring(7),
      productId,
      date: formatDate(new Date()),
      type,
      document,
      qty: numQty,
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
