/**
 * Parser de XML de NFS-e (módulo "Notas Fiscais de Serviços" → Importar XML).
 *
 * Três formatos aceitos, lidos como TEXTO puro (sem DOMParser) para sobreviver
 * a namespaces variáveis e a prefixos (`ns:`, `ns2:`, default ns):
 *
 * 1) Padrão Nacional (NFS-e Nacional / ENCAT — nfse.gov.br; é o layout do
 *    export do Conta Azul sob a nova regra): <NFSe><infNFSe Id="NFS" + chave
 *    de 50 dígitos> com <nNFSe> (número da nota), <dhProc>/<dEmi> (emissão),
 *    <dCompet> (competência), tomador em <toma> (xNome, CPF/CNPJ, endereço
 *    sob <end> — xLgr/nro/xBairro e <endNac><xMunicipio>/<CEP>), serviço em
 *    <serv><cServ><cTribNac>/<xDescServ> e valores em <valores>: bruto em
 *    <vServPrest><vServ>, líquido em <vLiq>, ISS em <vISSQN>/<vISSRet> e
 *    retenção em <trib><tribMun><tpRetISSQN> (2 = retido; 1 = não retido).
 * 2) ABRASF 2.x/1.x — nota única: <ConsultarNfseResposta>/<CompNfse><Nfse>
 *    <InfNfse> (<Numero>, <DataEmissao>, <Servico>/<Valores> ...) ou nota
 *    direta <Nfse>.
 * 3) LOTE (ex.: export da Sefin Fortaleza — layout GINFES/ABRASF): tag raiz
 *    <NFSES> com N notas, cada uma embrulhada em camadas:
 *    <ns2:Nfse><Nfse><InfNfse Id="...">...</InfNfse></Nfse></ns2:Nfse>.
 *    O parser localiza TODOS os blocos InfNfse/infNFSe do documento (qualquer
 *    profundidade, com ou sem prefixo de namespace) e retorna UMA NOTA POR
 *    BLOCO — parseNfseXmlBatch. parseNfseXml segue existindo como wrapper de
 *    compatibilidade (primeira nota do arquivo).
 *
 * A leitura por regex de tags locais é deliberada: os layouts misturam
 * namespaces (xmlns não é garantido), e o DOMParser do browser derrubaria a
 * extração quando o XML usa prefixo em vez de namespace default. Tags com o
 * MESMO nome local em ramos diferentes (ex.: <Servico> do ABRASF vs do Padrão
 * Nacional) são desambiguadas POR RAMO — os helpers aceitam um bloco de
 * contexto extraído antes da leitura, nunca o XML inteiro.
 *
 * ATENÇÃO ao caso: os blocos estruturais são detectados com regex CASE-
 * SENSITIVE (InfNfse ≠ infNFSe — são schemas diferentes); só as leituras de
 * campos usam 'i', para tolerar variações de caixa entre prefeituras.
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
  /** Chave de acesso (44 dígitos no ABRASF; 50 no Padrão Nacional). */
  accessKey: string
  /** Data/hora de emissão no fisco (dhProc / DataEmissao). */
  issuedAt?: string
  /** Competência (dCompet / dhCompet / Competencia) — só a data. */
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
  /** Código de verificação do fisco (CodigoVerificacao), quando presente. */
  verificationCode?: string
  /** Prestador identificado no XML (CNPJ/Inscrição Municipal), se presente. */
  prestador?: { cnpj: string; inscricaoMunicipal: string }
}

export type NfseXmlParseResult = { data?: NfseXmlData; error?: string }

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
      // Padrão Nacional: grupos como <vServPrest><vServ>370.00</vServ></vServPrest>
      // podem chegar aqui como bloco — as tags somem antes de converter o número.
      .replace(/<[^>]+>/g, '')
      .replace(/\s/g, '')
      .replace(/\.(?=\d{3}\b)/g, '')
      .replace(',', '.'),
  )
  return Number.isFinite(n) ? n : 0
}

