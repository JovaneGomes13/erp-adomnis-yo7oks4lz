import { createStore } from './main'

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
  suppliers: Supplier[]
}

const initialState: ContactState = {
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
