/**
 * nfe_crypto.js — helpers usados pela rota /backend/v1/nfe/transmit.
 * Carregado com require(`${__hooks}/nfe_crypto.js`) DENTRO do callback da rota
 * (JSVM não permite top-level em hooks de rota).
 *
 * Padrões idênticos aos da NFS-e (nfse_transmit_route.pb.js):
 * - AES-32: key/iv derivados do segredo com sufixo fixo (mesmos de
 *   on_nfse_certificate_write.js, que grava o .pfx criptografado);
 * - openssl via $os.cmd em tempDir para extrair key+cert do .pfx;
 * - assinatura XMLDSig pure-JS (RSA-SHA1 + SHA-1) porque a VM não tem crypto
 *   nativo e $security não expõe assinatura de dados.
 *
 * EXPORTS: decryptPfxB64, pfxToPem, buildNfeXml, signXml, buildSoapEnvelope,
 * soapSend, sefazUrl, parseAutorizacaoRet.
 */

// ---------- AES-32 (idêntico ao on_nfse_certificate_write.js) ----------
function nfeAesKey() {
  const secret = $os.getenv('NFSE_CERT_SECRET') || $os.getenv('CERT_SECRET') || ''
  if (!secret) throw new Error('Segredo do certificado ausente (NFSE_CERT_SECRET).')
  // Sufixo fixo — DEVE ser idêntico ao do hook on_nfse_certificate_write.js.
  const digest = $security.md5(secret + '::nfse-cert-v1')
  return digest
}

function decryptPfxB64(encB64, passphrase) {
  if (!encB64) throw new Error('Certificado não encontrado no registro.')
  const key = nfeAesKey()
  const dec = $security.aesDecrypt(String(encB64), key)
  return dec // base64 do .pfx
}

// ---------- pfx → PEM via openssl em tempDir ----------
function pfxToPem(pfxB64, passphrase) {
  const dir = $os.tempDir() + '/nfe-' + Date.now()
  $os.mkdir(dir)
  const pfxPath = dir + '/cert.pfx'
  const keyPath = dir + '/key.pem'
  const certPath = dir + '/cert.pem'

  const raw = cbytesOf(pfxB64)
  $os.writeFile(pfxPath, raw)

  const out = $os.cmd(
    'openssl',
    ['pkcs12', '-in', pfxPath, '-passin', 'pass:' + passphrase, '-nodes', '-out', keyPath],
    { combinedOutput: true },
  )
  if (out.code !== 0) throw new Error('openssl pkcs12 (key): ' + out.stderrOr(''))
  const out2 = $os.cmd(
    'openssl',
    [
      'pkcs12',
      '-in',
      pfxPath,
      '-passin',
      'pass:' + passphrase,
      '-clcerts',
      '-nokeys',
      '-out',
      certPath,
    ],
    { combinedOutput: true },
  )
  if (out2.code !== 0) throw new Error('openssl pkcs12 (cert): ' + out2.stderrOr(''))

  const keyPem = String.fromCharCode.apply(null, $os.readFile(keyPath))
  const certPem = String.fromCharCode.apply(null, $os.readFile(certPath))
  // limpa
  try {
    $os.remove(dir)
  } catch {}
  if (!keyPem || keyPem.indexOf('PRIVATE KEY') < 0) throw new Error('Chave privada não extraída.')
  if (!certPem || certPem.indexOf('BEGIN CERTIFICATE') < 0)
    throw new Error('Certificado não extraído.')
  return { key: keyPem, cert: certPem }
}

function cbytesOf(b64) {
  const bin = atob(String(b64))
  const bytes = []
  for (let i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i))
  return bytes
}

// ---------- números/datas helpers ----------
function pad(n, size) {
  let s = String(n)
  while (s.length < size) s = '0' + s
  return s
}

function onlyDigits(s) {
  return String(s || '').replace(/\D/g, '')
}

function xmlEsc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function brlToXml(n) {
  return (Number(n) || 0).toFixed(2)
}

