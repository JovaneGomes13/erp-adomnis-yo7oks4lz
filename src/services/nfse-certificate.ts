import pb from '@/lib/pocketbase/client'

/**
 * NFS-e — CERTIFICADO DIGITAL A1 (Parte 1: cadastro/upload por empresa).
 *
 * Coleção nfse_certificates (migration 0058):
 * - cert_file: arquivo .pfx (protected — baixa só com token de arquivo);
 * - password_enc: senha CIFRADA no backend (hook on_nfse_certificate_write.js)
 *   e hidden — NUNCA sai pela API de registros, o frontend nunca a lê;
 * - cert_expires_at / cert_subject_cnpj / cert_subject_name: metadados do
 *   .pfx quando extraíveis (Parte 2 resolve a extração real; hoje o hook
 *   marca parse_ok=false sem quebrar o upload).
 *
 * A troca de senha usa o campo DESCARTÁVEL `password_plain` (não existe no
 * schema): o hook do backend o lê, cifra e grava em password_enc. O frontend
 * nunca envia a senha em nenhum campo persistido.
 */

export type NfseCertificate = {
  id: string
  user_id: string
  company?: string
  cert_file: string
  cert_filename?: string
  cert_expires_at?: string
  cert_subject_cnpj?: string
  cert_subject_name?: string
  parse_ok?: boolean
  parse_error?: string
  created: string
  updated: string
}

/** Campo descartável — só para o hook do backend, nunca persistido. */
export type NfseCertificateUpload = {
  file: File
  password?: string
}

export const getNfseCertificate = async (companyId?: string): Promise<NfseCertificate | null> => {
  const user_id = pb.authStore.record?.id
  if (!user_id) return null
  const rows = await pb.collection('nfse_certificates').getList<NfseCertificate>(1, 1, {
    filter: companyId
      ? `user_id = "${user_id}" && company = "${companyId}"`
      : `user_id = "${user_id}"`,
    sort: '-created',
  })
  return rows.items[0] ?? null
}

/**
 * Cria ou substitui o certificado da empresa (um registro por empresa — índice
 * único em company). Se já existe, o arquivo anterior é substituído no update.
 */
export const saveNfseCertificate = async (
  companyId: string | undefined,
  data: NfseCertificateUpload,
): Promise<NfseCertificate> => {
  const user_id = pb.authStore.record?.id
  if (!user_id) throw new Error('Sessão expirada — faça login novamente.')

  const form = new FormData()
  form.append('cert_file', data.file)
  // O frontend guarda o nome original para exibição (PocketBase renomeia o
  // arquivo no storage, mas cert_filename é o que a UI mostra).
  form.append('cert_filename', data.file.name)
  if (data.password !== undefined && data.password !== '') {
    form.append('password_plain', data.password)
  }
  form.append('user_id', user_id)

  const existing = await getNfseCertificate(companyId)
  if (existing) {
    return pb.collection('nfse_certificates').update<NfseCertificate>(existing.id, form)
  }
  if (!companyId) {
    // company não resolvida pelo chamador: tenta do authStore (users.company)
    const raw = pb.authStore.record?.company
    if (typeof raw === 'string' && raw) companyId = raw
  }
  if (companyId) form.append('company', companyId)
  return pb.collection('nfse_certificates').create<NfseCertificate>(form)
}

/** Remove o certificado (o dono troca de arquivo/empresa). */
export const deleteNfseCertificate = (id: string) => pb.collection('nfse_certificates').delete(id)

/** URL do arquivo .pfx (protected: só abre com token de arquivo válido). */
export const nfseCertificateFileUrl = (cert: NfseCertificate, download = false): string => {
  const base = import.meta.env.VITE_POCKETBASE_URL
  const url = `${base}/api/files/nfse_certificates/${cert.id}/${cert.cert_file}`
  if (download) {
    const name = encodeURIComponent(cert.cert_filename || cert.cert_file)
    return `${url}?download=1&filename=${name}`
  }
  return url
}
