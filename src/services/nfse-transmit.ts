// NFS-e — PARTE 2: cliente da transmissão DIRETA ao Emissor Nacional.
// POST /api/backend/v1/nfse/transmit { noteId } (rota pb_hook autenticada via
// token PocketBase — o mesmo base URL/domínio do app, então cookies não bastam:
// enviamos Authorization explicitamente).
import { pb } from '@/lib/pocketbase/client'

export class NfseNoCertificateError extends Error {
  constructor() {
    super(
      'Nenhum Certificado Digital A1 cadastrado para esta empresa — cadastre-o em Empresa → Certificado Digital A1.',
    )
    this.name = 'NfseNoCertificateError'
  }
}

export type NfseTransmitResult = {
  ok: true
  access_key: string
  fiscal_number: string
  authorized_at: string
  ambiente: string
}

/** Mensagem REAL de uma falha do servidor, seja qual for o envelope do erro. */
function serverErrorMessage(err: any): string {
  if (!err || typeof err !== 'object') return ''
  // ClientResponseError: err.response === corpo JSON da resposta (data passado
  // ao construtor é exposto como .response). Cobrimos também os envelopes
  // antigos, caso a versão do SDK mude o formato interno.
  const bodies = [err?.response, err?.data, err?.originalError?.response, err?.originalError?.data]
  for (const b of bodies) {
    if (!b || typeof b !== 'object') continue
    if (typeof b.error === 'string' && b.error) return b.error
    if (typeof b.message === 'string' && b.message) return b.message
  }
  return ''
}

export async function transmitNfseNote(noteId: string): Promise<NfseTransmitResult> {
  let data: any
  try {
    data = await pb.send('/backend/v1/nfse/transmit', {
      method: 'POST',
      body: JSON.stringify({ noteId }),
    })
  } catch (err: any) {
    if (serverErrorCode(err) === 'NO_CERTIFICATE') throw new NfseNoCertificateError()
    const msg = serverErrorMessage(err)
    throw new Error(
      msg ||
        `Falha na transmissão (HTTP ${err?.status ?? '?'}). Consulte os logs do servidor (prefixo "nfse/transmit:") para o motivo.`,
    )
  }
  return data as NfseTransmitResult
}

/** code retornado no corpo da resposta (ex.: NO_CERTIFICATE). */
function serverErrorCode(err: any): string {
  const bodies = [err?.response, err?.data, err?.originalError?.response, err?.originalError?.data]
  for (const b of bodies) {
    if (b && typeof b === 'object' && typeof b.code === 'string') return b.code
  }
  return ''
}