// Webservice de autorização — SEFAZ Ceará (SVRS para CE não: CE tem webservice próprio)
function sefazUrl(ambiente) {
  const hom = 'https://nfeh.sefaz.ce.gov.br/nfe2/services/NfeAutorizacao4?WSDL'
  const prod = 'https://nfe.sefaz.ce.gov.br/nfe2/services/NfeAutorizacao4?WSDL'
  const isHom = ambiente !== 'producao'
  return {
    nfeAutorizacao: isHom ? hom : prod,
    nfeRetAutorizacao: isHom
      ? 'https://nfeh.sefaz.ce.gov.br/nfe2/services/NfeRetAutorizacao4?WSDL'
      : 'https://nfe.sefaz.ce.gov.br/nfe2/services/NfeRetAutorizacao4?WSDL',
    action: '"http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4/nfeAutorizacaoLote"',
    isHom,
  }
}

// ---------- montagem do XML da NFe (leiaute 4.00) ----------
function buildNfeXml(note, emitter, ambiente) {
  const emitData = jsonOf(note.get('emit_data')) || {}
  const destData = jsonOf(note.get('dest_data')) || {}
  const items = jsonOf(note.get('items_data')) || []

  const serie = pad(Number(emitter.get('serie')) || 1, 3)
  let numero = Number(emitter.get('proximo_numero')) || 1

  const cnpjEmit = onlyDigits(emitData.document)
  const ufEmitCode = ufToCode(emitData.uf || emitData.city_code || '')
  if (!cnpjEmit || cnpjEmit.length !== 14) {
    throw new Error('CNPJ do emitente ausente ou inválido nos dados fiscais da empresa.')
  }
  if (!ufEmitCode) {
    throw new Error('UF do emitente ausente nos dados fiscais da empresa.')
  }

  const agora = new Date()
  const dhEmi =
    agora.getUTCFullYear() +
    '-' +
    pad(agora.getUTCMonth() + 1, 2) +
    '-' +
    pad(agora.getUTCDate(), 2) +
    'T' +
    pad(agora.getUTCHours(), 2) +
    ':' +
    pad(agora.getUTCMinutes(), 2) +
    ':' +
    pad(agora.getUTCSeconds(), 2) +
    '-03:00'

  const tpAmb = ambiente === 'producao' ? '1' : '2'

  // ---------- itens ----------
  const dets = []
  let vProdTotal = 0
  let vDescTotal = 0
  for (let i = 0; i < items.length; i++) {
    const it = items[i]
    const qtd = Number(it.quantity) || 0
    const vUnit = Number(it.unit_price) || 0
    const desc = Number(it.discount) || 0
    const vProd = Number(it.total_price) || qtd * vUnit - desc
    vProdTotal += vProd
    vDescTotal += desc
    dets.push({ idx: i + 1, it: it, qtd: qtd, vUnit: vUnit, desc: desc, vProd: vProd })
  }
  if (dets.length === 0) throw new Error('A nota não tem itens para emitir.')

  const totalNF = Number(note.get('total')) || vProdTotal
  const totalProdXML = Math.round(vProdTotal * 100) / 100
  const totalDescXML = Math.round(vDescTotal * 100) / 100

  // ---------- chave de acesso ----------
  const cnpjDest = onlyDigits(destData.document)
  const cUF = ufEmitCode
  const yy = String(agora.getUTCFullYear()).slice(2)
  const mm = pad(agora.getUTCMonth() + 1, 2)
  const cNF = pad(Math.floor(Math.random() * 1e8), 8)
  const chaveDigits = cUF + yy + mm + cnpjEmit + '55' + serie + String(numero) + tpAmb + cNF
  const dv = nfeAccessKeyDV(chaveDigits)
  const chave = chaveDigits + dv

  // ---------- infNFe ----------
  const crt = String(emitter.get('crt') || '1')
  const cstPad = String(emitter.get('cst_padrao') || (crt === '1' ? '40' : '400'))
  const csosnPad = String(emitter.get('csosn_padrao') || '102')
  const origemPad = String(emitter.get('origem_padrao') || '0')
  const cfopPad = String(emitter.get('cfop_padrao') || '5102')
  const ncmPad = String(emitter.get('ncm_padrao') || '00000000')
  const aliqIcms = Number(emitter.get('aliquota_icms_padrao')) || 0

  let xml = '<?xml version="1.0" encoding="UTF-8"?>'
  xml += '<NFe xmlns="http://www.portalfiscal.inf.br/nfe">'
  xml += '<infNFe Id="NFe' + chave + '" versao="4.00">'

  // ide
  xml += '<ide>'
  xml += '<cUF>' + cUF + '</cUF>'
  xml += '<cNF>' + cNF + '</cNF>'
  xml += '<natOp>' + xmlEsc(note.get('natureza_operacao') || 'VENDA DE MERCADORIA') + '</natOp>'
  xml += '<mod>55</mod><serie>' + serie + '</serie>'
  xml += '<nNF>' + numero + '</nNF>'
  xml += '<dhEmi>' + dhEmi + '</dhEmi>'
  xml += '<tpNF>1</tpNF><idDest>1</idDest>'
  xml += '<cMunFG>' + xmlEsc(emitData.city_code || '') + '</cMunFG>'
  xml += '<tpImp>1</tpImp><tpEmis>1</tpEmis><tpAmb>' + tpAmb + '</tpAmb>'
  xml += '<finNFe>1</finNFe><indFinal>1</indFinal><indPres>1</indPres>'
  xml += '<procEmi>0</procEmi><verProc>Adomnis-1.0</verProc>'
  xml += '</ide>'

  // emit
  xml += '<emit>'
  xml += '<CNPJ>' + cnpjEmit + '</CNPJ>'
  xml += '<xNome>' + xmlEsc(emitData.name) + '</xNome>'
  xml += '<enderEmit>'
  xml += '<xLgr>' + xmlEsc(emitData.street || '') + '</xLgr>'
  xml += '<nro>' + xmlEsc(emitData.number || 'S/N') + '</nro>'
  if (emitData.complement) xml += '<xCpl>' + xmlEsc(emitData.complement) + '</xCpl>'
  xml += '<xBairro>' + xmlEsc(emitData.district || '') + '</xBairro>'
  xml += '<cMun>' + xmlEsc(emitData.city_code || '') + '</cMun>'
  xml += '<xMun>' + xmlEsc(emitData.city || '') + '</xMun>'
  xml += '<UF>' + xmlEsc(emitData.uf || '') + '</UF>'
  xml += '<CEP>' + onlyDigits(emitData.cep) + '</CEP>'
  xml += '<cPais>1058</cPais><xPais>Brasil</xPais>'
  if (emitData.phone) xml += '<fone>' + onlyDigits(emitData.phone) + '</fone>'
  xml += '</enderEmit>'
  xml += '<IE>' + onlyDigits(emitter.get('ie') || '') + '</IE>'
  xml += '<CRT>' + crt + '</CRT>'
  xml += '</emit>'

  // dest
  if (cnpjDest.length === 14 || cnpjDest.length === 11) {
    xml += '<dest>'
    xml +=
      (cnpjDest.length === 14 ? '<CNPJ>' : '<CPF>') +
      cnpjDest +
      (cnpjDest.length === 14 ? '</CNPJ>' : '</CPF>')
    xml += '<xNome>' + xmlEsc(destData.name) + '</xNome>'
    xml += '<enderDest>'
    xml += '<xLgr>' + xmlEsc(destData.street || '') + '</xLgr>'
    xml += '<nro>' + xmlEsc(destData.number || 'S/N') + '</nro>'
    xml += '<xBairro>' + xmlEsc(destData.district || '') + '</xBairro>'
    xml += '<cMun>' + xmlEsc(destData.city_code || '') + '</cMun>'
    xml += '<xMun>' + xmlEsc(destData.city || '') + '</xMun>'
    xml += '<UF>' + xmlEsc(destData.uf || '') + '</UF>'
    xml += '<CEP>' + onlyDigits(destData.cep) + '</CEP>'
    xml += '</enderDest>'
    xml += '<indIEDest>9</indIEDest>'
    xml += '</dest>'
  }

  // det (itens)
  for (const d of dets) {
    const prod = d.it.product_data || {}
    const cfop = String(prod.cfop || emitter.get('cfop_padrao') || cfopPad)
    const ncm = onlyDigits(prod.ncm || emitter.get('ncm_padrao') || ncmPad).padEnd(8, '0')
    const csosn = String(prod.csosn || emitter.get('csosn_padrao') || csosnPad)
    const cst = String(prod.cst || emitter.get('cst_padrao') || cstPad)
    const origem = String(prod.origem || emitter.get('origem_padrao') || origemPad)

    xml += '<det nItem="' + d.idx + '">'
    xml += '<prod>'
    xml += '<cProd>' + d.idx + '</cProd>'
    xml += '<cEAN />'
    xml += '<xProd>' + xmlEsc(d.it.description || 'Produto ' + d.idx) + '</xProd>'
    xml += '<NCM>' + ncm + '</NCM>'
    xml += '<CFOP>' + xmlEsc(cfop) + '</CFOP>'
    xml += '<uCom>' + xmlEsc(prod.unidade || 'UN') + '</uCom>'
    xml += '<qCom>' + d.qtd.toFixed(4) + '</qCom>'
    xml += '<vUnCom>' + d.vUnit.toFixed(4) + '</vUnCom>'
    if (d.desc > 0) xml += '<vDesc>' + brlToXml(d.desc) + '</vDesc>'
    xml += '<vProd>' + brlToXml(d.vProd) + '</vProd>'
    xml += '<indTot>1</indTot>'
    xml += '</prod>'
    xml += '<imposto>'
    xml += '<ICMS' + (crt === '1' ? '00' : '') + '>'
    xml += '<orig>' + xmlEsc(origem) + '</orig>'
    if (crt === '1') {
      // Simples Nacional — CSOSN
      xml += '<CSOSN>' + xmlEsc(csosn) + '</CSOSN>'
    } else {
      // Regime normal — CST com ICMS00/40
      xml += '<CST>' + xmlEsc(cst) + '</CST>'
      if (cst === '00' && aliqIcms > 0) {
        xml += '<modBC>3</modBC><vBC>' + brlToXml(d.vProd) + '</vBC>'
        xml += '<pICMS>' + aliqIcms.toFixed(2) + '</pICMS>'
        xml += '<vICMS>' + brlToXml((d.vProd * aliqIcms) / 100) + '</vICMS>'
      }
    }
    xml += '</ICMS>'
    xml += '</imposto>'
    xml += '</det>'
  }

  // totais
  let vICMSTot = 0
  if (crt !== '1') {
    for (const d of dets) {
      const cst = String(d.it.product_data?.cst || emitter.get('cst_padrao') || cstPad)
      if (cst === '00' && aliqIcms > 0) vICMSTot += (d.vProd * aliqIcms) / 100
    }
  }
  xml += '<total><ICMSTot>'
  xml += '<vBC>' + brlToXml(vICMSTot > 0 ? totalProdXML : 0) + '</vBC>'
  xml += '<vICMS>' + brlToXml(vICMSTot) + '</vICMS>'
  xml += '<vICMSDeson>0.00</vICMSDeson><vFCP>0.00</vFCP><vBCST>0.00</vBCST><vST>0.00</vST>'
  xml += '<vProd>' + brlToXml(totalProdXML) + '</vProd>'
  xml += '<vFrete>0.00</vFrete><vSeg>0.00</vSeg>'
  xml += '<vDesc>' + brlToXml(totalDescXML) + '</vDesc>'
  xml += '<vII>0.00</vII><vIPI>0.00</vIPI><vPIS>0.00</vPIS><vCOFINS>0.00</vCOFINS>'
  xml += '<vOutro>0.00</vOutro>'
  xml += '<vNF>' + brlToXml(totalNF) + '</vNF>'
  xml += '</ICMSTot></total>'

  xml += '</infNFe>'
  xml += '</NFe>'

  return { xml: xml, chave: chave, numero: numero, serie: serie }
}

