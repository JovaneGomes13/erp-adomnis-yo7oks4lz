// Extração de XMLs de NFS-e dentro de um .zip (export do Conta Azul e afins).
//
// A escolha do jszip é deliberada: o parser de NFS-e (nfse-xml-parser.ts) NÃO
// muda — aqui só preparamos a entrada. O zip é lido no navegador (sem upload
// ao servidor), todos os arquivos .xml dentro dele (incluindo subpastas) são
// extraídos como File objects e alimentam o mesmo pipeline de leitura do
// diálogo, como se cada um tivesse sido selecionado individualmente.
import JSZip from 'jszip'

export type ZipExtraction = {
  /** XMLs extraídos (nomes com caminho interno do zip, ex.: "lote/nota.xml"). */
  xmlFiles: File[]
  /** Nomes dos arquivos do zip que não são XML (contados para o aviso). */
  skippedNames: string[]
}

const isZipFile = (file: File): boolean => /\.zip$/i.test(file.name) || /zip/i.test(file.type || '')

/** True quando o arquivo deve entrar no fluxo de extração de zip. */
export const isZip = isZipFile

/**
 * Detecta XML pelo CONTEÚDO (sniff), não pela extensão: o export do Conta Azul
 * do Padrão Nacional traz os XMLs sem a extensão .xml (nomes como
 * "NFSe_000123.pdf" ou só o número da nota), então estender a extensão não
 * resolve — precisa ler o arquivo e decidir pelo conteúdo.
 */
export const looksLikeXml = (text: string): boolean => {
  const t = (text || '').replace(/^\uFEFF/, '').trimStart()
  // Declaração XML ou qualquer documento que abra uma tag — o parser do
  // diálogo sinaliza o erro por linha quando o conteúdo não é uma NFS-e.
  return t.startsWith('<?xml') || /^<[A-Za-z_]/.test(t)
}

/**
 * Lê um .zip e devolve todos os XMLs de dentro (qualquer profundidade),
 * preservando a ordem de leitura do zip. A seleção é por CONTEÚDO: arquivos
 * de texto que comecem com "<?xml" ou com uma tag (mesmo sem extensão .xml —
 * caso do export do Conta Azul no Padrão Nacional) entram no fluxo; binários
 * (PDF, imagens, assinaturas) são ignorados e devolvidos em skippedNames.
 * Um XML que não é NFS-e segue no resultado — o parser do diálogo sinaliza o
 * erro por linha, como já faz com XML solto.
 */
export async function extractXmlsFromZip(file: File): Promise<ZipExtraction> {
  const zip = await JSZip.loadAsync(file)
  const xmlFiles: File[] = []
  const skippedNames: string[] = []

  const entries = Object.values(zip.files).filter((e) => !e.dir)
  for (const entry of entries) {
    const text = await entry.async('string')
    if (!looksLikeXml(text)) {
      skippedNames.push(entry.name)
      continue
    }
    xmlFiles.push(new File([text], entry.name, { type: 'text/xml' }))
  }
  return { xmlFiles, skippedNames }
}
