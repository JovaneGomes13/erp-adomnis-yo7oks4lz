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
  /** Nomes dos arquivos do zip que não são .xml (contados para o aviso). */
  skippedNames: string[]
}

const isZipFile = (file: File): boolean => /\.zip$/i.test(file.name) || /zip/i.test(file.type || '')

/** True quando o arquivo deve entrar no fluxo de extração de zip. */
export const isZip = isZipFile

/**
 * Lê um .zip e devolve todos os .xml de dentro (qualquer profundidade),
 * preservando a ordem de leitura do zip. Arquivos que não são .xml (PDF,
 * imagens, pastas, __MACOSX) são ignorados e devolvidos em skippedNames.
 * Um xml vazio/corrompido segue no resultado — o parser do diálogo sinaliza
 * o erro por linha, como já faz com XML solto.
 */
export async function extractXmlsFromZip(file: File): Promise<ZipExtraction> {
  const zip = await JSZip.loadAsync(file)
  const xmlFiles: File[] = []
  const skippedNames: string[] = []

  const entries = Object.values(zip.files).filter((e) => !e.dir)
  for (const entry of entries) {
    if (!/\.xml$/i.test(entry.name)) {
      skippedNames.push(entry.name)
      continue
    }
    const text = await entry.async('string')
    xmlFiles.push(new File([text], entry.name, { type: 'text/xml' }))
  }
  return { xmlFiles, skippedNames }
}
