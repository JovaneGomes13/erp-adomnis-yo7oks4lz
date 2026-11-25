/**
 * Self-test da extração de zip de NFS-e (Conta Azul) — NÃO é importado pelo
 * app. Cria um zip real em memória com:
 *  - um XML do Padrão Nacional SEM extensão (nomes do export do Conta Azul),
 *  - um XML com extensão maiúscula (.XML) em subpasta,
 *  - um PDF (deve ser ignorado),
 * e valida que extractXmlsFromZip devolve os 2 XMLs pelo CONTEÚDO.
 *
 * Rodar sem instalar nada:
 *   pnpm dlx tsx src/lib/nfse-zip.selftest.ts
 */
import JSZip from 'jszip'
import { extractXmlsFromZip, looksLikeXml } from './nfse-zip'

const xmlNacional = `<?xml version="1.0" encoding="UTF-8"?>
<NFSe xmlns="https://nfse.gov.br/nfse"><infNFSe Id="NFS35261118991065000101000000000100000000000000000000"><nNFSe>15</nNFSe><dCompet>2026-11-05</dCompet><toma><CNPJ>04366445000302</CNPJ><xNome>J.V. INDUSTRIA E COMERCIO LTDA</xNome></toma><valores><vServPrest><vServ>370.20</vServ></vServPrest><vLiq>370.20</vLiq></valores></infNFSe></NFSe>`

const xmlAbrasf = `<?xml version="1.0"?>
<ConsultarNfseResposta><CompNfse><Nfse><InfNfse><Numero>777</Numero><DataEmissao>2026-02-01T08:00:00-03:00</DataEmissao><Servico><Valores><ValorServicos>500</ValorServicos></Valores></Servico><TomadorServico><RazaoSocial>CLIENTE TESTE LTDA</RazaoSocial></TomadorServico></InfNfse></Nfse></CompNfse></ConsultarNfseResposta>`

const pdfLike = '%PDF-1.7\n%âãÏÓ\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF'

let fails = 0
const check = (cond: boolean, msg: string) => {
  console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg)
  if (!cond) fails++
}

const zip = new JSZip()
zip.file('NFSe_00000015', xmlNacional) // sem extensão — caso Conta Azul
zip.folder('lote')!.file('NOTA_777.XML', xmlAbrasf) // extensão maiúscula, subpasta
zip.file('danfa_00000015.pdf', pdfLike)
const blob = await zip.generateAsync({ type: 'blob' })

const file = new File([blob], 'notas-nov-2026.zip', { type: 'application/zip' })
const { xmlFiles, skippedNames } = await extractXmlsFromZip(file)

check(xmlFiles.length === 2, `2 XMLs extraídos pelo conteúdo (veio ${xmlFiles.length})`)
check(
  xmlFiles[0]?.name === 'NFSe_00000015',
  `XML sem extensão entra e mantém o nome original (${xmlFiles[0]?.name})`,
)
check(
  xmlFiles[1]?.name === 'lote/NOTA_777.XML',
  `XML em subpasta com extensão maiúscula entra (${xmlFiles[1]?.name})`,
)
check(skippedNames.length === 1 && skippedNames[0] === 'danfa_00000015.pdf', 'PDF ignorado')
check(xmlFiles[0]?.type === 'text/xml', `File recriado como text/xml (type: ${xmlFiles[0]?.type})`)
check(looksLikeXml('<<corrompido'), 'sniff tolera texto que abre tag (< dobra)')

if (fails === 0) console.log('\nTODOS OS CHECKS PASSARAM')
else console.log(`\n${fails} check(s) falharam`)
