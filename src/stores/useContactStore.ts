import { createStore } from './main'

export type Customer = {
  id: string
  nome: string
  documento: string
  email: string
  telefone: string
  cidade: string
  endereco: string
  status: 'Ativo' | 'Inativo'
}

export type Supplier = {
  id: string
  razaoSocial: string
  nomeFantasia: string
  cnpj: string
  contato: string
  email: string
  telefone: string
  categoria: string
  status: 'Ativo' | 'Inativo'
}

type ContactState = {
  customers: Customer[]
  suppliers: Supplier[]
}

const initialState: ContactState = {
  customers: [
    {
      id: 'c1',
      nome: 'Tech Solutions S/A',
      documento: '12.345.678/0001-90',
      email: 'financeiro@techsol.com',
      telefone: '(11) 98765-4321',
      cidade: 'São Paulo - SP',
      endereco: 'Av. Paulista, 1000 - Bela Vista',
      status: 'Ativo',
    },
    {
      id: 'c2',
      nome: 'Comércio Varejista Ltda',
      documento: '98.765.432/0001-10',
      email: 'contato@varejista.com.br',
      telefone: '(19) 97654-3210',
      cidade: 'Campinas - SP',
      endereco: 'Rua Conceição, 250 - Centro',
      status: 'Ativo',
    },
    {
      id: 'c3',
      nome: 'Consultoria Alpha',
      documento: '45.123.890/0001-55',
      email: 'admin@alpha.com',
      telefone: '(21) 99999-8888',
      cidade: 'Rio de Janeiro - RJ',
      endereco: 'Av. Rio Branco, 156 - Centro',
      status: 'Inativo',
    },
  ],
  suppliers: [
    {
      id: 's1',
      razaoSocial: 'Distribuidora de Componentes SA',
      nomeFantasia: 'DistriComp',
      cnpj: '11.222.333/0001-44',
      contato: 'Carlos Roberto',
      email: 'vendas@districomp.com.br',
      telefone: '(11) 3333-4444',
      categoria: 'Equipamentos',
      status: 'Ativo',
    },
    {
      id: 's2',
      razaoSocial: 'Serviços de Limpeza Terceirizada',
      nomeFantasia: 'LimpBem',
      cnpj: '55.666.777/0001-88',
      contato: 'Ana Souza',
      email: 'comercial@limpbem.com',
      telefone: '(11) 5555-6666',
      categoria: 'Serviços',
      status: 'Ativo',
    },
  ],
}

const useContactStore = createStore<ContactState>(initialState)

export const addCustomer = (customer: Omit<Customer, 'id'>) => {
  useContactStore.setState((s) => ({
    ...s,
    customers: [{ ...customer, id: `c_${Date.now()}` }, ...s.customers],
  }))
}

export const updateCustomer = (id: string, customer: Partial<Customer>) => {
  useContactStore.setState((s) => ({
    ...s,
    customers: s.customers.map((c) => (c.id === id ? { ...c, ...customer } : c)),
  }))
}

export const addSupplier = (supplier: Omit<Supplier, 'id'>) => {
  useContactStore.setState((s) => ({
    ...s,
    suppliers: [{ ...supplier, id: `s_${Date.now()}` }, ...s.suppliers],
  }))
}

export const updateSupplier = (id: string, supplier: Partial<Supplier>) => {
  useContactStore.setState((s) => ({
    ...s,
    suppliers: s.suppliers.map((sup) => (sup.id === id ? { ...sup, ...supplier } : sup)),
  }))
}

export default useContactStore