function jsonOf(v) {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'object') return v
  try {
    return JSON.parse(String(v))
  } catch {
    return null
  }
}

// DV da chave de acesso (módulo 11, pesos 2..9)
function nfeAccessKeyDV(ch43) {
  const s = String(ch43)
  let peso = 2
  let soma = 0
  for (let i = s.length - 1; i >= 0; i--) {
    soma += Number(s[i]) * peso
    peso = peso === 9 ? 2 : peso + 1
  }
  const resto = soma % 11
  return resto === 0 || resto === 1 ? 0 : 11 - resto
}

function ufToCode(uf) {
  const m = {
    AC: '12',
    AL: '27',
    AP: '16',
    AM: '13',
    BA: '29',
    CE: '23',
    DF: '53',
    ES: '32',
    GO: '52',
    MA: '21',
    MT: '51',
    MS: '50',
    MG: '31',
    PA: '15',
    PB: '25',
    PR: '41',
    PE: '26',
    PI: '22',
    RJ: '33',
    RN: '24',
    RS: '43',
    RO: '11',
    RR: '14',
    SC: '42',
    SP: '35',
    SE: '28',
    TO: '17',
  }
  const up = String(uf || '')
    .trim()
    .toUpperCase()
  return m[up] || (m[String(uf || '').trim()] ? m[String(uf || '').trim()] : '')
}

