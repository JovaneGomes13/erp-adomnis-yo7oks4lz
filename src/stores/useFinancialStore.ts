import { createStore } from './main'

export const CHART_OF_ACCOUNTS = [
  {
    group: '1. Receitas',
    accounts: [
      { id: '1.1', name: 'Vendas de Produtos' },
      { id: '1.2', name: 'Serviços Prestados' },
    ],
  },
  {
    group: '2. Despesas Operacionais',
    accounts: [
      { id: '2.1', name: 'Aluguel' },
      { id: '2.2', name: 'Energia Elétrica' },
      { id: '2.3', name: 'Salários e Encargos' },
      { id: '2.4', name: 'Material de Consumo' },
    ],
  },
  {
    group: '3. Despesas com Vendas',
    accounts: [
      { id: '3.1', name: 'Comissões' },
      { id: '3.2', name: 'Fretes e Logística' },
      { id: '3.3', name: 'Marketing e Publicidade' },
    ],
  },
  {
    group: '4. Impostos',
    accounts: [
      { id: '4.1', name: 'Simples Nacional' },
      { id: '4.2', name: 'ICMS' },
      { id: '4.3', name: 'ISS' },
    ],
  },
  {
    group: '5. Outros Movimentos',
    accounts: [
      { id: '5.1', name: 'Ajuste de Saldo' },
      { id: '5.2', name: 'Aporte de Sócios' },
      { id: '5.3', name: 'Retirada de Lucros' },
    ],
  },
]

export type Movement = {
  id: string | number
  date: string
  desc: string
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
