import { createStore } from './main'

export const CHART_OF_ACCOUNTS = [
  {
    group: '1. Receitas',
    accounts: [
      { id: '1.1', name: 'Vendas de Produtos', type: 'in' },
      { id: '1.2', name: 'Serviços Prestados', type: 'in' },
    ],
  },
  {
    group: '2. Despesas Operacionais',
    accounts: [
      { id: '2.1', name: 'Aluguel', type: 'out' },
      { id: '2.2', name: 'Energia Elétrica', type: 'out' },
      { id: '2.3', name: 'Salários e Encargos', type: 'out' },
      { id: '2.4', name: 'Material de Consumo', type: 'out' },
    ],
  },
  {
    group: '3. Despesas com Vendas',
    accounts: [
      { id: '3.1', name: 'Comissões', type: 'out' },
      { id: '3.2', name: 'Fretes e Logística', type: 'out' },
      { id: '3.3', name: 'Marketing e Publicidade', type: 'out' },
    ],
  },
  {
    group: '4. Impostos',
    accounts: [
      { id: '4.1', name: 'Simples Nacional', type: 'out' },
      { id: '4.2', name: 'ICMS', type: 'out' },
      { id: '4.3', name: 'ISS', type: 'out' },
    ],
  },
  {
    group: '5. Outros Movimentos',
    accounts: [
      { id: '5.1', name: 'Ajuste de Saldo', type: 'both' },
      { id: '5.2', name: 'Aporte de Sócios', type: 'in' },
      { id: '5.3', name: 'Retirada de Lucros', type: 'out' },
    ],
  },
]

export type Movement = {
  id: string | number
  date: string
  desc: string
  accountId?: string
  accountName: string
  method: string
  val: number
  type: 'in' | 'out'
  status: string
}

type FinancialState = {
  movements: Movement[]
}

const MOCK_MOVEMENTS: Movement[] = [
  {
    id: 1,
    date: '18/03/2026 08:30',
    desc: 'Abertura de Caixa (João)',
    accountId: '5.1',
    accountName: 'Ajuste de Saldo',
    method: '-',
    val: 150.0,
    type: 'in',
    status: 'Confirmado',
  },
  {
    id: 2,
    date: '18/03/2026 09:15',
    desc: 'Venda Balcão #00124',
    accountId: '1.1',
    accountName: 'Vendas de Produtos',
    method: 'Dinheiro',
    val: 45.9,
    type: 'in',
    status: 'Confirmado',
  },
  {
    id: 3,
    date: '18/03/2026 11:00',
    desc: 'Retirada pagamento água',
    accountId: '2.2',
    accountName: 'Energia Elétrica',
    method: 'Dinheiro',
    val: 50.0,
    type: 'out',
    status: 'Confirmado',
  },
  {
    id: 4,
    date: '18/03/2026 14:20',
    desc: 'Venda Balcão #00125',
    accountId: '1.1',
    accountName: 'Vendas de Produtos',
    method: 'PIX',
    val: 120.5,
    type: 'in',
    status: 'Pendente',
  },
  {
    id: 5,
    date: '18/03/2026 15:10',
    desc: 'Venda Cancelada #00126',
    accountId: '1.1',
    accountName: 'Vendas de Produtos',
    method: 'Cartão',
    val: 89.9,
    type: 'in',
    status: 'Cancelado',
  },
]

const useFinancialStore = createStore<FinancialState>({
  movements: MOCK_MOVEMENTS,
})

export const addMovement = (mov: Movement) => {
  useFinancialStore.setState((state) => ({
    movements: [mov, ...state.movements],
  }))
}

export default useFinancialStore
