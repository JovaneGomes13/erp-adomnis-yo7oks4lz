import { createStore } from './main'

export type FiscalConfig = {
  razaoSocial: string
  cnpj: string
  ie: string
  im: string
  regime: 'Simples Nacional' | 'Lucro Presumido' | 'Lucro Real'
  endereco: string
  certificado: string
  certificadoSenha?: string
  ambiente: 'Homologação' | 'Produção'
  csc: string
  cscId: string
}

export type Invoice = {
  id: string
  type: 'NFe' | 'NFSe'
  numero: string
  clienteId: string
  clienteNome: string
  data: string
  valor: number
  status: 'Autorizada' | 'Pendente' | 'Cancelada' | 'Erro'
  errorMsg?: string
  xmlUrl?: string
  pdfUrl?: string
}

type FiscalState = {
  config: FiscalConfig
  invoices: Invoice[]
}

const initialState: FiscalState = {
  config: {
    razaoSocial: 'Minha Empresa de Tecnologia LTDA',
    cnpj: '12.345.678/0001-90',
    ie: '123.456.789.000',
    im: '9876543',
    regime: 'Simples Nacional',
    endereco: 'Av. Paulista, 1000, São Paulo - SP',
    certificado: 'A1 - Vence em 12/12/2026',
    certificadoSenha: 'senha_segura_123',
    ambiente: 'Homologação',
    csc: '',
    cscId: '',
  },
  invoices: [],
}

const useFiscalStore = createStore<FiscalState>(initialState, 'fiscal-store-v1')

export const updateFiscalConfig = (config: Partial<FiscalConfig>) => {
  useFiscalStore.setState((s) => ({
    ...s,
    config: { ...s.config, ...config },
  }))
}

export const addInvoice = (invoice: Omit<Invoice, 'id'>) => {
  useFiscalStore.setState((s) => ({
    ...s,
    invoices: [{ ...invoice, id: `inv_${Date.now()}` }, ...s.invoices],
  }))
}

export const cancelInvoice = (id: string) => {
  useFiscalStore.setState((s) => ({
    ...s,
    invoices: s.invoices.map((i) => (i.id === id ? { ...i, status: 'Cancelada' } : i)),
  }))
}

export default useFiscalStore
