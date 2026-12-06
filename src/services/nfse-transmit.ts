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

export async function transmitNfseNote(noteId: string): Promise<NfseTransmitResult> {
  let data: any
  try {
    data = await pb.send('/backend/v1/nfse/transmit', {
      method: 'POST',
      body: JSON.stringify({ noteId }),
    })
  } catch (err: any) {
    if (
      err?.originalError?.response?.data?.code === 'NO_CERTIFICATE' ||
      err?.response?.data?.code === 'NO_CERTIFICATE'
    ) {
      throw new NfseNoCertificateError()
    }
    const msg =
      err?.originalError?.response?.data?.error || err?.response?.data?.error || err?.message
    throw new Error(msg || 'O Emissor Nacional não autorizou a nota — tente novamente.')
  }
  return data as NfseTransmitResult
}
