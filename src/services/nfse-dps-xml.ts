// NFS-e — download do XML do DPS para assinatura fora do sistema.
// POST /api/backend/v1/nfse/transmit com mode:'xml' devolve { ok, xml } apenas
// com o DPS gerado (não assinado). Nada é transmitido nem altera a nota.
import pb from '@/lib/pocketbase/client'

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

export async function fetchNfseDpsXml(noteId: string): Promise<string> {
  try {
    const data: any = await pb.send('/backend/v1/nfse/transmit', {
      method: 'POST',
      body: JSON.stringify({ noteId, mode: 'xml' }),
    })
    const xml = typeof data?.xml === 'string' ? data.xml : ''
    if (!xml) throw new Error('O servidor não devolveu o XML do DPS.')
    return xml
  } catch (err: any) {
    const msg = serverErrorMessage(err)
    throw new Error(
      msg || `Falha ao gerar o XML do DPS (HTTP ${err?.status ?? '?'}). Tente novamente.`,
    )
  }
}

/** Nome de arquivo padrão: DPS-NFSe-<número>-<tomador>.xml */
export function nfseDpsXmlFileName(note: {
  number?: number | null
  tomador_data?: Record<string, any> | null
}): string {
  const tomadorNome = String(note?.tomador_data?.nome || '')
  const slug = tomadorNome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `DPS-NFSe-${note?.number ?? 'sem-numero'}${slug ? `-${slug}` : ''}.xml`
}

/** Baixa o XML do DPS (não assinado) com o nome de arquivo padrão do ERP. */
export async function downloadNfseDpsXml(note: {
  id: string
  number?: number | null
  tomador_data?: Record<string, any> | null
}): Promise<string> {
  const xml = await fetchNfseDpsXml(note.id)
  const nomeArquivo = nfseDpsXmlFileName(note)
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return nomeArquivo
}
