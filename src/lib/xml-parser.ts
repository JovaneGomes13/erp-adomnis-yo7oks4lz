export interface ParsedXML {
  nfeKey: string
  invoiceNumber: string
  issueDate: string
  emitente: {
    cnpj: string
    nome: string
    email?: string
    contato?: string
    fone?: string
    cep?: string
    logradouro?: string
    numero?: string
    complemento?: string
    bairro?: string
    municipio?: string
    uf?: string
  }
  produtos: {
    cProd: string
    xProd: string
    ncm: string
    uCom: string
    qCom: number
    vUnCom: number
    vProd: number
  }[]
  cobranca: {
    nDup: string
    dVenc: string
    vDup: number
  }[]
  totalNF: number
}

export function parseNFeXML(xmlString: string): ParsedXML | null {
  const parser = new DOMParser()
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml')

  const infNFe = xmlDoc.getElementsByTagName('infNFe')[0]
  if (!infNFe) return null

  const nfeKey = infNFe.getAttribute('Id')?.replace('NFe', '') || ''

  const ide = infNFe.getElementsByTagName('ide')[0]
  const invoiceNumber = ide?.getElementsByTagName('nNF')[0]?.textContent || ''
  const issueDate = ide?.getElementsByTagName('dhEmi')[0]?.textContent || new Date().toISOString()

  const emit = infNFe.getElementsByTagName('emit')[0]
  let cnpj = emit?.getElementsByTagName('CNPJ')[0]?.textContent || ''
  if (!cnpj) cnpj = emit?.getElementsByTagName('CPF')[0]?.textContent || ''
  const nome = emit?.getElementsByTagName('xNome')[0]?.textContent || ''
  // Contato/e-mail do emitente: NÃO existem no layout padrão da NFe, mas alguns
  // emissores incluem tags extras dentro de <emit> — preenche só se existirem.
  const emitEmail =
    emit?.getElementsByTagName('email')[0]?.textContent ||
    emit?.getElementsByTagName('xEmail')[0]?.textContent ||
    ''
  const emitContato =
    emit?.getElementsByTagName('xContato')[0]?.textContent ||
    emit?.getElementsByTagName('contato')[0]?.textContent ||
    ''

  const enderEmit = emit?.getElementsByTagName('enderEmit')[0]
  const logradouro = enderEmit?.getElementsByTagName('xLgr')[0]?.textContent || ''
  const numero = enderEmit?.getElementsByTagName('nro')[0]?.textContent || ''
  const complemento = enderEmit?.getElementsByTagName('xCpl')[0]?.textContent || ''
  const bairro = enderEmit?.getElementsByTagName('xBairro')[0]?.textContent || ''
  const municipio = enderEmit?.getElementsByTagName('xMun')[0]?.textContent || ''
  const uf = enderEmit?.getElementsByTagName('UF')[0]?.textContent || ''
  const cep = enderEmit?.getElementsByTagName('CEP')[0]?.textContent || ''
  const fone = enderEmit?.getElementsByTagName('fone')[0]?.textContent || ''

  const detList = infNFe.getElementsByTagName('det')
  const produtos = []
  for (let i = 0; i < detList.length; i++) {
    const prod = detList[i].getElementsByTagName('prod')[0]
    if (prod) {
      produtos.push({
        cProd: prod.getElementsByTagName('cProd')[0]?.textContent || '',
        xProd: prod.getElementsByTagName('xProd')[0]?.textContent || '',
        ncm: prod.getElementsByTagName('NCM')[0]?.textContent || '',
        uCom: prod.getElementsByTagName('uCom')[0]?.textContent || 'UN',
        qCom: parseFloat(prod.getElementsByTagName('qCom')[0]?.textContent || '0'),
        vUnCom: parseFloat(prod.getElementsByTagName('vUnCom')[0]?.textContent || '0'),
        vProd: parseFloat(prod.getElementsByTagName('vProd')[0]?.textContent || '0'),
      })
    }
  }

  const total = infNFe.getElementsByTagName('total')[0]
  const icmsTot = total?.getElementsByTagName('ICMSTot')[0]
  const vNF = parseFloat(icmsTot?.getElementsByTagName('vNF')[0]?.textContent || '0')

  const cobr = infNFe.getElementsByTagName('cobr')[0]
  const dupList = cobr?.getElementsByTagName('dup') || []
  const cobranca = []
  for (let i = 0; i < dupList.length; i++) {
    cobranca.push({
      nDup: dupList[i].getElementsByTagName('nDup')[0]?.textContent || '',
      dVenc: dupList[i].getElementsByTagName('dVenc')[0]?.textContent || '',
      vDup: parseFloat(dupList[i].getElementsByTagName('vDup')[0]?.textContent || '0'),
    })
  }

  if (cobranca.length === 0) {
    cobranca.push({
      nDup: '001',
      dVenc: issueDate.split('T')[0],
      vDup: vNF,
    })
  }

  return {
    nfeKey,
    invoiceNumber,
    issueDate,
    emitente: {
      cnpj,
      nome,
      email: emitEmail,
      contato: emitContato,
      cep,
      logradouro,
      numero,
      complemento,
      bairro,
      municipio,
      uf,
      fone,
    },
    produtos,
    cobranca,
    totalNF: vNF,
  }
}
