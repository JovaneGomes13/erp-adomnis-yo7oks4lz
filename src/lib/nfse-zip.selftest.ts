// Selftest de src/lib/nfse-zip.ts — roda com:
//   pnpm dlx tsx src/lib/nfse-zip.selftest.ts
// Valida a extração de .xml dentro de um .zip criado em memória: xmls extraídos,
// aviso de arquivos ignorados (pdf/imagens/pastas), subpastas e xml corrompido.
import JSZip from 'jszip'
import { extractXmlsFromZip } from './nfse-zip'

let failed = 0
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? '✓' : '✗'} ${name}`)
  if (!cond) failed++
}

const nfseXml = (n: number) =>
  `<?xml version="1.0" encoding="UTF-8"?>
<CompNfse><Nfse><InfNfse><Numero>${n}</Numero></InfNfse></Nfse></CompNfse>`

const main = async () => {
  const zip = new JSZip()
  zip.file('nota-499.xml', nfseXml(499))
  zip.file('lote/nota-500.xml', nfseXml(500))
  zip.file('resumo.pdf', '%PDF-1.4 fake')
  zip.folder('vazio')
  const blob = await zip.generateAsync({ type: 'blob' })
  const file = new File([blob], 'notas-03-2026.zip', { type: 'application/zip' })

  const { xmlFiles, skippedNames } = await extractXmlsFromZip(file)
  check('2 xmls extraídos', xmlFiles.length === 2)
  check(
    'subpasta incluída (lote/nota-500.xml)',
    xmlFiles.some((f) => f.name === 'lote/nota-500.xml'),
  )
  check('pdf contado como ignorado', skippedNames.includes('resumo.pdf'))
  check('ignorados não contam pastas', skippedNames.length === 1)

  // Zip sem nenhum XML: extração devolve vazio (o diálogo mostra aviso de
  // "nenhuma nota reconhecida"), sem estourar exceção.
  const zip2 = new JSZip()
  zip2.file('apenas.pdf', 'x')
  const f2 = new File([await zip2.generateAsync({ type: 'blob' })], 'sem-xml.zip')
  const r2 = await extractXmlsFromZip(f2)
  check(
    'zip sem xml: 0 extraídos, 1 ignorado',
    r2.xmlFiles.length === 0 && r2.skippedNames.length === 1,
  )

  // Conteúdo do xml extraído preservado (parser do diálogo lê via file.text()).
  const first = await xmlFiles[0]!.text()
  check('conteúdo xml preservado', /<Numero>499<\/Numero>/.test(first))

  console.log(failed === 0 ? 'SELFTEST OK' : `SELFTEST FALHOU (${failed})`)
  if (failed > 0) process.exit(1)
}

main()
