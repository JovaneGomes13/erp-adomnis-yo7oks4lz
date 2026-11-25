/**
 * Self-test do parser de NFS-e — NÃO é importado pelo app (o build o ignora;
 * o tsc apenas o checa). Cobre:
 *  - Lote Sefin Fortaleza/GINFES (raiz <NFSES>, <ns2:Nfse><Nfse><InfNfse>) —
 *    notas 488/489/490 do caso real (jan/2026);
 *  - Nota única ABRASF (ConsultarNfseResposta);
 *  - Padrão Nacional NFS-e Nacional (nfse.gov.br, export do Conta Azul
 *    nov/2026): <NFSe><infNFSe Id="NFS"+chave50> com valores aninhados
 *    (<vServPrest><vServ>, <vLiq>, <tribMun><tpRetISSQN>) e tomador com
 *    endereço em <end>/<endNac>.
 *
 * Rodar sem instalar nada:
 *   pnpm dlx tsx src/lib/nfse-xml-parser.selftest.ts
 */
import { parseNfseXml, parseNfseXmlBatch } from './nfse-xml-parser'
import { looksLikeXml } from './nfse-zip'

const lote = `<?xml version="1.0" encoding="UTF-8"?>
<NFSES xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xmlns="http://www.ginfes.com.br/tipos_v03.xsd"
       xsi:schemaLocation="http://www.ginfes.com.br/tipos_v03.xsd https://iss.fortaleza.ce.gov.br/grpfor/schema/V2/tipos_v02.xsd">
  <ns2:Nfse xmlns:ns2="http://www.ginfes.com.br/servico_consultar_nfse_resposta_v03.xsd" Id="nfse489">
    <Nfse xmlns="http://www.ginfes.com.br/servico_consultar_nfse_resposta_v03.xsd">
      <InfNfse Id="NFS48920260120123045123456789012345678901234567890123456">
        <Numero>489</Numero>
        <CodigoVerificacao>AAAA-BBBB</CodigoVerificacao>
        <DataEmissao>2026-01-20T10:15:30-03:00</DataEmissao>
        <Competencia>2026-01-20-03:00</Competencia>
        <ChaveAcesso>35260118991065000101489000000000000000000000</ChaveAcesso>
        <Servico>
          <Valores>
            <ValorServicos>149.00</ValorServicos>
            <ValorIss>0.00</ValorIss>
            <IssRetido>2</IssRetido>
            <ValorLiquidoNfse>149.00</ValorLiquidoNfse>
          </Valores>
          <ItemListaServico>1702</ItemListaServico>
          <Discriminacao>Mensalidade sistema jan/2026</Discriminacao>
        </Servico>
        <PrestadorServico>
          <Cnpj>18991065000101</Cnpj>
          <InscricaoMunicipal>287688</InscricaoMunicipal>
        </PrestadorServico>
        <TomadorServico>
          <IdentificacaoTomador>
            <CpfCnpj><Cnpj>04366445000302</Cnpj></CpfCnpj>
          </IdentificacaoTomador>
          <RazaoSocial>LAR DE CRIANCAS SARA E BURTON DAVIS</RazaoSocial>
          <Endereco><Endereco>Rua das Flores</Endereco><Numero>100</Numero><Bairro>Centro</Bairro><Municipio>Fortaleza</Municipio><Uf>CE</Uf><Cep>60000000</Cep></Endereco>
          <Contato><Email>contato@lar.org.br</Email></Contato>
        </TomadorServico>
      </InfNfse>
    </Nfse>
  </ns2:Nfse>
  <ns2:Nfse Id="nfse488">
    <Nfse>
      <InfNfse Id="NFS48820260119103045123456789012345678901234567890123456">
        <Numero>488</Numero>
        <CodigoVerificacao>CCCC-DDDD</CodigoVerificacao>
        <DataEmissao>2026-01-19T09:00:00-03:00</DataEmissao>
        <Competencia>2026-01-19-03:00</Competencia>
        <ChaveAcesso>35260118991065000101488000000000000000000000</ChaveAcesso>
        <Servico>
          <Valores>
            <ValorServicos>149.00</ValorServicos>
            <ValorIss>0.00</ValorIss>
            <IssRetido>2</IssRetido>
            <ValorLiquidoNfse>149.00</ValorLiquidoNfse>
          </Valores>
          <ItemListaServico>1702</ItemListaServico>
          <Discriminacao>Mensalidade sistema jan/2026</Discriminacao>
        </Servico>
        <TomadorServico>
          <IdentificacaoTomador>
            <CpfCnpj><Cnpj>04366445000140</Cnpj></CpfCnpj>
          </IdentificacaoTomador>
          <RazaoSocial>LAR DE CRIANCAS SARA E BURTON DAVIS</RazaoSocial>
        </TomadorServico>
      </InfNfse>
    </Nfse>
  </ns2:Nfse>
  <ns2:Nfse Id="nfse490">
    <Nfse>
      <InfNfse Id="NFS49020260121144045123456789012345678901234567890123456">
        <Numero>490</Numero>
        <CodigoVerificacao>EEEE-FFFF</CodigoVerificacao>
        <DataEmissao>2026-01-21T11:20:00-03:00</DataEmissao>
        <Competencia>2026-01-21-03:00</Competencia>
        <ChaveAcesso>35260118991065000101490000000000000000000000</ChaveAcesso>
        <Servico>
          <Valores>
            <ValorServicos>3036.00</ValorServicos>
            <ValorIss>0.00</ValorIss>
            <IssRetido>2</IssRetido>
            <ValorLiquidoNfse>3036.00</ValorLiquidoNfse>
          </Valores>
          <ItemListaServico>1702</ItemListaServico>
          <Discriminacao>Servicos contabeis jan/2026</Discriminacao>
        </Servico>
        <TomadorServico>
          <IdentificacaoTomador>
            <CpfCnpj><Cnpj>04366445000140</Cnpj></CpfCnpj>
          </IdentificacaoTomador>
          <RazaoSocial>LAR DE CRIANCAS SARA E BURTON DAVIS</RazaoSocial>
        </TomadorServico>
      </InfNfse>
      <Signature><X509Certificate>MIIG...</X509Certificate></Signature>
    </Nfse>
  </ns2:Nfse>
</NFSES>`

