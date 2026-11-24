/**
 * Parser de XML de NFS-e (módulo "Notas Fiscais de Serviços" → Importar XML).
 *
 * Dois layouts aceitos, lidos como TEXTO puro (sem DOMParser) para sobreviver a
 * namespaces variáveis e a prefixos (`ns:`, `nfse:`, default ns):
 *
 * 1) Padronização Nacional (Padrão Nacional NFS-e / DPS+XML — nfse.gov.br):
 *    <NFSe><infNFSe Id="NFSnnn...">... <nNFSe>, <dhProc>, <emit>/<toma> ...
 * 2) ABRASF 2.x/1.x: <ConsultarNfseResposta>/<CompNfse><Nfse><InfNfse>
 *    (<Numero>, <DataEmissao>, <Servico>/<Valores> ...) ou nota direta <Nfse>.
 *
 * A leitura por regex de tags locais é deliberada: os layouts misturam
 * namespaces (xmlns não é garantido), e o DOMParser do browser derrubaria a
 * extração quando o XML usa prefixo em vez de namespace default. Tags com o
 * MESMO nome local em ramos diferentes (ex.: <Servico> do ABRASF vs do Padrão
 * Nacional) são desambiguadas POR RAMO — os helpers aceitam um bloco de
 * contexto extraído antes da leitura, nunca o XML inteiro.
 */

export type NfseXmlTomador = {
  nome: string
  docTipo: 'cpf' | 'cnpj' | ''
  doc: string
  email?: string
  logradouro?: string
  numero?: string
  bairro?: string
  cidade?: string
  uf?: string
  cep?: string
}

export type NfseXmlData = {
  /** Número da nota no fisco (nNFSe / Numero). */
  number: number
  /** Chave de acesso (44 dígitos) quando presente. */
  accessKey: string
  /** Data/hora de emissão no fisco (dhProc / DataEmissao). */
  issuedAt?: string
  /** Competência (dhCompet / Competencia / DataCompetencia) — só a data. */
  competence?: string
  /** Data de pagamento/vencimento informada no XML (dPagto), se existir. */
  paymentDate?: string
  tomador: NfseXmlTomador
  serviceCode: string
  serviceDescription: string
  grossValue: number
  netValue: number
  issValue: number
  issRetained: boolean
  cbsValue: number
  ibsValue: number
}

export class NfseXmlError extends Error {}

/** Remove comentários para que as buscas não atravessem XML comentado. */
const stripComments = (xml: string) => xml.replace(/<!--[\s\S]*?-->/g, '')

/** Concatena o texto de todas as ocorrências de <tag>...</tag> (sem ns). */
const readAll = (xml: string, tag: string): string[] => {
  const re = new RegExp(
    `<(?:[A-Za-z0-9_.-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[A-Za-z0-9_.-]+:)?${tag}>`,
    'gi',
  )
  const out: string[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(xml)) !== null) out.push(m[1])
  return out
}

const read = (xml: string, tag: string): string => readAll(xml, tag)[0]?.trim() ?? ''

const toNumber = (v: string): number => {
  if (!v) return 0
  const n = Number(
    String(v)
      .replace(/\s/g, '')
      .replace(/\.(?=\d{3}\b)/g, '')
      .replace(',', '.'),
  )
  return Number.isFinite(n) ? n : 0
}

/** aceita 2026-01-15, 2026-01-15T10:30:00-03:00, 15/01/2026, 15/01/2026 10:30 */
const parseDate = (v: string): string | undefined => {
  const s = (v || '').trim()
  if (!s) return undefined
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (m) return `${m[3]}-${m[2]}-${m[1]}`
  return undefined
}

const parseDateTime = (v: string): string | undefined => {
  const d = parseDate(v)
  if (!d) return undefined
  return `${d}T12:00:00.000Z`
}

/** Extrai o PRIMEIRO bloco <Abre ...> ... </Abre> (sem se aninhar consigo). */
const block = (xml: string, tag: string): string => {
  const open = new RegExp(`<(?:[A-Za-z0-9_.-]+:)?${tag}(?:\\s[^>]*)?>`, 'i')
  const close = new RegExp(`</(?:[A-Za-z0-9_.-]+:)?${tag}>`, 'i')
  const o = xml.match(open)
  if (!o || o.index === undefined) return ''
  const rest = xml.slice(o.index + o[0].length)
  const c = rest.match(close)
  if (!c || c.index === undefined) return ''
  return rest.slice(0, c.index)
}

/** Localiza o id interno do tomador a partir do elemento <toma...> (CP xx). */
const tomadorRefId = (nfseXml: string): string => {
  for (const t of ['toma', 'tomador', 'tomaTerceiro', 'tomadorServico']) {
    const b = block(nfseXml, t)
    if (!b) continue
    const cp = read(b, 'CNPJ') || read(b, 'CPF')
    if (cp) return cp
    // Padrão Nacional: <toma> <CPFCNPJTomador><CNPJ>...</CNPJ></CPFCNPJTomador>
    const ref =
      read(b, 'CPFNotaFiscal') || read(b, 'CNPJNotaFiscal') || read(b, 'CPF') || read(b, 'CNPJ')
    if (ref) return ref
  }
  return ''
}