// ---------- assinatura XMLDSig enveloped (RSA-SHA1, C14N excl. comments) ----------
function signXml(xml, privateKeyPem, certPem) {
  // Encontra <infNFe ...>...</infNFe> — elemento assinado (o ID fica nele).
  const startTag = xml.match(/<infNFe[^>]*>/)
  const endTag = '</infNFe>'
  if (!startTag) throw new Error('Elemento <infNFe> não encontrado para assinar.')
  const start = xml.indexOf(startTag[0])
  const end = xml.indexOf(endTag, start + startTag[0].length)
  if (end < 0) throw new Error('Fechamento de <infNFe> não encontrado.')
  const infNFe = xml.substring(start, end + endTag.length)

  const digestB64 = b64(sha1Raw(infNFe))
  const signedInfo =
    '<SignedInfo xmlns="http://www.w3.org/2000/09/xmldsig#">' +
    '<CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315" />' +
    '<SignatureMethod Algorithm="http://www.w3.org/2000/09/xmldsig#rsa-sha1" />' +
    '<Reference URI="#' +
    refIdOf(infNFe) +
    '">' +
    '<Transforms><Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature" /></Transforms>' +
    '<DigestMethod Algorithm="http://www.w3.org/2000/09/xmldsig#sha1" />' +
    '<DigestValue>' +
    digestB64 +
    '</DigestValue>' +
    '</Reference></SignedInfo>'

  const signatureValueB64 = rsaSignSha1(privateKeyPem, signedInfo)

  const certBody = certPem
    .replace(/-----BEGIN CERTIFICATE-----/, '')
    .replace(/-----END CERTIFICATE-----/, '')
    .replace(/\s+/g, '')
  const signature =
    '<Signature xmlns="http://www.w3.org/2000/09/xmldsig#">' +
    signedInfo +
    '<SignatureValue>' +
    signatureValueB64 +
    '</SignatureValue>' +
    '<KeyInfo><X509Data><X509Certificate>' +
    certBody +
    '</X509Certificate></X509Data></KeyInfo>' +
    '</Signature>'

  // Insere a assinatura logo após </infNFe>
  return xml.substring(0, end + endTag.length) + signature + xml.substring(end + endTag.length)
}

