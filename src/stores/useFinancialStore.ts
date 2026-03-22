import { createStore } from './main'

export const CHART_OF_ACCOUNTS = [
  {
    group: '1. Receitas',
    accounts: [
      { id: '1.1', name: 'Vendas de Produtos', type: 'in' },
      { id: '1.2', name: 'Serviços Prestados', type: 'in' },
      { id: '1.3', name: 'Rendimentos Financeiros', type: 'in' },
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

export const FORMAS_PAGAMENTO = ['PIX', 'Boleto', 'Dinheiro', 'Cartão de Crédito', 'Transferência']
export const CLIENTES_MOCK_OPTIONS = [
  { value: 'c1', label: 'Tech Solutions S/A' },
  { value: 'c2', label: 'Comércio Varejista Ltda' },
  { value: 'c3', label: 'Consultoria Alpha' },
]
export const FORNECEDORES_MOCK_OPTIONS = [
  { value: 'f1', label: 'Distribuidora Alpha' },
  { value: 'f2', label: 'AWS Cloud Services' },
  { value: 'f3', label: 'Imobiliária Centro' },
]
export const PRODUTOS_MOCK_OPTIONS = [
  { value: 'p1', label: 'Servidor Rack 1U' },
  { value: 'p2', label: 'Licença Software Anual' },
  { value: 'p3', label: 'Consultoria Técnica (Horas)' },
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

export type Payable = {
  id: string | number
  description: string
  value: number
  dueDate: string
  paymentDate?: string
  accountId: string
  accountName: string
  status: string
  fornecedorName?: string
}

export type Receivable = {
  id: string | number
  description: string
  value: number
  dueDate: string
  receiptDate?: string
  accountId: string
  accountName: string
  status: string
  clienteName?: string
  vendedor?: string
}

export type FinancialAccountType = 'Caixinha' | 'Bancos' | 'Aplicação'

export type FinancialAccount = {
  id: string
  name: string
  type: FinancialAccountType
  balance: number
}

type FinancialState = {
  movements: Movement[]
  payables: Payable[]
  receivables: Receivable[]
  financialAccounts: FinancialAccount[]
}

const MOCK_FINANCIAL_ACCOUNTS: FinancialAccount[] = [
  { id: 'acc1', name: 'Caixa Físico', type: 'Caixinha', balance: 1500.0 },
  { id: 'acc2', name: 'Banco Itaú (C/C)', type: 'Bancos', balance: 45200.0 },
  { id: 'acc3', name: 'Nubank PJ', type: 'Bancos', balance: 17150.0 },
  { id: 'acc4', name: 'CDB Liquidez Diária', type: 'Aplicação', balance: 100000.0 },
]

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
    desc: 'Sangria para pagamento água',
    accountId: '2.2',
    accountName: 'Energia Elétrica',
    method: 'Dinheiro',
    val: 50.0,
    type: 'out',
    status: 'Confirmado',
  },
]

const MOCK_PAYABLES: Payable[] = [
  {
    id: 'p1',
    description: 'Aluguel Escritório',
    fornecedorName: 'Imobiliária Centro',
    value: 3500.0,
    dueDate: '2026-03-15',
    accountId: '2.1',
    accountName: 'Aluguel',
    status: 'Atrasado',
  },
  {
    id: 'p2',
    description: 'AWS Cloud',
    fornecedorName: 'AWS Cloud Services',
    value: 1250.4,
    dueDate: '2026-03-18',
    accountId: '2.4',
    accountName: 'Material de Consumo',
    status: 'Pendente',
  },
  {
    id: 'p3',
    description: 'Comissões de Venda - Fev',
    fornecedorName: 'Equipe de Vendas',
    value: 1500.0,
    dueDate: '2026-03-10',
    accountId: '3.1',
    accountName: 'Comissões',
    status: 'Pago',
  },
  {
    id: 'p4',
    description: 'Guia DAS (Simples Nacional)',
    fornecedorName: 'Receita Federal',
    value: 1200.0,
    dueDate: '2026-03-20',
    accountId: '4.1',
    accountName: 'Simples Nacional',
    status: 'Pendente',
  },
]

const MOCK_RECEIVABLES: Receivable[] = [
  {
    id: 'r1',
    description: 'Projeto ERP',
    clienteName: 'Tech Solutions S/A',
    vendedor: 'Maria Santos',
    value: 15500.0,
    dueDate: '2026-03-20',
    accountId: '1.2',
    accountName: 'Serviços Prestados',
    status: 'Pendente',
  },
  {
    id: 'r2',
    description: 'Consultoria Mensal',
    clienteName: 'Consultoria Alpha',
    vendedor: 'João Silva',
    value: 4200.0,
    dueDate: '2026-03-12',
    receiptDate: '2026-03-12',
    accountId: '1.2',
    accountName: 'Serviços Prestados',
    status: 'Recebido',
  },
  {
    id: 'r3',
    description: 'Venda Balcão #00124',
    clienteName: 'Consumidor Final',
    vendedor: 'Pedro Costa',
    value: 5300.0,
    dueDate: '2026-03-05',
    receiptDate: '2026-03-05',
    accountId: '1.1',
    accountName: 'Vendas de Produtos',
    status: 'Recebido',
  },
  {
    id: 'r4',
    description: 'Venda #10025 - Licenças',
    clienteName: 'Comércio Varejista Ltda',
    vendedor: 'Maria Santos',
    value: 2400.0,
    dueDate: '2026-03-10',
    receiptDate: '2026-03-10',
    accountId: '1.1',
    accountName: 'Vendas de Produtos',
    status: 'Recebido',
  },
]

const useFinancialStore = createStore<FinancialState>(
  {
    movements: MOCK_MOVEMENTS,
    payables: MOCK_PAYABLES,
    receivables: MOCK_RECEIVABLES,
    financialAccounts: MOCK_FINANCIAL_ACCOUNTS,
  },
  'erp-financial-store',
)

// Data Integrity Cleanup: Automatically identify and remove existing inconsistent or 'zero-value' records
useFinancialStore.setState((state) => ({
  ...state,
  movements: state.movements.filter((m) => m.val > 0),
  payables: state.payables.filter((p) => p.value > 0),
  receivables: state.receivables.filter((r) => r.value > 0),
}))

export const addMovement = (mov: Movement) => {
  if (mov.val <= 0) return // Prevent zero-value integration
  useFinancialStore.setState((state) => ({
    ...state,
    movements: [mov, ...state.movements],
  }))
}

export const addPayable = (payable: Payable) => {
  if (payable.value <= 0) return // Prevent zero-value integration
  useFinancialStore.setState((state) => ({
    ...state,
    payables: [payable, ...state.payables],
  }))
}

export const addReceivable = (receivable: Receivable) => {
  if (receivable.value <= 0) return // Prevent zero-value integration
  useFinancialStore.setState((state) => ({
    ...state,
    receivables: [receivable, ...state.receivables],
  }))
}

export const updatePayableStatus = (id: string | number, status: string) => {
  useFinancialStore.setState((state) => ({
    ...state,
    payables: state.payables.map((p) => (p.id === id ? { ...p, status } : p)),
  }))
}

export const updateReceivableStatus = (id: string | number, status: string) => {
  useFinancialStore.setState((state) => ({
    ...state,
    receivables: state.receivables.map((r) => (r.id === id ? { ...r, status } : r)),
  }))
}

export const addFinancialAccount = (account: FinancialAccount) => {
  useFinancialStore.setState((state) => ({
    ...state,
    financialAccounts: [...state.financialAccounts, account],
  }))
}

export default useFinancialStore
