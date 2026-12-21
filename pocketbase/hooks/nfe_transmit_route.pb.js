/**
 * ROTA /backend/v1/nfe/transmit — transmissão real da NFe (modelo 55) à SEFAZ
 * Ceará (homologação por padrão). Mesmo padrão de nfse_transmit_route.pb.js:
 * - hooks sem top-level (JSVM): TODOS os helpers ficam inline dentro do
 *   callback — NÃO usar require() aqui: o arquivo auxiliar (nfe_crypto.js,
 *   sem sufixo .pb.js) não chega ao ${__hooks} da VM em runtime e o require
 *   morre com "Invalid module" (status 0 na rota);
 * - json via getString + JSON.parse;
 * - certificado A1: reutiliza nfse_certificates (kind='nfe'), lê arquivo .pfx de
 *   'cert_file' no storage; senha vem em 'cert_password' no body ou é decifrada
 *   do campo 'password_enc' (AES-32 derivado do segredo);
 * - openssl com descoberta dinâmica do binário em tempDir/workDir para extrair key+cert do .pfx;
 * - ASSINATURA XMLDSig pure-JS (RSA-SHA1 com SHA-1 próprio).
 * - Nunca lança: retorno 200 com ok:false e motivo legível ou erro estruturado.
 */
/// <reference path="../_pb_hooks/types.d.ts" />
routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
  // ======================= helpers (inline — sem require) =======================

  // ---------- Derivação da chave AES-32 para password_enc (idêntica à da NFS-e) ----------
  function deriveNfeSecretKey() {
    const FALLBACK_KEY = 'adomnis-nfse-cert-v1'
    let secret = FALLBACK_KEY
    try {
      if ($secrets && typeof $secrets.has === 'function' && $secrets.has('NFS_E_CERT_SECRET')) {
        secret = $secrets.get('NFS_E_CERT_SECRET')
      }
    } catch (err) {
      // fallback
    }
    return String($security.sha256(secret + ':nfse-cert-a1') || '').slice(0, 32)
  }

  function decryptStoredPassword(passwordEnc) {
    if (!passwordEnc) return ''
    const key = deriveNfeSecretKey()
    try {
      return $security.decrypt(passwordEnc, key) || ''
    } catch (err) {
      return ''
    }
  }

  // ---------- Probe de binário openssl no SO (idêntico à NFS-e) ----------
  function findOpensslBinary() {
    const candidates = [
      'openssl',
      '/usr/bin/openssl',
      '/bin/openssl',
      '/usr/local/bin/openssl',
      '/usr/sbin/openssl',
      '/opt/openssl/bin/openssl',
    ]
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i]
      try {
        const st = $os.stat(cand)
        if (st) return cand
      } catch (e) {
        // ignora e testa próximo
      }
    }
    return 'openssl'
  }

  function cmdBytesToString(raw) {
    if (raw == null) return ''
    if (typeof raw === 'string') return raw
    const n = typeof raw.length === 'number' ? raw.length : 0
    let s = ''
    for (let i = 0; i < n; i += 4096) {
      const chunk = []
      const end = Math.min(i + 4096, n)
      for (let j = i; j < end; j++) {
        const v = Number(raw[j])
        chunk.push(isNaN(v) ? 0 : v & 0xff)
      }
      s += String.fromCharCode.apply(null, chunk)
    }
    return s
  }

  // ---------- Resolução de caminhos do .pfx no storage ----------
  function resolveCertPfxBytes(certRec) {
    const certFile = String(certRec.get('cert_file') || '')
    if (!certFile) {
      throw new Error('Registro do certificado não possui arquivo anexado (cert_file vazio).')
    }

    let colId = ''
    try {
      colId = String(certRec.collection().id || '')
    } catch (e) {}
    if (!colId) {
      try {
        colId = String($app.findCollectionByNameOrId('nfse_certificates').id || '')
      } catch (e) {}
    }

    let baseFilesPath = ''
    try {
      baseFilesPath = String(certRec.baseFilesPath() || '')
    } catch (e) {}

    const candidates = []
    if (colId) candidates.push('pb_data/storage/' + colId + '/' + certRec.id + '/' + certFile)
    if (baseFilesPath) {
      candidates.push('pb_data/' + baseFilesPath + '/' + certFile)
      candidates.push(baseFilesPath + '/' + certFile)
    }
    candidates.push('storage/' + certFile)

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i]
      try {
        const bytes = $os.readFile(cand)
        if (bytes && (typeof bytes.length !== 'number' || bytes.length > 0)) {
          return { bytes: bytes, path: cand }
        }
      } catch (e) {
        // tenta próximo
      }
    }

    throw new Error(
      'Não foi possível encontrar o arquivo .pfx no storage (testados: ' +
        candidates.join(', ') +
        ').',
    )
  }

  // ---------- Extração de PEM (key + cert) a partir dos bytes do .pfx e da senha ----------
  function pfxBytesToPem(pfxBytes, passphrase) {
    if (!pfxBytes || !pfxBytes.length) {
      throw new Error('Bytes do certificado .pfx estão vazios.')
    }
    if (!passphrase) {
      throw new Error('Senha do certificado não fornecida.')
    }

    // Encontra diretório de trabalho gravável
    let workDir = ''
    const candidates = []
    try {
      const tmp = String($os.tempDir() || '')
      if (tmp) candidates.push(tmp)
    } catch (e) {}
    candidates.push('pb_data')
    candidates.push('.')

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i]
      const probe = cand + '/.nfe_probe_' + $security.randomString(6)
      try {
        $os.writeFile(probe, '1')
        try {
          $os.remove(probe)
        } catch (eRm) {}
        workDir = cand
        break
      } catch (eW) {}
    }

    if (!workDir) {
      throw new Error(
        'Servidor sem diretório gravável para manipulação temporária de certificados.',
      )
    }

    const baseName = 'nfe_' + $security.randomString(8)
    const p12Path = workDir + '/' + baseName + '.p12'
    const passPath = workDir + '/' + baseName + '.pass'
    const certPath = workDir + '/' + baseName + '.crt'
    const keyPath = workDir + '/' + baseName + '.key'

    const cleanup = () => {
      try {
        $os.remove(p12Path)
      } catch (e) {}
      try {
        $os.remove(passPath)
      } catch (e) {}
      try {
        $os.remove(certPath)
      } catch (e) {}
      try {
        $os.remove(keyPath)
      } catch (e) {}
    }

    try {
      $os.writeFile(p12Path, pfxBytes)
      $os.writeFile(passPath, passphrase)
    } catch (errWrite) {
      cleanup()
      throw new Error('Falha ao escrever arquivos temporários do certificado: ' + errWrite)
    }

    const opensslBin = findOpensslBinary()

    const runCmd = (args) => {
      try {
        const fullArgs = [opensslBin].concat(args)
        let c = null
        try {
          c = $os.cmd.apply(null, fullArgs)
        } catch (errApply) {
          // Fallback se apply não funcionar em native goja
          if (fullArgs.length === 9) {
            c = $os.cmd(
              fullArgs[0],
              fullArgs[1],
              fullArgs[2],
              fullArgs[3],
              fullArgs[4],
              fullArgs[5],
              fullArgs[6],
              fullArgs[7],
              fullArgs[8],
            )
          } else if (fullArgs.length === 10) {
            c = $os.cmd(
              fullArgs[0],
              fullArgs[1],
              fullArgs[2],
              fullArgs[3],
              fullArgs[4],
              fullArgs[5],
              fullArgs[6],
              fullArgs[7],
              fullArgs[8],
              fullArgs[9],
            )
          } else {
            throw errApply
          }
        }
        const raw = c.combinedOutput()
        const out = cmdBytesToString(raw)
        const ok = !/error|invalid|fail|unable|cannot/i.test(out)
        return { ok: ok, out: out }
      } catch (errExec) {
        return { ok: false, out: String(errExec) }
      }
    }

    // Args tentativa 1 (sem legacy)
    const certArgs1 = [
      'pkcs12',
      '-in',
      p12Path,
      '-out',
      certPath,
      '-clcerts',
      '-nokeys',
      '-passin',
      'file:' + passPath,
    ]
    const keyArgs1 = [
      'pkcs12',
      '-in',
      p12Path,
      '-out',
      keyPath,
      '-nocerts',
      '-nodes',
      '-passin',
      'file:' + passPath,
    ]

    // Args tentativa 2 (com -legacy para PFX ICP-Brasil antigos)
    const certArgs2 = certArgs1.slice()
    certArgs2.splice(1, 0, '-legacy')
    const keyArgs2 = keyArgs1.slice()
    keyArgs2.splice(1, 0, '-legacy')

    let certRun = runCmd(certArgs1)
    if (!certRun.ok) {
      const certRunLegacy = runCmd(certArgs2)
      if (certRunLegacy.ok) certRun = certRunLegacy
    }

    let keyRun = runCmd(keyArgs1)
    if (!keyRun.ok) {
      const keyRunLegacy = runCmd(keyArgs2)
      if (keyRunLegacy.ok) keyRun = keyRunLegacy
    }

    if (!certRun.ok || !keyRun.ok) {
      const errText = (!certRun.ok ? certRun.out : keyRun.out) || 'falha desconhecida no openssl'
      cleanup()
      if (
        /mac verify error|invalid password|decrypt error|bad decrypt|wrong password/i.test(errText)
      ) {
        throw new Error('Senha incorreta para o certificado digital .pfx.')
      }
      throw new Error('openssl pkcs12: ' + errText)
    }

    let certPem = ''
    let keyPem = ''
    try {
      const cBytes = $os.readFile(certPath)
      certPem = cmdBytesToString(cBytes)
      const kBytes = $os.readFile(keyPath)
      keyPem = cmdBytesToString(kBytes)
    } catch (errRead) {
      cleanup()
      throw new Error('Falha ao ler os PEMs gerados: ' + errRead)
    }

    cleanup()

    if (!keyPem || keyPem.indexOf('PRIVATE KEY') < 0) {
      throw new Error('Chave privada não encontrada no arquivo .pfx.')
    }
    if (!certPem || certPem.indexOf('BEGIN CERTIFICATE') < 0) {
      throw new Error('Certificado X.509 não encontrado no arquivo .pfx.')
    }

    return { key: keyPem, cert: certPem }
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

  // Webservice de autorização — SEFAZ Ceará (CE tem webservice próprio)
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
      isHom: isHom,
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

  // ---------- rascunho automático da nota (idempotente por sale_id) ----------
  function createDraftNoteForSale(saleId, user, companyId) {
    try {
      const sale = $app.findRecordById('sales', saleId)
      const saleCompany = String(sale.get('company') || companyId || '')

      // Revalida por cima (defesa contra corrida): não duplica rascunho
      let existing = []
      try {
        existing = $app.findRecordsByFilter(
          'nfe_notes',
          'sale_id = {:s} && company = {:c}',
          '-created',
          1,
          0,
          { s: saleId, c: saleCompany },
        )
      } catch (errA) {
        existing = []
      }
      if (existing.length === 0 && saleCompany) {
        try {
          existing = $app.findRecordsByFilter('nfe_notes', 'sale_id = {:s}', '-created', 1, 0, {
            s: saleId,
          })
        } catch (errB) {
          existing = []
        }
      }
      if (existing.length > 0) return { ok: true, note: existing[0] }

      const col = $app.findCollectionByNameOrId('nfe_notes')
      const note = new Record(col)

      // Itens da venda (sale_items) + fiscal do produto
      let itemsData = []
      try {
        const itemRows = $app.findRecordsByFilter('sale_items', 'sale_id = {:s}', 'created', 0, 0, {
          s: saleId,
        })
        for (const it of itemRows) {
          let prod = {}
          const prodId = String(it.get('product_id') || '')
          if (prodId) {
            try {
              const pr = $app.findRecordById('products', prodId)
              prod = {
                id: pr.id,
                name: String(pr.get('name') || ''),
                code: String(pr.get('sku') || ''),
                ncm: String(pr.get('ncm') || ''),
                unit: String(pr.get('unit') || pr.get('unit_of_measure') || 'UN'),
                csosn: String(pr.get('nfe_csosn') || ''),
                cst: String(pr.get('nfe_cst') || ''),
                origem: String(pr.get('nfe_origem') || ''),
                cfop: String(pr.get('nfe_cfop') || ''),
              }
            } catch (errProd) {}
          }
          itemsData.push({
            product_id: prodId,
            description: String(it.get('description') || prod.name || 'Item'),
            quantity: Number(it.get('quantity')) || 0,
            unit_price: Number(it.get('unit_price')) || 0,
            discount: 0,
            total_price: Number(it.get('total_price')) || 0,
            // o leitor do XML (buildNfeXml) lê prod.unidade
            product_data: Object.assign({}, prod, { unidade: String(prod.unit || 'UN') }),
          })
        }
      } catch (errItems) {
        itemsData = []
      }

      // Cliente (destinatário) a partir da venda: customer_id direto ou via orçamento
      let customer = null
      try {
        const cId = String(sale.get('customer_id') || '')
        if (cId) customer = $app.findRecordById('customers', cId)
      } catch (errC0) {}
      if (!customer) {
        try {
          const qRows = $app.findRecordsByFilter(
            'quotes',
            'converted_sale_id = {:s}',
            '-created',
            1,
            0,
            { s: saleId },
          )
          if (qRows.length > 0) {
            const qCust = String(qRows[0].get('customer_id') || '')
            if (qCust) customer = $app.findRecordById('customers', qCust)
          }
        } catch (errQ) {}
      }

      const destData = {}
      if (customer) {
        const docDigits = onlyDigits(String(customer.get('document') || ''))
        destData.document = docDigits
        destData.name = String(customer.get('name') || '')
        destData.email = String(customer.get('email') || '')
        destData.phone = String(customer.get('phone') || '')
        destData.cep = onlyDigits(String(customer.get('zip_code') || ''))
        // endereço estruturado, com fallback para o campo texto legado
        const street = String(customer.get('street') || '')
        if (street) {
          const parts = street.split(',').map(function (s) {
            return s.trim()
          })
          destData.street = parts[0] || ''
          if (parts.length > 1 && !destData.number) destData.number = parts[1]
        } else {
          destData.street = String(customer.get('address') || '')
        }
        destData.number = destData.number || String(customer.get('number') || '')
        destData.complement = String(customer.get('complement') || '')
        destData.district = String(customer.get('neighborhood') || '')
        destData.city = String(customer.get('city') || '')
        destData.uf = String(customer.get('state') || '')
        destData.city_code = ''
      }

      // Emitente a partir da empresa do usuário
      const emitData = {}
      try {
        const comp = $app.findRecordById('companies', saleCompany)
        if (comp) {
          // endereço: campo estruturado quando existir; senão parseia o texto legado
          const compStreet = String(comp.get('street') || '')
          const compNumber = String(comp.get('number') || '')
          const compDistrict = String(comp.get('neighborhood') || '')
          const compCity = String(comp.get('city') || '')
          const compUf = String(comp.get('state') || '')
          const compCep = String(comp.get('zip_code') || '')
          let st = compStreet
          let nu = compNumber
          let di = compDistrict
          let ci = compCity
          let uf = compUf
          if (!st) {
            const compEnd = String(comp.get('endereco') || '')
            const endParts = compEnd.split(',').map(function (s) {
              return s.trim()
            })
            st = endParts[0] || ''
            if (endParts.length > 1 && !nu) nu = endParts[1]
            if (endParts.length > 2 && !di) di = endParts.slice(2).join(', ')
          }
          if (!uf) uf = 'CE'
          emitData.name = String(comp.get('name') || '')
          emitData.document = onlyDigits(String(comp.get('cnpj') || ''))
          emitData.street = st
          emitData.number = nu || 'S/N'
          emitData.complement = String(comp.get('complement') || '')
          emitData.district = di
          emitData.city = ci
          emitData.uf = uf
          emitData.city_code = ''
          emitData.cep = onlyDigits(compCep)
          emitData.phone = String(comp.get('phone') || '')
        }
      } catch (errComp) {}

      note.set('sale_id', saleId)
      note.set('user_id', user.id)
      if (saleCompany) note.set('company', saleCompany)
      note.set('status', 'em_digitacao')
      note.set('ambiente', 'homologacao')
      note.set('natureza_operacao', String(sale.get('natureza_operacao') || 'VENDA DE MERCADORIA'))
      note.set('number', '')
      note.set('series', '')
      note.set('total', Number(sale.get('total')) || 0)
      let totalProd = 0
      for (let t = 0; t < itemsData.length; t++) totalProd += Number(itemsData[t].total_price) || 0
      note.set('total_products', totalProd)
      note.set('items_data', itemsData)
      note.set('dest_data', destData)
      note.set('emit_data', emitData)
      $app.save(note)
      return { ok: true, note: note }
    } catch (errDraft) {
      return {
        ok: false,
        status: 400,
        error:
          'Não foi possível gerar o rascunho da NFe para esta venda: ' +
          ((errDraft && (errDraft.message || errDraft)) || String(errDraft)),
      }
    }
  }

  // ---------- assinatura XMLDSig enveloped (RSA-SHA1, C14N excl. comments) ----------
  function signXml(xml, privateKeyPem, certPem) {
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

    return xml.substring(0, end + endTag.length) + signature + xml.substring(end + endTag.length)
  }

  function refIdOf(infNFe) {
    const m = infNFe.match(/Id="([^"]+)"/)
    return m ? m[1] : 'NFe'
  }

  // ---- pure-JS crypto: SHA-1 + RSA PKCS#1 v1.5 + base64 ----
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

  function rsaSignSha1(privateKeyPem, dataStr) {
    const key = parseRsaPrivateKey(privateKeyPem)
    const kLen = key.nHex.length / 2
    const digest = sha1Raw(dataStr)
    const prefix = [
      0x30, 0x21, 0x30, 0x0d, 0x06, 0x09, 0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01,
      0x05, 0x00, 0x04, 0x14,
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

  // modPow via BigInt do engine — SEM literais "n" (garante compilação no JSVM)
  function modPowHex(baseHex, expHex, modHex) {
    const B = globalThis.BigInt('0x' + baseHex)
    const E = globalThis.BigInt('0x' + expHex)
    const M = globalThis.BigInt('0x' + modHex)
    const ONE = globalThis.BigInt(1)
    const TWO = globalThis.BigInt(2)
    const ZERO = globalThis.BigInt(0)
    let result = ONE
    let base = B % M
    let exp = E
    while (exp > ZERO) {
      if (exp % TWO === ONE) result = (result * base) % M
      base = (base * base) % M
      exp = exp / TWO
    }
    let hex = result.toString(16)
    if (hex.length % 2 === 1) hex = '0' + hex
    return hex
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
      if (fields[2].tag === 0x03) {
        pkcs1 = der
        pkOffset = fields[2].valueStart + 1
      }
    }
    const f = []
    let c = pkOffset
    for (let i = 0; i < 9; i++) {
      const el = asn1Read(pkcs1, c)
      f.push(el)
      c = el.nextStart
    }
    return { nHex: hexOf(pkcs1, f[1]), dHex: hexOf(pkcs1, f[3]) }
  }

  function hexOf(der, el) {
    let s = ''
    for (let i = el.valueStart; i < el.nextStart; i++) {
      s += ('0' + der[i].toString(16)).slice(-2)
    }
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

  // ======================= handler da rota =======================

  try {
    const user = e.auth
    if (!user || user.collection().name !== 'users') {
      return e.json(401, { ok: false, error: 'Sessão expirada. Faça login novamente.' })
    }

    // company do usuário via record (mesmo padrão de nfe_emitter_route.pb.js)
    let companyId = ''
    try {
      const userRec = $app.findRecordById('users', user.id)
      companyId = String(userRec.get('company') || user.company || '')
    } catch (errUser) {
      companyId = String(user.company || '')
    }

    // body via requestInfo().body (mesmo padrão da rota POST do emissor)
    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (errBody) {
      body = {}
    }

    const noteId = String(body.note_id || '')
    const saleId = String(body.sale_id || '')
    if (!noteId && !saleId) {
      return e.json(400, { ok: false, error: 'note_id ou sale_id é obrigatório.' })
    }

    // ---------- 1) carrega a nota (ou busca por sale_id) ----------
    let note = null
    if (noteId) {
      try {
        note = $app.findRecordById('nfe_notes', noteId)
      } catch {
        return e.json(404, { ok: false, error: 'Nota NFe não encontrada.' })
      }
    } else if (saleId) {
      // O rascunho da nota nasce em nfe_notes com sale_id apontando para a
      // venda; quando convertido de orçamento, sale_id é a venda gerada.
      let foundNotes = []
      try {
        foundNotes = $app.findRecordsByFilter(
          'nfe_notes',
          'sale_id = {:s} && company = {:c}',
          '-created',
          1,
          0,
          { s: saleId, c: companyId },
        )
      } catch (errNotes) {
        foundNotes = []
      }
      if (foundNotes.length === 0 && companyId) {
        // fallback legado: notas criadas sem company preenchido
        try {
          foundNotes = $app.findRecordsByFilter('nfe_notes', 'sale_id = {:s}', '-created', 1, 0, {
            s: saleId,
          })
        } catch (errNotes2) {
          foundNotes = []
        }
      }
      if (foundNotes && foundNotes.length > 0) {
        note = foundNotes[0]
      } else {
        // ---------- rascunho automático (idempotente por sale_id) ----------
        // O botão "Emitir NFe" transmite direto; se a venda ainda não tem nota,
        // o rascunho é criado AQUI (venda + itens + cliente + emitente) e a
        // transmissão segue normalmente. Nunca duplica: só cria quando a busca
        // acima (com e sem company) não encontrou nenhuma nota para a sale_id.
        const draftResult = createDraftNoteForSale(saleId, user, companyId)
        if (draftResult && draftResult.note) {
          note = draftResult.note
        } else {
          return e.json(draftResult && draftResult.status ? draftResult.status : 400, {
            ok: false,
            error:
              (draftResult && draftResult.error) ||
              'Não foi possível gerar o rascunho da NFe para esta venda.',
          })
        }
      }
    }

    if (!note) {
      return e.json(404, { ok: false, error: 'Nota NFe não encontrada.' })
    }

    if (companyId && note.get('company') !== companyId && note.get('user_id') !== user.id) {
      return e.json(403, { ok: false, error: 'Nota não pertence à sua empresa.' })
    }
    if (note.get('status') === 'autorizada') {
      return e.json(200, {
        ok: true,
        already: true,
        status: 'autorizada',
        message: 'Nota já autorizada.',
        chave: note.get('access_key') || '',
        protocolo: note.get('protocolo') || '',
      })
    }

    // ---------- 2) emissor + certificado ----------
    const emitterList = $app.findRecordsByFilter(
      'nfe_emitters',
      'company = {:c}',
      '-updated',
      1,
      0,
      { c: note.get('company') || user.company || '' },
    )
    if (emitterList.length === 0) {
      return e.json(400, {
        ok: false,
        error: 'Emissor NFe não configurado. Preencha a tela do emissor antes de transmitir.',
      })
    }
    const emitter = emitterList[0]
    const ambiente = emitter.get('ambiente') || 'homologacao'

    // Busca certificado NFe (kind='nfe' prioritário, fallback para certificado da empresa)
    let certList = $app.findRecordsByFilter(
      'nfse_certificates',
      'company = {:c} && kind = "nfe"',
      '-updated',
      1,
      0,
      { c: note.get('company') || user.company || '' },
    )
    if (certList.length === 0) {
      certList = $app.findRecordsByFilter('nfse_certificates', 'company = {:c}', '-updated', 1, 0, {
        c: note.get('company') || companyId,
      })
    }
    if (certList.length === 0) {
      return e.json(400, {
        ok: false,
        error: 'Certificado A1 (.pfx) não enviado. Faça o upload na tela do emissor NFe.',
      })
    }
    const certRec = certList[0]

    // Senha: vem no body da requisição (cert_password) ou decifrada do banco (password_enc)
    let passphrase = String(body.cert_password || body.password || '').trim()
    if (!passphrase) {
      passphrase = decryptStoredPassword(String(certRec.get('password_enc') || ''))
    }
    if (!passphrase) {
      return e.json(400, {
        ok: false,
        error: 'Informe a senha do certificado digital A1 para transmitir.',
      })
    }

    // Lê o .pfx do storage real
    let pfxData
    try {
      pfxData = resolveCertPfxBytes(certRec)
    } catch (errResolve) {
      return e.json(400, {
        ok: false,
        error: 'Falha ao acessar arquivo do certificado: ' + (errResolve.message || errResolve),
      })
    }

    // Converte pfx → PEM (key + cert) via openssl
    let pem
    try {
      pem = pfxBytesToPem(pfxData.bytes, passphrase)
    } catch (errPem) {
      return e.json(400, {
        ok: false,
        error:
          'Falha ao preparar o certificado (.pfx): ' +
          (errPem.message || errPem) +
          '. Verifique se a senha está correta.',
      })
    }

    // ---------- 3) monta o XML da NFe (modelo 55, leiaute 4.00) ----------
    let xmlOut
    try {
      xmlOut = buildNfeXml(note, emitter, ambiente)
    } catch (errXml) {
      return e.json(400, {
        ok: false,
        error: 'Falha ao montar o XML da NFe: ' + (errXml.message || errXml),
      })
    }

    // Assina (XMLDSig enveloped, RSA-SHA1) — pure JS
    let signed
    try {
      signed = signXml(xmlOut.xml, pem.key, pem.cert)
    } catch (errSign) {
      return e.json(400, {
        ok: false,
        error: 'Falha ao assinar o XML da NFe: ' + (errSign.message || errSign),
      })
    }

    // Grava o XML assinado + ambiente na nota ANTES de transmitir
    try {
      note.set('xml_enviado', signed)
      note.set('ambiente', ambiente)
      note.set('numero_tentativas', (Number(note.get('numero_tentativas')) || 0) + 1)
      if (!note.get('number')) note.set('number', String(xmlOut.numero))
      if (!note.get('series')) note.set('series', String(xmlOut.serie))
      note.set('status', 'processando')
      $app.save(note)
    } catch (errSave) {
      return e.json(500, {
        ok: false,
        error: 'Falha ao salvar o XML assinado na nota: ' + (errSave.message || errSave),
      })
    }

    // ---------- 4) SOAP NFeAutorizacao4 ----------
    const urls = sefazUrl(ambiente)
    const soap = buildSoapEnvelope(signed, urls)

    let soapResp
    try {
      soapResp = soapSend(urls.nfeAutorizacao, soap, pem, urls.action)
    } catch (errSoap) {
      // Erro de COMUNICAÇÃO (sem credenciamento na SEFAZ, timeout, rede): registra
      // como 'erro' na nota com motivo legível e responde 200 ok:false.
      const motivo = 'Erro de comunicação com a SEFAZ: ' + (errSoap.message || errSoap)
      try {
        note.set('status', 'erro')
        note.set('motivo_rejeicao', motivo)
        $app.save(note)
      } catch (saveErr) {
        return e.json(500, {
          ok: false,
          error: motivo + ' (e falha ao registrar: ' + (saveErr.message || saveErr) + ')',
        })
      }
      return e.json(200, {
        ok: false,
        status: 'erro',
        motivo: motivo,
        note_id: note.id,
      })
    }

    // ---------- 5) interpreta o retorno ----------
    const parsed = parseAutorizacaoRet(soapResp)
    try {
      if (parsed.cStat === '100' || parsed.cStat === '104') {
        note.set('status', 'autorizada')
        note.set('access_key', xmlOut.chave)
        note.set('protocolo', parsed.nProt || '')
        note.set('recibo_numero', parsed.nRec || '')
        note.set('motivo_rejeicao', '')
        note.set('codigo_rejeicao', '')
        $app.save(note)
        return e.json(200, {
          ok: true,
          status: 'autorizada',
          protocolo: parsed.nProt,
          chave: xmlOut.chave,
          note_id: note.id,
        })
      }

      const motivo =
        parsed.xMotivo ||
        (parsed.cStat
          ? 'Rejeição ' + parsed.cStat
          : 'Resposta inesperada da SEFAZ (ambiente homologação sem credenciamento?).')
      const isRejeitada = parsed.cStat && parsed.cStat !== '105'
      note.set('status', isRejeitada ? 'rejeitada' : 'erro')
      note.set('motivo_rejeicao', motivo)
      note.set('codigo_rejeicao', parsed.cStat || '')
      note.set('recibo_numero', parsed.nRec || '')
      $app.save(note)
      return e.json(200, {
        ok: false,
        status: note.get('status'),
        motivo: motivo,
        cStat: parsed.cStat,
        note_id: note.id,
      })
    } catch (errParseSave) {
      return e.json(500, {
        ok: false,
        error: 'Falha ao gravar o retorno da SEFAZ: ' + (errParseSave.message || errParseSave),
      })
    }
  } catch (errFatal) {
    return e.json(500, {
      ok: false,
      error: 'Erro interno na transmissão: ' + (errFatal.message || String(errFatal)),
    })
  }
})