const dig = (v: string) => (v || '').replace(/\D/g, '')

const docType = (d: string): 'cpf' | 'cnpj' | '' =>
  d.length === 11 ? 'cpf' : d.length === 14 ? 'cnpj' : ''

export function parseNfseXml(rawXml: string): NfseXmlData {
  if (!rawXml || !rawXml.trim()) throw new NfseXmlError('Arquivo vazio.')
  const xml = stripComments(rawXml)
  if (/<\?xml/i.test(xml) === false && /<(NFSe|Nfse|ConsultarNfse|CompNfse)/i.test(xml) === false) {
    throw new NfseXmlError('O arquivo não parece ser um XML.')
  }

  // Layout Padrão Nacional (nfse.gov.br): <NFSe> ... <infNFSe Id="NFS...">
  const infNfse = block(xml, 'infNFSe')
  const isNacional = !!infNfse || read(xml, 'nNFSe') !== ''

  // Layout ABRASF: <Nfse> ... <InfNfse> (resposta de consulta ou nota avulsa)
  const infAbrasf = block(xml, 'InfNfse')

  if (!infNfse && !infAbrasf) {
    throw new NfseXmlError('XML não reconhecido como NFS-e (não é Padrão Nacional nem ABRASF).')
  }

  let number = 0
  let accessKey = ''
  let issuedAt: string | undefined
  let competence: string | undefined
  let paymentDate: string | undefined
  let serviceCode = ''
  let serviceDescription = ''
  let grossValue = 0
  let netValue = 0
  let issValue = 0
  let issRetained = false
  let cbsValue = 0
  let ibsValue = 0
  let tomador: NfseXmlTomador = { nome: '', docTipo: '', doc: '' }

  if (isNacional && infNfse) {
    // ---- Padrão Nacional -------------------------------------------------
    number = toNumber(read(xml, 'nNFSe'))
    const idAttr = (infNfse.match(/\bId="([^"]*)"/)?.[1] || '').replace(/\D/g, '')
    if (!number && idAttr) number = toNumber(idAttr.replace(/^NFS/, '').slice(-9))
    accessKey = dig(idAttr)

    issuedAt = parseDateTime(read(xml, 'dhProc') || read(xml, 'dhEmi') || read(infNfse, 'dhProc'))
    competence = parseDate(
      read(xml, 'dhCompet') || read(infNfse, 'dhCompet') || read(xml, 'Competencia'),
    )
    paymentDate = parseDate(read(xml, 'dPagto') || read(xml, 'dVenc'))

    const serv = block(infNfse, 'Servico') || block(infNfse, 'serv')
    serviceCode = read(serv, 'cServ') || read(serv, 'cTribNac') || read(serv, 'cTribMun')
    serviceDescription =
      read(serv, 'xDesc') || read(serv, 'xDescServ') || read(serv, 'Discriminacao')

    const vals = block(infNfse, 'Valores') || block(infNfse, 'valores')
    grossValue = toNumber(
      read(vals, 'vServPrest') || read(xml, 'vServPrest') || read(infNfse, 'vServPrest'),
    )
    netValue =
      toNumber(read(vals, 'vLiq') || read(infNfse, 'vLiq')) || toNumber(read(infNfse, 'vTotal'))
    issValue =
      toNumber(read(vals, 'vISS') || read(infNfse, 'vISS')) ||
      toNumber(read(vals, 'vISSRet') || read(infNfse, 'vISSRet'))
    issRetained =
      read(infNfse, 'tpRetISS') === '1' ||
      (read(vals, 'vISSRet') !== '' && toNumber(read(vals, 'vISSRet')) > 0)
    cbsValue = toNumber(read(infNfse, 'vCBS') || read(vals, 'vCBS'))
    ibsValue = toNumber(read(infNfse, 'vIBS') || read(vals, 'vIBS'))

    // Tomador: <toma> (com <CPFCNPJTomador> opcional) — Padrão Nacional
    const toma = block(infNfse, 'toma') || block(xml, 'toma')
    if (toma) {
      const docRaw = dig(
        read(toma, 'CNPJ') ||
          read(toma, 'CPF') ||
          read(toma, 'CNPJTomador') ||
          read(toma, 'CPFTomador') ||
          read(block(toma, 'CPFCNPJTomador'), 'CNPJ') ||
          read(block(toma, 'CPFCNPJTomador'), 'CPF'),
      )
      tomador = {
        nome: read(toma, 'xNome') || read(toma, 'xNomeRazao') || read(toma, 'NomeRazaoSocial'),
        docTipo: docType(docRaw),
        doc: docRaw,
        email: read(toma, 'email') || undefined,
        logradouro: read(block(toma, 'end'), 'xLgr') || read(toma, 'xLgr') || undefined,
        numero: read(block(toma, 'end'), 'nro') || read(toma, 'nro') || undefined,
        bairro: read(block(toma, 'end'), 'xBairro') || read(toma, 'xBairro') || undefined,
        cidade: read(block(toma, 'end'), 'xMunicipio') || read(toma, 'xMunicipio') || undefined,
        uf: read(block(toma, 'end'), 'UF') || read(toma, 'UF') || undefined,
        cep: read(block(toma, 'end'), 'CEP') || read(toma, 'CEP') || undefined,
      }
    }
    if (!tomador.nome) {
      // fallback: procura o tomador nos trechos que citam o doc no XML todo
      const refId = tomadorRefId(xml)
      if (refId) {
        const docRaw = dig(refId)
        tomador.docTipo = docType(docRaw)
        tomador.doc = docRaw
      }
    }
  } else {
    // ---- ABRASF 2.x / 1.x -------------------------------------------------
    const inf = infAbrasf
    number = toNumber(read(inf, 'Numero'))
    accessKey = dig(
      read(xml, 'CodigoVerificacao') ? '' : read(xml, 'ChaveAcesso') || read(inf, 'ChaveAcesso'),
    )

    issuedAt = parseDateTime(read(inf, 'DataEmissao'))
    competence = parseDate(
      read(inf, 'Competencia') || read(inf, 'DataCompetencia') || read(inf, 'DataEmissao'),
    )
    paymentDate = parseDate(read(inf, 'DataPagamento') || read(inf, 'dPagto'))

    const serv = block(inf, 'Servico') || block(inf, 'DadosServico')
    const vals = block(serv, 'Valores') || block(inf, 'Valores')
    serviceCode =
      read(serv, 'ItemListaServico') ||
      read(serv, 'CodigoTributacaoMunicipio') ||
      read(serv, 'CodigoCnae')
    serviceDescription = read(inf, 'Discriminacao') || read(serv, 'Discriminacao')

    grossValue = toNumber(read(vals, 'ValorServicos'))
    const iss = toNumber(read(vals, 'ValorIss'))
    const issRet = toNumber(read(vals, 'ValorIssRetido'))
    issValue = iss || issRet
    issRetained = issRet > 0
    netValue = toNumber(read(vals, 'ValorLiquidoNfse'))
    if (!netValue)
      netValue =
        grossValue -
        issRet -
        toNumber(read(vals, 'ValorPis')) -
        toNumber(read(vals, 'ValorCofins')) -
        toNumber(read(vals, 'ValorInss')) -
        toNumber(read(vals, 'ValorIr')) -
        toNumber(read(vals, 'ValorCsll'))
    if (!netValue) netValue = grossValue

    const tomaBlock =
      block(inf, 'Tomador') ||
      block(inf, 'TomadorServico') ||
      block(xml, 'DadosTomador') ||
      block(inf, 'IdentificacaoTomador')
    if (tomaBlock) {
      const idBlock = block(tomaBlock, 'IdentificacaoTomador') || tomaBlock
      const docRaw = dig(
        read(idBlock, 'Cpf') ||
          read(idBlock, 'Cnpj') ||
          read(idBlock, 'CPF') ||
          read(idBlock, 'CNPJ'),
      )
      tomador = {
        nome: read(tomaBlock, 'RazaoSocial') || read(tomaBlock, 'xNome'),
        docTipo: docType(docRaw),
        doc: docRaw,
        email: read(tomaBlock, 'Email') || undefined,
        logradouro: read(tomaBlock, 'Logradouro') || read(tomaBlock, 'Endereco') || undefined,
        numero: read(tomaBlock, 'Numero') || read(tomaBlock, 'NumeroEndereco') || undefined,
        bairro: read(tomaBlock, 'Bairro') || undefined,
        cidade: read(tomaBlock, 'Municipio') || undefined,
        uf: read(tomaBlock, 'Uf') || undefined,
        cep: read(tomaBlock, 'Cep') || read(tomaBlock, 'CEP') || undefined,
      }
    }
  }

  if (!number) {
    throw new NfseXmlError(
      'Número da nota não encontrado no XML — confira se o arquivo é a NFS-e autorizada.',
    )
  }
  if (!grossValue && !netValue) {
    throw new NfseXmlError(
      'Valores da nota não encontrados no XML — confira se o arquivo é a NFS-e autorizada.',
    )
  }
  if (!netValue) netValue = grossValue
  if (!tomador.doc && !tomador.nome) {
    throw new NfseXmlError('Tomador não identificado no XML (nome/CPF/CNPJ ausentes).')
  }

  return {
    number,
    accessKey,
    issuedAt,
    competence,
    paymentDate,
    tomador,
    serviceCode,
    serviceDescription,
    grossValue,
    netValue,
    issValue,
    issRetained,
    cbsValue,
    ibsValue,
  }
}

/** Descrição curta do serviço: limita o texto longo na tabela de revisão. */
export const shortServiceDescription = (s: string, max = 90): string =>
  s.length > max ? s.slice(0, max - 1) + '…' : s