/** Texto puro de um bloco que pode ter vindo com tags de sub-elementos. */
const tagText = (v: string): string =>
  (v || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** aceita 2026-01-15, 2026-01-15T10:30:00-03:00, 2026-01-20-03:00, 15/01/2026 */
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

type InfBlock = {
  kind: 'nacional' | 'abrasf'
  openIndex: number
  contentStart: number
  end: number
}

/**
 * Encontra TODOS os blocos <tag>...</tag> (qualquer profundidade, com ou sem
 * prefixo de namespace), com aninhamento de mesmo nome tratado por pilha.
 * Case-sensitive de propósito: InfNfse (ABRASF) e infNFSe (Padrão Nacional)
 * são tags distintas e não podem se confundir.
 */
const extractBlocks = (
  xml: string,
  tag: string,
): Array<{ openIndex: number; contentStart: number; end: number }> => {
  const re = new RegExp(`<(/?)(?:[A-Za-z0-9_.-]+:)?${tag}(?=[\\s/>])(?:\\s[^>]*)?>`, 'g')
  const stack: number[] = []
  const out: Array<{ openIndex: number; contentStart: number; end: number }> = []
  let m: RegExpExecArray | null
  while ((m = re.exec(xml)) !== null) {
    if (m[1] === '/') {
      const start = stack.pop()
      if (start !== undefined) out.push({ openIndex: m.index, contentStart: start, end: m.index })
    } else {
      if (m[0].endsWith('/>')) continue
      stack.push(m.index + m[0].length)
    }
  }
  return out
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

/** Endereço do tomador ABRASF: <Endereco><Endereco>rua</Endereco><Numero>... */
const tomadorLogradouro = (tomaBlock: string): string => {
  const raw = read(tomaBlock, 'Logradouro') || read(tomaBlock, 'Endereco') || ''
  if (raw.includes('<')) {
    return read(raw, 'Endereco') || read(raw, 'Logradouro') || raw.replace(/<[^>]+>/g, ' ').trim()
  }
  return raw
}

// ---------------------------------------------------------------------------
// ABRASF 2.x / 1.x (também é o layout do lote GINFES/Sefin Fortaleza)
// ---------------------------------------------------------------------------
const parseAbrasfNote = (region: string, inf: string): NfseXmlData => {
  const number = toNumber(read(inf, 'Numero'))

  // Código de verificação + chave de acesso (Fortaleza traz ChaveAcesso de 44
  // dígitos; pode morar dentro do InfNfse ou no embrulho <Nfse> da nota).
  const verificationCode = read(inf, 'CodigoVerificacao') || read(region, 'CodigoVerificacao')
  const chave = dig(read(inf, 'ChaveAcesso'))
  const idAttr = inf.match(/\bId="([^"]*)"/)?.[1] || ''
  const accessKey =
    chave.length >= 20
      ? chave
      : dig(idAttr).length === 44
        ? dig(idAttr)
        : chave || dig(read(region, 'ChaveAcesso'))

  const issuedAt = parseDateTime(read(inf, 'DataEmissao'))
  const competence = parseDate(
    read(inf, 'Competencia') || read(inf, 'DataCompetencia') || read(inf, 'DataEmissao'),
  )
  const paymentDate = parseDate(read(inf, 'DataPagamento') || read(inf, 'dPagto'))

  const serv = block(inf, 'Servico') || block(inf, 'DadosServico')
  const vals = block(serv, 'Valores') || block(inf, 'Valores')
  const serviceCode =
    read(serv, 'ItemListaServico') ||
    read(serv, 'CodigoTributacaoMunicipio') ||
    read(serv, 'CodigoCnae')
  const serviceDescription = read(inf, 'Discriminacao') || read(serv, 'Discriminacao')

  const grossValue = toNumber(read(vals, 'ValorServicos'))
  const iss = toNumber(read(vals, 'ValorIss'))
  const issRet = toNumber(read(vals, 'ValorIssRetido'))
  const issValue = iss || issRet
  // IssRetido: 1 = retido na fonte, 2 = não retido (padrão GINFES/ABRASF).
  const issRetained = issRet > 0 || read(vals, 'IssRetido') === '1'
  let netValue = toNumber(read(vals, 'ValorLiquidoNfse'))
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

  // Prestador (CNPJ/IM) — vai para o dps_payload da nota como rastreio.
  const prestBlock = block(inf, 'PrestadorServico') || block(inf, 'DadosPrestador')
  const prestador = prestBlock
    ? {
        cnpj: dig(read(prestBlock, 'Cnpj') || read(prestBlock, 'CNPJ')),
        inscricaoMunicipal: read(prestBlock, 'InscricaoMunicipal'),
      }
    : undefined

  let tomador: NfseXmlTomador = { nome: '', docTipo: '', doc: '' }
  const tomaBlock =
    block(inf, 'Tomador') ||
    block(inf, 'TomadorServico') ||
    block(region, 'DadosTomador') ||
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
      logradouro: tomadorLogradouro(tomaBlock) || undefined,
      numero: read(tomaBlock, 'NumeroEndereco') || read(tomaBlock, 'Numero') || undefined,
      bairro: read(tomaBlock, 'Bairro') || undefined,
      cidade:
        read(tomaBlock, 'Municipio') ||
        read(tomaBlock, 'NomeCidade') ||
        read(tomaBlock, 'xMunicipio') ||
        undefined,
      uf: read(tomaBlock, 'Uf') || undefined,
      cep: read(tomaBlock, 'Cep') || read(tomaBlock, 'CEP') || undefined,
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
    cbsValue: 0,
    ibsValue: 0,
    verificationCode: verificationCode || undefined,
    prestador:
      prestador && (prestador.cnpj || prestador.inscricaoMunicipal) ? prestador : undefined,
  }
}

