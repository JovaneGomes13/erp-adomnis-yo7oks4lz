import { createStore } from './main'

export type NfceNote = {
  id: string
  saleId: string
  date: string
  cliente: string
  valor: number
  status: 'Pendente' | 'Autorizada' | 'Rejeitada' | 'Cancelada'
  numero?: string
  serie?: string
  protocol?: string
  errorMsg?: string
}

type NfceState = {
  notes: NfceNote[]
}

const initialState: NfceState = {
  notes: [],
}

export const useNfceStore = createStore<NfceState>(initialState, 'nfce_store')

export const addNfce = (note: NfceNote) => {
  useNfceStore.setState((s) => ({ ...s, notes: [note, ...s.notes] }))
}

export const updateNfceStatus = (id: string, updates: Partial<NfceNote>) => {
  useNfceStore.setState((s) => ({
    ...s,
    notes: s.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
  }))
}

export default useNfceStore
