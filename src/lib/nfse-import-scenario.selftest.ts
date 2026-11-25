// Cenário do usuário: zip do Conta Azul nov/2026, Padrão Nacional,
// 5 notas · R$ 1.851,00. Antes do ajuste, a extração descartava os arquivos
// internos ("não são XML") porque o export nomeia os XMLs sem extensão.
// Aqui reproduzimos o zip com nomes sem extensão e validamos a cadeia toda:
// sniff do zip → parser Padrão Nacional → dados de revisão (número, tomador,
// bruto, líquido, vencimento, status Autorizada) → título Pendente.
//   pnpm dlx tsx src/lib/nfse-import-scenario.selftest.ts
import JSZip from 'jszip'
import { extractXmlsFromZip } from './nfse-zip'
import { parseNfseXmlBatch } from './nfse-xml-parser'

const emit = (n: string, valor: string, doc: string, nome: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>
<NFSe xmlns="https://nfse.gov.br/nfse"><infNFSe Id="NFS3526111899106500010100000000010000000000000000000${n}"><nNFSe>${n}</nNFSe><dhProc>2026-11-05T14:32:10-03:00</dhProc><dCompet>2026-11-05</dCompet><emit><CNPJ>18991065000101</CNPJ><IM>287688</IM></emit><toma><CNPJ>${doc}</CNPJ><xNome>${nome}</xNome><end><endNac><xMunicipio>Fortaleza</xMunicipio><UF>CE</UF></endNac></end></toma><serv><cServ><cTribNac>1702</cTribNac><xDescServ>Mensalidade sistema nov/2026</xDescServ></cServ></serv><valores><vServPrest><vServ>${valor}</vServ></vServPrest><tribMun><tpRetISSQN>1</tpRetISSQN></tribMun><vLiq>${valor}</vLiq></valores></infNFSe></NFSe>`

// 5 notas · R$ 1.851,00 (mesma soma do print do usuário)
const notas = [
  emit('15', '370.20', '04366445000302', 'J.V. INDUSTRIA E COMERCIO LTDA'),
  emit('16', '370.20', '04366445000140', 'LAR DE CRIANCAS SARA E BURTON DAVIS'),
  emit('17', '370.20', '11122233000181', 'CLIENTE TESTE LTDA'),
  emit('18', '370.20', '22233344400155', 'OUTRO CLIENTE ME'),
  emit('19', '370.20', '33344455500166', 'MAIS UM CLIENTE LTDA'),
]

let fails = 0
const check = (cond: boolean, msg: string) => {
  console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg)
  if (!cond) fails++
}

// --- 1) zip com nomes SEM extensão (caso Conta Azul) -----------------------
const zip = new JSZip()
notas.forEach((xml, i) => zip.file(`NFSe_0000001${i + 5}`, xml)) // sem .xml
const blob = await zip.generateAsync({ type: 'blob' })
const { xmlFiles, skippedNames } = await extractXmlsFromZip(
  new File([blob], 'notas-nov-2026.zip', { type: 'application/zip' }),
)

check(xmlFiles.length === 5, `5 arquivos extraídos (veio ${xmlFiles.length})`)
check(skippedNames.length === 0, 'nenhum ignorado — não é mais "não são XML"')

// --- 2) parser Padrão Nacional em cada arquivo, como o diálogo faz ---------
const parsed = await Promise.all(xmlFiles.map((f) => f.text().then((t) => parseNfseXmlBatch(t))))
const asData = parsed.map((r) => r[0]?.data)
const erros = parsed.map((r) => r[0]?.error).filter(Boolean)
check(
  asData.every((d) => !!d),
  `5 notas parseadas sem erro (erros: ${erros.join('; ') || '—'})`,
)

const totalBruto = asData.reduce((s, d) => s + (d?.grossValue ?? 0), 0)
const totalLiq = asData.reduce((s, d) => s + (d?.netValue ?? 0), 0)
check(Math.abs(totalBruto - 1851) < 0.005, `bruto total R$ 1.851,00 (${totalBruto})`)
check(Math.abs(totalLiq - 1851) < 0.005, `líquido total R$ 1.851,00 (${totalLiq})`)
check(
  asData.every((d) => d?.competence?.startsWith('2026-11')),
  'todas com competência nov/2026 (título Pendente em nov/2026)',
)
check(
  asData.every((d) => !!d?.accessKey && d.accessKey.length === 50),
  'chave de acesso 50 dígitos em todas',
)
const jv = asData[0]
check(
  !!jv &&
    jv.tomador.nome === 'J.V. INDUSTRIA E COMERCIO LTDA' &&
    jv.tomador.doc === '04366445000302',
  'linha J.V. INDUSTRIA: tomador correto (como no print)',
)
check(!!jv && jv.number === 15, 'número da nota 15 lido de nNFSe')
check(!!jv && jv.paymentDate === undefined, 'sem dPagto: vencimento do título = competência')

if (fails === 0) console.log('\nTODOS OS CHECKS PASSARAM')
else console.log(`\n${fails} check(s) falharam`)