const notaUnica = `<?xml version="1.0"?>
<ConsultarNfseResposta><CompNfse><Nfse><InfNfse>
  <Numero>777</Numero><DataEmissao>2026-02-01T08:00:00-03:00</DataEmissao>
  <Servico><Valores><ValorServicos>500</ValorServicos><ValorLiquidoNfse>500</ValorLiquidoNfse></Valores><ItemListaServico>1702</ItemListaServico></Servico>
  <TomadorServico><IdentificacaoTomador><CpfCnpj><Cnpj>11122233000181</Cnpj></CpfCnpj></IdentificacaoTomador><RazaoSocial>CLIENTE TESTE LTDA</RazaoSocial>
  <Endereco><Endereco>Rua Unica</Endereco><Numero>10</Numero></Endereco>
  </TomadorServico>
</InfNfse></Nfse></CompNfse></ConsultarNfseResposta>`

// Padrão Nacional — NFS-e Nacional (nfse.gov.br), como no export do Conta
// Azul de nov/2026 (5 notas, R$ 1.851,00 no caso do usuário). Uma delas:
const nacional = `<?xml version="1.0" encoding="UTF-8"?>
<NFSe xmlns="https://nfse.gov.br/nfse">
  <infNFSe Id="NFS35261118991065000101000000000100000000000000000000">
    <nNFSe>15</nNFSe>
    <dhProc>2026-11-05T14:32:10-03:00</dhProc>
    <dCompet>2026-11-05</dCompet>
    <emit><CNPJ>18991065000101</CNPJ><IM>287688</IM></emit>
    <toma>
      <CNPJ>04366445000302</CNPJ>
      <xNome>J.V. INDUSTRIA E COMERCIO LTDA</xNome>
      <end>
        <endNac><xMunicipio>Fortaleza</xMunicipio><UF>CE</UF><CEP>60000000</CEP></endNac>
        <xLgr>Av Industria</xLgr><nro>500</nro><xBairro>Distrito Industrial</xBairro>
      </end>
    </toma>
    <serv>
      <cServ><cTribNac>1702</cTribNac><xDescServ>Mensalidade sistema nov/2026</xDescServ></cServ>
    </serv>
    <valores>
      <vServPrest><vServ>370.20</vServ></vServPrest>
      <tribMun><tpRetISSQN>1</tpRetISSQN></tribMun>
      <vLiq>370.20</vLiq>
    </valores>
  </infNFSe>
</NFSe>`

let fails = 0
const check = (cond: boolean, msg: string) => {
  console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg)
  if (!cond) fails++
}

