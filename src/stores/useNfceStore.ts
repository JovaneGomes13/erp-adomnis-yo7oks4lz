import { createStore } from './main'

export type NfceConfig = {
  cnpj: string
  razaoSocial: string
  ie: string
  im: string
  endereco: string
  csc: string
  cscId: string
  certificateName: string
  certificatePassword?: string
}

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
  config: NfceConfig
  notes: NfceNote[]
}

const initialState: NfceState = {
  config: {
    cnpj: '',
    razaoSocial: '',
    ie: '',
    im: '',
    endereco: '',
    csc: '',
    cscId: '',
    certificateName: '',
  },
  notes: [
    {
      id: 'nfce_001',
      saleId: 'venda_mock_01',
      date: '18/03/2026 14:20',
      cliente: 'Consumidor Final',
      valor: 120.5,
      status: 'Pendente',
    },
    {
      id: 'nfce_002',
      saleId: 'venda_mock_02',
      date: '18/03/2026 13:10',
      cliente: 'Empresa Local LTDA',
      valor: 850.0,
      status: 'Autorizada',
      numero: '001541',
      serie: '1',
      protocol: '135260000123456',
    },
    {
      id: 'nfce_003',
      saleId: 'venda_mock_03',
      date: '18/03/2026 11:45',
      cliente: 'Consumidor Final',
      valor: 45.9,
      status: 'Rejeitada',
      errorMsg: 'Rejeição 539: Duplicidade de NFC-e com diferença na Chave de Acesso',
    },
  ],
}

export const useNfceStore = createStore<NfceState>(initialState, 'nfce_store')

export const updateNfceConfig = (config: Partial<NfceConfig>) => {
  useNfceStore.setState((s) => ({ ...s, config: { ...s.config, ...config } }))
}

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