// ---------------------------------------------------------------------------
// Padrão Nacional (nfse.gov.br / NFS-e Nacional — layout do export Conta Azul)
// ---------------------------------------------------------------------------
const parseNacionalNote = (region: string, inf: string): NfseXmlData => {
  let number = toNumber(read(region, 'nNFSe'))
  const idAttr = inf.match(/\bId="([^"]*)"/)?.[1] || ''
  const idDigits = idAttr.replace(/\D/g, '')
  if (!number && idDigits) number = toNumber(idDigits.replace(/^NFS/, '').slice(-9))
  // Chave de acesso do Padrão Nacional tem 50 dígitos (Id = "NFS" + chave).
  const accessKey = dig(idAttr) || dig(read(inf, 'ChaveAcesso') || read(region, 'chNFSe'))

  const issuedAt = parseDateTime(
    read(region, 'dhProc') || read(region, 'dhEmi') || read(inf, 'dhProc'),
  )
  const competence = parseDate(
    read(region, 'dCompet') ||
      read(inf, 'dCompet') ||
      read(region, 'dhCompet') ||
      read(inf, 'dhCompet') ||
      read(region, 'Competencia'),
  )
  const paymentDate = parseDate(read(region, 'dPagto') || read(region, 'dVenc'))

  const serv = block(inf, 'Servico') || block(inf, 'serv')
  // <cServ> é GRUPO no Padrão Nacional (<cServ><cTribNac>..</cTribNac>
  // <xDescServ>..</xDescServ></cServ>) — ler as folhas dentro dele.
  const cServ = block(serv, 'cServ') || serv
  const serviceCode = tagText(
    read(cServ, 'cTribNac') || read(cServ, 'cTribMun') || read(serv, 'cServ'),
  )
  const serviceDescription =
    tagText(read(cServ, 'xDescServ') || read(serv, 'xDescServ') || read(serv, 'xDesc')) ||
    read(serv, 'Discriminacao')

  const vals = block(inf, 'Valores') || block(inf, 'valores')
  // Bruto: <valores><vServPrest><vServ>...</vServ></vServPrest> (grupo).
  const servPrest = block(vals, 'vServPrest') || block(inf, 'vServPrest')
  const grossValue = toNumber(
    read(servPrest, 'vServ') || read(vals, 'vServPrest') || read(region, 'vServPrest'),
  )
  // Líquido: <vLiq> direto em <valores>; fallback = bruto - total retido.
  let netValue = toNumber(read(vals, 'vLiq') || read(inf, 'vLiq'))
  if (!netValue) {
    const totalRet = toNumber(read(vals, 'vTotalRet') || read(inf, 'vTotalRet'))
    netValue = totalRet > 0 ? grossValue - totalRet : grossValue
  }
  const issValue =
    toNumber(
      read(vals, 'vISSQN') || read(vals, 'vISS') || read(inf, 'vISSQN') || read(inf, 'vISS'),
    ) || toNumber(read(vals, 'vISSRet') || read(inf, 'vISSRet'))
  // tpRetISSQN no Padrão Nacional: 1 = NÃO retido, 2 = retido (o oposto do
  // IssRetido do ABRASF, onde 1 = retido).
  const tribMun = block(vals, 'tribMun') || block(inf, 'tribMun')
  const tpRetIss =
    read(tribMun, 'tpRetISSQN') || read(tribMun, 'tpRetISS') || read(inf, 'tpRetISSQN')
  const issRetained =
    tpRetIss === '2' ||
    (read(vals, 'vISSRet') !== '' && toNumber(read(vals, 'vISSRet')) > 0) ||
    (read(inf, 'vISSRet') !== '' && toNumber(read(inf, 'vISSRet')) > 0)
  const cbsValue = toNumber(read(inf, 'vCBS') || read(vals, 'vCBS'))
  const ibsValue = toNumber(read(inf, 'vIBS') || read(vals, 'vIBS'))

  let tomador: NfseXmlTomador = { nome: '', docTipo: '', doc: '' }
  // Tomador: <toma> (com <CPFCNPJTomador> opcional) — Padrão Nacional
  const toma = block(inf, 'toma') || block(region, 'toma')
  if (toma) {
    const end = block(toma, 'end')
    const endNac = block(end, 'endNac')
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
      logradouro: tagText(read(end, 'xLgr')) || read(toma, 'xLgr') || undefined,
      numero: read(end, 'nro') || read(toma, 'nro') || undefined,
      bairro: read(end, 'xBairro') || read(toma, 'xBairro') || undefined,
      cidade:
        read(endNac, 'xMunicipio') ||
        read(end, 'xMunicipio') ||
        read(toma, 'xMunicipio') ||
        undefined,
      uf: read(endNac, 'UF') || read(end, 'UF') || read(toma, 'UF') || undefined,
      cep: read(endNac, 'CEP') || read(end, 'CEP') || read(toma, 'CEP') || undefined,
    }
  }
  if (!tomador.nome) {
    // fallback: procura o tomador nos trechos que citam o doc no XML da nota
    const refId = tomadorRefId(region)
    if (refId) {
      const docRaw = dig(refId)
      tomador.docTipo = docType(docRaw)
      tomador.doc = docRaw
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

/**
 * Lê UM ARQUIVO (nota única OU lote) e devolve um resultado por nota
 * encontrada. Lote Sefin Fortaleza: raiz <NFSES> com N <InfNfse> embrulhados
 * em <ns2:Nfse><Nfse>. Erros de validação ficam por nota — uma nota ruim não
 * derruba as outras do lote.
 */
export function parseNfseXmlBatch(rawXml: string): NfseXmlParseResult[] {
  if (!rawXml || !rawXml.trim()) return [{ error: 'Arquivo vazio.' }]
  const xml = stripComments(rawXml)
  if (
    !/<\?xml/i.test(xml) &&
    !/<(NFSES|NFSe|Nfse|ConsultarNfse|CompNfse|InfNfse|infNFSe)[\s>]/i.test(xml)
  ) {
    return [{ error: 'O arquivo não parece ser um XML.' }]
  }

  const blocks: InfBlock[] = [
    ...extractBlocks(xml, 'infNFSe').map((b) => ({ ...b, kind: 'nacional' as const })),
    ...extractBlocks(xml, 'InfNfse').map((b) => ({ ...b, kind: 'abrasf' as const })),
  ].sort((a, b) => a.openIndex - b.openIndex)

  if (blocks.length === 0) {
    // Padrão Nacional sem bloco infNFSe reconhecível: tenta o documento todo.
    if (read(xml, 'nNFSe') !== '') {
      try {
        return [{ data: parseNacionalNote(xml, xml) }]
      } catch (err: any) {
        return [{ error: err?.message || 'XML não reconhecido como NFS-e.' }]
      }
    }
    return [{ error: 'XML não reconhecido como NFS-e (não é Padrão Nacional nem ABRASF).' }]
  }

  const single = blocks.length === 1
  return blocks.map((b, i) => {
    const inf = xml.slice(b.contentStart, b.end)
    const regionStart = single || i === 0 ? 0 : blocks[i - 1].end
    const regionEnd = single || i === blocks.length - 1 ? xml.length : blocks[i + 1].openIndex
    const region = xml.slice(regionStart, regionEnd)
    // Cauda da própria nota (embrulho <Nfse> após o InfNfse) — é onde pode
    // morar a ChaveAcesso fora do InfNfse; começa no openIndex para não pegar
    // resíduo da nota anterior do lote.
    const noteTail = single ? region : xml.slice(b.openIndex, regionEnd)
    try {
      const data =
        b.kind === 'nacional' ? parseNacionalNote(region, inf) : parseAbrasfNote(noteTail, inf)
      return { data }
    } catch (err: any) {
      return { error: err?.message || 'Falha ao interpretar uma das notas do XML.' }
    }
  })
}

/** Compatibilidade: primeira nota de parseNfseXmlBatch (arquivo de nota única). */
export function parseNfseXml(rawXml: string): NfseXmlData {
  const results = parseNfseXmlBatch(rawXml)
  const first = results[0]
  if (!first?.data) throw new NfseXmlError(first?.error || 'XML não reconhecido como NFS-e.')
  return first.data
}

/** Descrição curta do serviço: limita o texto longo na tabela de revisão. */
export const shortServiceDescription = (s: string, max = 90): string =>
  s.length > max ? s.slice(0, max - 1) + '…' : s