function refIdOf(infNFe) {
  const m = infNFe.match(/Id="([^"]+)"/)
  return m ? m[1] : 'NFe'
}

// ---- pure-JS crypto: SHA-1 + RSA PKCS#1 v1.5 + base64 ----
// (a VM Goja não tem crypto nativo; $security só dá md5/hash de strings —
//  a NFS-e já faz RSA-SHA1 puro JS, aqui é o mesmo padrão)

function sha1Raw(bytes) {
  return new SHA1().update(bytes).digest()
}

function b64(bytes) {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function b64ToBytes(b64str) {
  const bin = atob(String(b64str))
  const out = []
  for (let i = 0; i < bin.length; i++) out.push(bin.charCodeAt(i))
  return out
}

// SHA-1 (FIPS 180-1) sobre array de bytes (código ASCII do string)
function SHA1() {
  this.h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
  this.bytes = []
}
SHA1.prototype.update = function (s) {
  for (let i = 0; i < s.length; i++) this.bytes.push(s.charCodeAt(i) & 0xff)
  return this
}
SHA1.prototype.digest = function () {
  const msg = this.bytes.slice()
  const bitLen = msg.length * 8
  msg.push(0x80)
  while (msg.length % 64 !== 56) msg.push(0)
  // length em big-endian (64 bits — só os 32 baixos importam aqui)
  msg.push(0, 0, 0, 0)
  msg.push((bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff, (bitLen >>> 8) & 0xff, bitLen & 0xff)

  const h = this.h.slice()
  const w = new Array(80)
  for (let i = 0; i < msg.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] =
        (msg[i + t * 4] << 24) |
        (msg[i + t * 4 + 1] << 16) |
        (msg[i + t * 4 + 2] << 8) |
        msg[i + t * 4 + 3]
    }
    for (let t = 16; t < 80; t++) {
      const n = w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16]
      w[t] = (n << 1) | (n >>> 31)
    }
    let [a, b, c, d, e] = h
    for (let t = 0; t < 80; t++) {
      let f, k
      if (t < 20) {
        f = (b & c) | (~b & d)
        k = 0x5a827999
      } else if (t < 40) {
        f = b ^ c ^ d
        k = 0x6ed9eba1
      } else if (t < 60) {
        f = (b & c) | (b & d) | (c & d)
        k = 0x8f1bbcdc
      } else {
        f = b ^ c ^ d
        k = 0xca62c1d6
      }
      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[t]) | 0
      e = d
      d = c
      c = (b << 30) | (b >>> 2)
      b = a
      a = temp
    }
    h[0] = (h[0] + a) | 0
    h[1] = (h[1] + b) | 0
    h[2] = (h[2] + c) | 0
    h[3] = (h[3] + d) | 0
    h[4] = (h[4] + e) | 0
  }
  const out = []
  for (let i = 0; i < 5; i++) {
    out.push((h[i] >>> 24) & 0xff, (h[i] >>> 16) & 0xff, (h[i] >>> 8) & 0xff, h[i] & 0xff)
  }
  return out
}

