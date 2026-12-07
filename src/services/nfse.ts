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
  /** CNAE principal da empresa emissora (fonte do toggle do cadastro de serviço). */
  cnae?: string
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
  | 'com_falha'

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
  /** Título vinculado expandido (getNfseNotes usa expand: 'receivable_id'). */
  expand?: { receivable_id?: { id: string; status: string; sale_id?: string } }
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

/**
 * Cancelamento de NFS-e (lista "Notas emitidas") — NUNCA apaga registros:
 * 1) Bloqueia quando o título vinculado já foi RECEBIDO (baixado). Nesse caso
 *    existe bank_transaction e saldo movimentado — o estorno é manual (o usuário
 *    reverte o recebimento em Contas a Receber); o ERP nunca estorna sozinho.
 * 2) Nota: status -> 'cancelada'; motivo/observação vai DENTRO do dps_payload
 *    (cancellation_reason) — não há coluna própria para isso no schema.
 * 3) Título em Contas a Receiber: status -> 'Cancelado' (o hook
 *    on_receivable_update só cria/estorna movimentação em transições de/para
 *    'Recebido', que estão bloqueadas acima — saldos intactos aqui).
 */
export const cancelNfseNote = async (id: string, motivo?: string) => {
  const note = await pb.collection('nfse_notes').getOne<NfseNote>(id)
  if (note.status === 'cancelada') return note

  if (note.receivable_id) {
    let rec: { id: string; status: string } | null = null
    try {
      rec = await pb
        .collection('accounts_receivable')
        .getOne<{ id: string; status: string }>(note.receivable_id)
    } catch {
      rec = null // título já excluído: cancela só a nota
    }
    if (rec?.status === 'Recebido') {
      throw new Error(
        'O título vinculado já foi RECEBIDO (baixado). Estorne o recebimento em Contas a Receber antes de cancelar a nota — o ERP não estorna movimentações bancárias automaticamente.',
      )
    }
    if (rec && rec.status !== 'Cancelado') {
      await pb.collection('accounts_receivable').update(rec.id, { status: 'Cancelado' })
    }
  }

  return pb.collection('nfse_notes').update<NfseNote>(id, {
    status: 'cancelada',
    dps_payload: {
      ...(note.dps_payload || {}),
      cancellation_reason: motivo?.trim() || '',
      cancelled_at: new Date().toISOString(),
    },
  })
}

// Limpeza de resíduos de importações que falharam na criação da nota DEPOIS de
// criar o título: títulos "NFS-e ..." em Contas a Receber sem nfse_notes
// vinculada (receivable_id limpo/never set) e sem origem em venda (sale_id
// vazio — vendas nunca geram título "NFS-e ..."). Cada candidato é verificado
// contra nfse_notes por receivable_id ANTES da exclusão; Pendente sem
// movimentação (baixa nunca ocorreu) é seguro excluir — o hook de delete só
// remove bank_transaction vinculada, que não existe. Saldos e conciliação não
// são tocados: nenhum bank_transaction é criado ou excluído aqui.
export const cleanupOrphanNfseReceivables = async (): Promise<number> => {
  // Notas da empresa — receivable_ids que TÊM nota vinculada (nunca excluir).
  const notes = await pb.collection('nfse_notes').getFullList({
    filter: withCompanyFilter(),
    fields: 'receivable_id',
  })
  const linked = new Set(notes.map((n) => n.receivable_id).filter(Boolean))

  const receivables = await pb.collection('accounts_receivable').getFullList({
    filter: withCompanyFilter('description ~ "NFS-e"'),
  })

  let deleted = 0
  for (const r of receivables) {
    // Com venda vinculada não é resíduo de importação — nunca excluir.
    if (r.sale_id || linked.has(r.id)) continue
    // Confirmação individual: sem NENHUMA nota apontando para o título.
    const check = await pb.collection('nfse_notes').getList(1, 1, {
      filter: `receivable_id = "${r.id}"`,
    })
    if (check.items.length > 0) continue
    try {
      await pb.collection('accounts_receivable').delete(r.id)
      deleted++
    } catch {
      // Segue para o próximo: um título que falhar não trava a limpeza.
    }
  }
  return deleted
}
