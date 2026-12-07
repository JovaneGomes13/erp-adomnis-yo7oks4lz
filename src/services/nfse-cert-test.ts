// NFS-e — TESTE DO CERTIFICADO A1 (sem transmitir ao fisco).
// POST /api/backend/v1/nfse/cert-test { companyId } (rota pb_hook autenticada
// via token PocketBase — enviamos Authorization explicitamente, mesmo padrão da
// transmissão em src/services/nfse-transmit.ts).
import pb from '@/lib/pocketbase/client'

export type NfseCertTestResult = {
  ok: boolean
  etapa_falhou: string
  mensagem_openssl: string
}

/** Mensagem REAL de uma falha do servidor, seja qual for o envelope do erro. */
function serverErrorMessage(err: any): string {
  if (!err || typeof err !== 'object') return ''
  const bodies = [err?.response, err?.data, err?.originalError?.response, err?.originalError?.data]
  for (const b of bodies) {
    if (!b || typeof b !== 'object') continue
    if (typeof b.error === 'string' && b.error) return b.error
    if (typeof b.message === 'string' && b.message) return b.message
  }
  return ''
}

export async function testNfseCertificate(companyId: string): Promise<NfseCertTestResult> {
  try {
    const data = await pb.send('/backend/v1/nfse/cert-test', {
      method: 'POST',
      body: JSON.stringify({ companyId }),
    })
    return data as NfseCertTestResult
  } catch (err: any) {
    const msg = serverErrorMessage(err)
    throw new Error(
      msg ||
        `Falha ao testar o certificado (HTTP ${err?.status ?? '?'}). Consulte os logs do servidor (prefixo "nfse/cert-test:") para o motivo.`,
    )
  }
}