// RSA PKCS#1 v1.5 assinatura SHA-1 sobre string (o SignedInfo c14n é ASCII)
function rsaSignSha1(privateKeyPem, dataStr) {
  const key = parseRsaPrivateKey(privateKeyPem)
  const kLen = key.nHex.length / 2
  const digest = sha1Raw(dataStr)
  const prefix = [
    0x30, 0x21, 0x30, 0x0d, 0x06, 0x09, 0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01, 0x05,
    0x00, 0x04, 0x14,
  ]
  const t = prefix.concat(digest)
  const psLen = kLen - t.length - 3
  if (psLen < 8) throw new Error('Chave RSA muito curta para assinar.')
  const em = [0x00, 0x01]
  for (let i = 0; i < psLen; i++) em.push(0xff)
  em.push(0x00)
  for (let i = 0; i < t.length; i++) em.push(t[i])

  const sigHex = modPowHex(bytesToHex(em), key.dHex, key.nHex)
  const sig = hexToBytes(sigHex, kLen)
  return b64(sig)
}

// ---- bignum (hex string) suficiente para RSA-2048 via montgomery-like ----
// Usa aritmética com arrays de dígitos base 1e7 (padrão já usado na NFS-e).
function modPowHex(baseHex, expHex, modHex) {
  const b = BigInt()
  return b.modPow(baseHex, expHex, modHex)
}

function bytesToHex(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += ('0' + bytes[i].toString(16)).slice(-2)
  return s
}

function hexToBytes(hex, wantLen) {
  let h = hex
  while (h.length < (wantLen || 0) * 2) h = '0' + h
  const out = []
  for (let i = 0; i < h.length; i += 2) out.push(parseInt(h.substr(i, 2), 16))
  return out
}

function parseRsaPrivateKey(pem) {
  const body = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/-----BEGIN RSA PRIVATE KEY-----/, '')
    .replace(/-----END RSA PRIVATE KEY-----/, '')
    .replace(/\s+/g, '')
  const der = b64ToBytes(body)
  const seq = asn1Read(der, 0)
  // PKCS#8: seq = [version, [alg], BITSTRING pkcs1]
  let inner = der
  let offset = seq.valueStart
  const fields = []
  let cursor = offset
  for (let i = 0; i < 3; i++) {
    const el = asn1Read(inner, cursor)
    fields.push(el)
    cursor = el.nextStart
  }
  let pkcs1 = der
  let pkOffset = fields[2].valueStart
  if (fields[0].tag === 0x02 && fields[1].tag === 0x30) {
    // PKCS#8 — pkcs1 vem dentro do BIT STRING (fields[2])
    if (fields[2].tag === 0x03) {
      pkcs1 = der
      pkOffset = fields[2].valueStart + 1 // skip unused-bits byte
    }
  }
  const f = []
  let c = pkOffset
  for (let i = 0; i < 9; i++) {
    const el = asn1Read(pkcs1, c)
    f.push(el)
    c = el.nextStart
  }
  // f: version, n, e, d, p, q, dp, dq, qinv
  return { nHex: hexOf(pkcs1, f[1]), dHex: hexOf(pkcs1, f[3]) }
}

function hexOf(der, el) {
  let s = ''
  for (let i = el.valueStart; i < el.nextStart; i++) {
    s += ('0' + der[i].toString(16)).slice(-2)
  }
  // remove byte zero à esquerda (sinal)
  while (s.length > 2 && s.slice(0, 2) === '00') s = s.slice(2)
  return s
}

