/**
 * Self-test do parser de NFS-e — NÃO é importado pelo app (o build o ignora;
 * o tsc apenas o checa). Reproduz o XML de LOTE exportado da Sefin Fortaleza
 * (raiz <NFSES>, namespace default GINFES, notas embrulhadas em
 * <ns2:Nfse><Nfse><InfNfse>) com as notas 489/488/490 do caso real, e uma
 * nota única ABRASF para garantir que o formato antigo segue funcionando.
 *
 * Rodar sem instalar nada:
 *   pnpm dlx tsx src/lib/nfse-xml-parser.selftest.ts
 */
import { parseNfseXml, parseNfseXmlBatch } from './nfse-xml-parser'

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
        <Servicos>
          <Servico>
            <Valores><ValorServicos>99999</ValorServicos></Valores>
          </Servico>
        </Servicos>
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

if (fails === 0) console.log('\nTODOS OS CHECKS PASSARAM')
else console.log(`\n${fails} check(s) falharam`)