const loteRes = parseNfseXmlBatch(lote)
check(loteRes.length === 3, `lote: 3 notas (retornou ${loteRes.length})`)
const [n489, n488, n490] = loteRes.map((r) => r.data)
check(!!n489 && !!n488 && !!n490, 'nenhuma nota do lote com erro')
if (n489 && n488 && n490) {
  check(n489.number === 489 && n489.grossValue === 149, 'nota 489: número 489, R$ 149')
  check(n488.number === 488 && n488.grossValue === 149, 'nota 488: número 488, R$ 149')
  check(n490.number === 490 && n490.grossValue === 3036, 'nota 490: número 490, R$ 3.036')
  check(n489.netValue === 149 && n490.netValue === 3036, 'valores líquidos corretos')
  check(!n489.issRetained, 'IssRetido=2 → ISS não retido')
  check(
    n489.tomador.nome === 'LAR DE CRIANCAS SARA E BURTON DAVIS' &&
      n489.tomador.doc === '04366445000302',
    'tomador 489: Lar de Crianças Sara e Burton Davis, CNPJ ...302',
  )
  check(n488.tomador.doc === '04366445000140', 'tomador 488: CNPJ ...140')
  check(n489.accessKey.length === 44, `chave 489 com 44 dígitos (${n489.accessKey.length})`)
  check(
    n489.competence === '2026-01-20',
    `competência "2026-01-20-03:00" → 2026-01-20 (${n489.competence})`,
  )
  check(n489.issuedAt === '2026-01-20T12:00:00.000Z', 'emissão ISO com timezone → data')
  check(
    n489.prestador?.cnpj === '18991065000101' && n489.prestador?.inscricaoMunicipal === '287688',
    'prestador: CNPJ 18991065000101 / IM 287688',
  )
  check(n489.serviceCode === '1702', 'ItemListaServico 1702')
  check(n489.verificationCode === 'AAAA-BBBB', 'código de verificação')
  check(n489.tomador.cidade === 'Fortaleza' && n489.tomador.uf === 'CE', 'endereço: cidade/UF')
  check(
    n489.tomador.logradouro === 'Rua das Flores' && n489.tomador.numero === '100',
    'endereço: logradouro/número (tag Endereco aninhada)',
  )
  check(n489.tomador.email === 'contato@lar.org.br', 'contato: e-mail')
}

const single = parseNfseXml(notaUnica)
check(
  single.number === 777 && single.grossValue === 500 && single.tomador.doc === '11122233000181',
  'nota única ABRASF (ConsultarNfseResposta) segue parseando',
)

const nacRes = parseNfseXmlBatch(nacional)
check(nacRes.length === 1, `Padrão Nacional: 1 nota (retornou ${nacRes.length})`)
const nac = nacRes[0]
if (nac?.data) {
  const d = nac.data
  check(d.number === 15, `nNFSe 15 (${d.number})`)
  check(d.grossValue === 370.2, `bruto vServ 370.20 (${d.grossValue})`)
  check(d.netValue === 370.2, `líquido vLiq 370.20 (${d.netValue})`)
  check(!d.issRetained, 'tpRetISSQN=1 → ISS não retido')
  check(d.competence === '2026-11-05', `competência nov/2026 (${d.competence})`)
  check(d.issuedAt === '2026-11-05T12:00:00.000Z', `emissão dhProc (${d.issuedAt})`)
  check(
    d.accessKey === '35261118991065000101000000000100000000000000000000' &&
      d.accessKey.length === 50,
    `chave de acesso 50 dígitos (${d.accessKey.length})`,
  )
  check(
    d.tomador.nome === 'J.V. INDUSTRIA E COMERCIO LTDA' && d.tomador.doc === '04366445000302',
    'tomador Padrão Nacional: nome + CNPJ',
  )
  check(d.tomador.cidade === 'Fortaleza' && d.tomador.uf === 'CE', 'endereço via end/endNac')
  check(d.serviceCode === '1702', 'cTribNac 1702')
  check(d.serviceDescription === 'Mensalidade sistema nov/2026', 'xDescServ')
} else {
  check(false, `Padrão Nacional parseou: ${nac?.error ?? 'sem resultado'}`)
}

// Sniff de conteúdo do zip: arquivo SEM extensão .xml (caso Conta Azul).
check(looksLikeXml(nacional), 'sniff: XML Padrão Nacional reconhecido pelo conteúdo')
check(looksLikeXml('  <?xml version="1.0"?><NFSe/>'), 'sniff: com BOM/espaços e declaração')
check(
  looksLikeXml('<HTML><BODY>nao</BODY></HTML>'.toLowerCase().toUpperCase()),
  'sniff: texto que abre tag entra (erro fica por linha no parser)',
)
check(!looksLikeXml('%PDF-1.7 binary junk'), 'sniff: PDF não entra como XML')

if (fails === 0) console.log('\nTODOS OS CHECKS PASSARAM')
else console.log(`\n${fails} check(s) falharam`)
