import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'

export type NfseEmitter = {
  id: string
  user_id: string
  razao_social: string
  cnpj: string
  im: string
  regime: 'Simples Nacional' | 'Lucro Presumido' | 'Lucro Real'
  iss_rate: number
  iss_retention_rate: number
  endereco: string
  email: string
  ambiente: 'Homologação' | 'Produção'
  /** Último número de nota emitido/importado (continuidade da sequência fiscal). */
  last_note_number?: number
  created: string
  updated: string
}

export type NfseNoteStatus =
  | 'em_digitacao'
  | 'pronta_para_transmissao'
  | 'transmitida'
  | 'cancelada'
  | 'autorizada'

export type NfseNote = {
  id: string
  user_id: string
  number: number
  status: NfseNoteStatus
  dps_payload: Record<string, any>
  iss_value: number
  iss_retained: boolean
  cbs_value: number
  ibs_value: number
  tomador_data: Record<string, any>
  service_description: string
  service_code: string
  competence_date: string
  gross_value: number
  net_value: number
  receivable_id: string
  // Transmissão assistida (Emissor Nacional — portal gov.br): resultado registrado
  // pelo usuário após emitir no portal. Nada é transmitido pela API do ERP.
  access_key: string
  fiscal_number: string
  authorized_at: string
  portal_protocol: string
  created: string
  updated: string
}

// Nota autorizada = transmitida no Emissor Nacional e validada ('transmitida' é
// aceito por compatibilidade com registros criados antes do campo 'autorizada').
export const isNfseAutorizada = (note?: Pick<NfseNote, 'status'> | null) =>
  note?.status === 'autorizada' || note?.status === 'transmitida'

// Registro da autorização: o usuário emite no portal nfse.gov.br/EmissorNacional
// (login gov.br → Emitir → conferir → emitir) e cola aqui a chave de 44 dígitos e
// o número da NFS-e. Grava status 'autorizada' + data/hora do fisco + protocolo.
export const authorizeNfseNote = (
  id: string,
  data: {
    access_key: string
    fiscal_number: string
    authorized_at?: string
    portal_protocol?: string
  },
) => {
  const payload: Record<string, any> = {
    status: 'autorizada',
    access_key: data.access_key,
    fiscal_number: data.fiscal_number,
  }
  if (data.authorized_at) payload.authorized_at = data.authorized_at
  if (data.portal_protocol) payload.portal_protocol = data.portal_protocol
  return pb.collection('nfse_notes').update<NfseNote>(id, payload)
}

export const getNfseEmitter = async (): Promise<NfseEmitter | null> => {
  const rows = await pb.collection('nfse_emitters').getList(1, 1, { filter: withCompanyFilter() })
  return (rows.items[0] as NfseEmitter) ?? null
}

export const saveNfseEmitter = async (data: Partial<NfseEmitter>) => {
  const user_id = pb.authStore.record?.id
  const existing = await getNfseEmitter()
  if (existing) {
    return pb.collection('nfse_emitters').update<NfseEmitter>(existing.id, { ...data, user_id })
  }
  return pb
    .collection('nfse_emitters')
    .create<NfseEmitter>({ ...withCompany(data as Record<string, any>), user_id })
}

export const getNfseNotes = () =>
  pb.collection('nfse_notes').getFullList<NfseNote>({
    sort: '-created',
    filter: withCompanyFilter(),
    expand: 'receivable_id',
  })

// Verifica se um título de Contas a Receber já tem NFS-e emitida/vinculada —
// usado para bloquear a segunda emissão sobre o mesmo título.
export const findNoteByReceivableId = async (receivableId: string) => {
  const rows = await pb.collection('nfse_notes').getList(1, 1, {
    filter: withCompanyFilter(`receivable_id = "${receivableId}"`),
  })
  return rows.items[0] ?? null
}

export const getNfseNote = (id: string) => pb.collection('nfse_notes').getOne<NfseNote>(id)

// Cria a nota SEM número: o hook do servidor atribui o sequencial real por usuário.
// Quando data.receivable_id vem preenchido (emissão a partir de um título já
// existente de Contas a Receber), o hook do servidor NÃO cria novo título — a
// nota apenas referencia o existente.
export const createNfseNote = (data: Partial<NfseNote>) => {
  const user_id = pb.authStore.record?.id
  return pb
    .collection('nfse_notes')
    .create<NfseNote>({ ...withCompany(data as Record<string, any>), user_id })
}

// Exclui a nota; o hook on_nfse_note_delete.js exclui também o título em
// Contas a Receber vinculado (e, se ele já tiver sido recebido, a movimentação
// bancária é removida e o saldo estornado pelos hooks financeiros existentes).
export const deleteNfseNote = (id: string) => pb.collection('nfse_notes').delete(id)
