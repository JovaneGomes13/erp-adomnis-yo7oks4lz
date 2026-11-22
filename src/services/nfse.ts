import pb from '@/lib/pocketbase/client'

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
  created: string
  updated: string
}

export type NfseNote = {
  id: string
  user_id: string
  number: number
  status: 'em_digitacao' | 'pronta_para_transmissao' | 'transmitida' | 'cancelada'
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
  created: string
  updated: string
}

export const getNfseEmitter = async (): Promise<NfseEmitter | null> => {
  const rows = await pb.collection('nfse_emitters').getList(1, 1)
  return (rows.items[0] as NfseEmitter) ?? null
}

export const saveNfseEmitter = async (data: Partial<NfseEmitter>) => {
  const user_id = pb.authStore.record?.id
  const existing = await getNfseEmitter()
  if (existing) {
    return pb.collection('nfse_emitters').update<NfseEmitter>(existing.id, { ...data, user_id })
  }
  return pb.collection('nfse_emitters').create<NfseEmitter>({ ...data, user_id })
}

export const getNfseNotes = () =>
  pb.collection('nfse_notes').getFullList<NfseNote>({ sort: '-created', expand: 'receivable_id' })

// Verifica se um título de Contas a Receber já tem NFS-e emitida/vinculada —
// usado para bloquear a segunda emissão sobre o mesmo título.
export const findNoteByReceivableId = async (receivableId: string) => {
  const rows = await pb.collection('nfse_notes').getList(1, 1, {
    filter: `receivable_id = "${receivableId}"`,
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
  return pb.collection('nfse_notes').create<NfseNote>({ ...data, user_id })
}

// Exclui a nota; o hook on_nfse_note_delete.js exclui também o título em
// Contas a Receber vinculado (e, se ele já tiver sido recebido, a movimentação
// bancária é removida e o saldo estornado pelos hooks financeiros existentes).
export const deleteNfseNote = (id: string) => pb.collection('nfse_notes').delete(id)