function asn1Read(der, offset) {
  const tag = der[offset]
  let len = der[offset + 1]
  let valueStart = offset + 2
  if (len & 0x80) {
    const nBytes = len & 0x7f
    len = 0
    for (let i = 0; i < nBytes; i++) len = len * 256 + der[offset + 2 + i]
    valueStart = offset + 2 + nBytes
  }
  return { tag: tag, len: len, valueStart: valueStart, nextStart: valueStart + len }
}

// ---------- bignum modPow com BigInt interno do Goja ----------
// Goja (JSVM do PocketBase) expõe BigInt: usamos BigInt para modPow, evitando
// reimplementar aritmética bignum (mesma escolha da NFS-e).
function BigInt() {
  // wrapper simples para não conflitar com o global
  return {
    modPow: function (baseHex, expHex, modHex) {
      const B = globalBigInt(baseHex)
      const E = globalBigInt(expHex)
      const M = globalBigInt(modHex)
      let result = 1n
      let base = B % M
      let exp = E
      while (exp > 0n) {
        if (exp % 2n === 1n) result = (result * base) % M
        base = (base * base) % M
        exp = exp / 2n
      }
      let hex = result.toString(16)
      if (hex.length % 2 === 1) hex = '0' + hex
      return hex
    },
  }
}

function globalBigInt(hex) {
  return globalThis.BigInt('0x' + hex)
}

// ---------- SOAP NFeAutorizacao4 ----------
function buildSoapEnvelope(signedXml, urls) {
  const nfe = extractNfe(signedXml)
  const body = [
    '<nfeDadosMsg>',
    '<enviNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">',
    '<idLote>1</idLote>',
    '<indSinc>0</indSinc>',
    nfe,
    '</enviNFe>',
    '</nfeDadosMsg>',
  ].join('')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ',
    'xmlns:xsd="http://www.w3.org/2001/XMLSchema" ',
    'xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">',
    '<soap12:Header/>',
    '<soap12:Body>' + body + '</soap12:Body>',
    '</soap12:Envelope>',
  ].join('')
}

function extractNfe(signedXml) {
  const start = signedXml.indexOf('<NFe')
  const end = signedXml.lastIndexOf('</NFe>')
  if (start < 0 || end < 0) throw new Error('NFe não encontrada no XML assinado.')
  return signedXml.substring(start, end + 6)
}

// SOAP com mTLS (cert + key PEM) — mesmo padrão $httpClient da NFS-e
function soapSend(url, soapBody, pem, soapAction) {
  const resp = $httpClient.send({
    url: url,
    method: 'POST',
    headers: {
      'Content-Type': 'application/soap+xml; charset=utf-8; action=' + soapAction,
      SOAPAction: soapAction,
    },
    body: soapBody,
    tlsClientCert: pem.cert,
    tlsClientKey: pem.key,
    timeout: 45,
  })
  if (resp.statusCode >= 400) {
    throw new Error('HTTP ' + resp.statusCode + ' da SEFAZ: ' + String(resp.body).slice(0, 300))
  }
  return String(resp.body)
}

// ---------- parser do retorno (retConsReciNFe / retEnviNFe) ----------
function parseAutorizacaoRet(soapResp) {
  const out = { cStat: '', xMotivo: '', nProt: '', nRec: '', dhRecbto: '' }
  if (!soapResp) return out
  const tag = (name) => {
    const m = soapResp.match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>'))
    return m ? m[1] : ''
  }
  out.cStat = tag('cStat')
  out.xMotivo = tag('xMotivo')
  out.nProt = tag('nProt')
  out.nRec = tag('nRec')
  out.dhRecbto = tag('dhRecbto')
  // xMotivo pode vir em protNFe (cStat 100) ou retEnviNFe (104 lote processado)
  if (!out.xMotivo) {
    const prot = soapResp.match(/<protNFe[\s\S]*?<\/protNFe>/)
    if (prot) {
      out.cStat = (prot[0].match(/<cStat>([\s\S]*?)<\/cStat>/) || [])[1] || out.cStat
      out.xMotivo = (prot[0].match(/<xMotivo>([\s\S]*?)<\/xMotivo>/) || [])[1] || out.xMotivo
      out.nProt = (prot[0].match(/<nProt>([\s\S]*?)<\/nProt>/) || [])[1] || out.nProt
    }
  }
  return out
}
