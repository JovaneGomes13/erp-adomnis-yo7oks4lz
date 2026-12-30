/**
 * ROTA /backend/v1/nfe/emitter e /backend/v1/nfe/certificate
 *
 * Suporte à tela de configuração do Emissor NFe e Certificado Digital A1.
 * Segue o padrão de segurança e criptografia de nfse_transmit_route e nfe_crypto.js.
 *
 * 0.0.375 — Parse do .pfx em JS puro (mesma família do pkcs12.js, SEM openssl,
 * que não existe na VM): quando há certificado salvo para a empresa, lê o
 * arquivo do storage, localiza o certificado X.509 embutido no PKCS#12 e extrai
 * titular (CN), CNPJ/CPF (OID 2.5.4.5 serialNumber ou sufixo do CN, padrão
 * ICP-Brasil) e validade (notAfter). Grava best-effort em nfse_certificates
 * (cert_subject_name / cert_subject_cnpj / cert_expires_at / parse_ok /
 * parse_error) e devolve no response. QUALQUER falha vira aviso (campo `aviso`)
 * — a rota NUNCA lança 500 por causa do parse.
 */

routerAdd('GET', '/backend/v1/nfe/emitter', (e) => {
  const user = e.auth
  if (!user) {
    return e.json(401, { ok: false, error: 'Não autenticado.' })
  }

  const userRec = $app.findRecordById('users', user.id)
  const companyId = userRec.get('company') || user.company || ''

  let companyData = null
  if (companyId) {
    try {
      const comp = $app.findRecordById('companies', companyId)
      companyData = {
        razao_social: comp.get('name') || '',
        cnpj: comp.get('cnpj') || '',
      }
    } catch (_) {}
  }

  // Busca configuração do emissor
  let emitter = null
  try {
    const list = $app.findRecordsByFilter('nfe_emitters', 'company = {:c}', '-updated', 1, 0, {
      c: companyId,
    })
    if (list.length > 0) {
      const em = list[0]
      emitter = {
        id: em.id,
        company: em.get('company'),
        ambiente: em.get('ambiente') || 'homologacao',
        serie: Number(em.get('serie')) || 1,
        proximo_numero: Number(em.get('proximo_numero')) || 1,
        regime_tributario: em.get('regime_tributario') || '1',
        crt: em.get('crt') || '1',
        ie: em.get('ie') || '',
        cst_padrao: em.get('cst_padrao') || '',
        csosn_padrao: em.get('csosn_padrao') || '102',
        origem_padrao: em.get('origem_padrao') || '0',
        cfop_padrao: em.get('cfop_padrao') || '5102',
        ncm_padrao: em.get('ncm_padrao') || '',
        aliquota_icms_padrao: Number(em.get('aliquota_icms_padrao')) || 0,
        razao_social: companyData ? companyData.razao_social : '',
        cnpj: companyData ? companyData.cnpj : '',
      }
    }
  } catch (_) {}

  // Busca certificado digital A1 (kind='nfe' ou fallback)
  let certificate = null
  let certificate_saved_password = false
  try {
    let certList = $app.findRecordsByFilter(
      'nfse_certificates',
      'company = {:c} && kind = "nfe"',
      '-updated',
      1,
      0,
      { c: companyId },
    )
    if (certList.length === 0) {
      certList = $app.findRecordsByFilter('nfse_certificates', 'company = {:c}', '-updated', 1, 0, {
        c: companyId,
      })
      // bug kind 0.0.377: registro gravado antes da correção pode estar com
      // kind='nfse' ou vazio — promove para 'nfe' (mesma empresa, mesma
      // coleção; arquivo e senha cifrada são reutilizados).
      if (certList.length > 0) {
        try {
          certList[0].set('kind', 'nfe')
          $app.save(certList[0])
        } catch (errPromove) {
          console.log('nfe/emitter: promoção de kind para nfe falhou — ' + errPromove)
        }
      }
    }
    if (certList.length > 0) {
      const cr = certList[0]
      const certFile = String(cr.get('cert_file') || '')

      // ---- Parse do .pfx em JS puro (sem openssl; nada aqui lança) ----------
      let certInfo = null
      let certAviso = ''
      if (certFile) {
        try {
          const toBytes = (raw) => {
            if (raw == null) return null
            if (typeof raw === 'string') {
              const out = new Array(raw.length)
              for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i) & 0xff
              return out
            }
            if (typeof raw.length === 'number') return raw
            return null
          }
          const derTLV = (buf, pos) => {
            const tag = buf[pos]
            let p = pos + 1
            let len = buf[p]
            p++
            if (len & 0x80) {
              const nb = len & 0x7f
              if (nb === 0 || nb > 4) throw new Error('comprimento DER inválido')
              len = 0
              for (let k = 0; k < nb; k++) len = len * 256 + buf[p++]
            }
            return { tag: tag, header: p, len: len, end: p + len }
          }
          const derChildren = (buf, pos, end) => {
            const out = []
            let p = pos
            while (p < end) {
              const t = derTLV(buf, p)
              out.push(t)
              p = t.end
            }
            return out
          }
          const utf8Decode = (buf, a, b) => {
            let out = ''
            let i = a
            while (i < b) {
              const c = buf[i]
              if (c < 0x80) {
                out += String.fromCharCode(c)
                i++
              } else if (c < 0xe0 && i + 1 < b) {
                out += String.fromCharCode(((c & 0x1f) << 6) | (buf[i + 1] & 0x3f))
                i += 2
              } else if (c < 0xf0 && i + 2 < b) {
                out += String.fromCharCode(
                  ((c & 0x0f) << 12) | ((buf[i + 1] & 0x3f) << 6) | (buf[i + 2] & 0x3f),
                )
                i += 3
              } else if (i + 3 < b) {
                const cp =
                  ((c & 0x07) << 18) |
                  ((buf[i + 1] & 0x3f) << 12) |
                  ((buf[i + 2] & 0x3f) << 6) |
                  (buf[i + 3] & 0x3f)
                const v = cp - 0x10000
                out += String.fromCharCode(0xd800 + (v >> 10), 0xdc00 + (v & 0x3ff))
                i += 4
              } else {
                i++
              }
            }
            return out
          }
          const derStrValue = (buf, t) => {
            if (t.tag === 0x1e) {
              // BMPString
              let s = ''
              for (let i = t.header; i + 1 < t.end; i += 2)
                s += String.fromCharCode(buf[i] * 256 + buf[i + 1])
              return s
            }
            // 0x0c UTF8String, 0x13 PrintableString, 0x14 T61String, 0x16 IA5String
            return utf8Decode(buf, t.header, t.end)
          }
          const oidOf = (buf, t) => {
            if (t.header >= t.end) return ''
            let s = Math.floor(buf[t.header] / 40) + '.' + (buf[t.header] % 40)
            let cur = 0
            for (let i = t.header + 1; i < t.end; i++) {
              cur = cur * 128 + (buf[i] & 0x7f)
              if (!(buf[i] & 0x80)) {
                s += '.' + cur
                cur = 0
              }
            }
            return s
          }
          const timeOf = (buf, t) => {
            let s = ''
            for (let i = t.header; i < t.end; i++) s += String.fromCharCode(buf[i])
            // UTCTime YYMMDDHHMMSSZ / GeneralizedTime YYYYMMDDHHMMSSZ
            if (t.tag === 0x17 && s.length >= 12)
              return '20' + s.slice(0, 2) + '-' + s.slice(2, 4) + '-' + s.slice(4, 6)
            if (t.tag === 0x18 && s.length >= 14)
              return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8)
            return ''
          }
          const isoToBr = (iso) => {
            const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
            return m ? m[3] + '/' + m[2] + '/' + m[1] : ''
          }
          // Localiza o MAIOR "30 82 ... 30 82 ... A0 03 ..." do blob — o
          // certificado do titular (os das CAs são menores). Funciona quando o
          // certSafeBag não está cifrado; se estiver, cai no aviso abaixo.
          const findLeafCert = (buf) => {
            let best = -1
            let bestLen = 0
            const n = buf.length
            for (let i = 0; i + 24 <= n; i++) {
              if (buf[i] !== 0x30 || buf[i + 1] !== 0x82) continue
              const outerLen = buf[i + 2] * 256 + buf[i + 3]
              if (outerLen < 100 || outerLen > 8192) continue
              if (i + 4 + outerLen > n) continue
              if (buf[i + 4] !== 0x30 || buf[i + 5] !== 0x82) continue
              const tbsLen = buf[i + 6] * 256 + buf[i + 7]
              if (i + 8 + tbsLen > i + 4 + outerLen) continue
              if (buf[i + 8] !== 0xa0 || buf[i + 9] !== 0x03) continue
              if (outerLen > bestLen) {
                best = i
                bestLen = outerLen
              }
            }
            return best < 0 ? null : { start: best, end: best + 4 + bestLen }
          }
          const parseCertDer = (buf, c) => {
            const tbs = derTLV(buf, c.start + 4)
            const kids = derChildren(buf, tbs.header, tbs.end)
            let serial = ''
            let seqIdx = 0
            let notAfter = ''
            const rdns = []
            for (let k = 0; k < kids.length; k++) {
              const t = kids[k]
              if (t.tag === 0x02 && !serial) {
                let s = ''
                for (let i = t.header; i < t.end; i++) s += String.fromCharCode(buf[i])
                serial = s
              } else if (t.tag === 0x30) {
                seqIdx++
                if (seqIdx === 3) {
                  // validity { notBefore, notAfter }
                  const vk = derChildren(buf, t.header, t.end)
                  notAfter = vk.length > 1 ? timeOf(buf, vk[1]) : ''
                } else if (seqIdx === 4) {
                  // subject (RDNSequence)
                  const sk = derChildren(buf, t.header, t.end)
                  for (let r = 0; r < sk.length; r++) {
                    let atvs = []
                    try {
                      atvs = derChildren(buf, sk[r].header, sk[r].end)
                    } catch (_) {}
                    for (let a = 0; a < atvs.length; a++) {
                      let pair = []
                      try {
                        pair = derChildren(buf, atvs[a].header, atvs[a].end)
                      } catch (_) {}
                      if (pair.length >= 2) {
                        rdns.push({ oid: oidOf(buf, pair[0]), val: derStrValue(buf, pair[1]) })
                      }
                    }
                  }
                }
              }
            }
            return { serial: serial, notAfter: notAfter, rdns: rdns }
          }
          const digitsOnly = (s) => String(s || '').replace(/\D/g, '')
          const extractInfo = (parsed) => {
            let cn = ''
            let cnpj = ''
            for (let i = 0; i < parsed.rdns.length; i++) {
              const r = parsed.rdns[i]
              if (r.oid === '2.5.4.3' && !cn) cn = r.val
              if (r.oid === '2.5.4.5') cnpj = digitsOnly(r.val)
            }
            if (!cnpj || cnpj.length < 11) {
              // Fallback padrão ICP-Brasil: CN "NOME:00000000000191"
              const m = /(\d{14}|\d{11})/.exec(cn || '')
              if (m) cnpj = m[1]
            }
            let titular = String(cn || '').trim()
            if (cnpj && titular.indexOf(cnpj) !== -1) {
              titular = titular
                .split(cnpj)
                .join('')
                .replace(/[:\-\s]+$/g, '')
                .trim()
            }
            return {
              titular: titular,
              cnpj: cnpj || '',
              validade: isoToBr(parsed.notAfter),
              notAfterIso: parsed.notAfter || '',
            }
          }
          // Lê o .pfx do storage — MESMAS convenções de caminho da rota
          // nfse/cert-test (pb_data/storage/<colId>/<recId>/<arquivo>).
          const readPfxBestEffort = () => {
            let colId = ''
            try {
              colId = String(cr.collectionId || '')
            } catch (_) {}
            if (!colId) {
              try {
                colId = String(cr.collection().id || '')
              } catch (_) {}
            }
            let basePath = ''
            try {
              basePath = String(cr.baseFilesPath() || '')
            } catch (_) {}
            const cands = []
            if (basePath) {
              cands.push('pb_data/' + basePath + '/' + certFile)
              cands.push(basePath + '/' + certFile)
            }
            if (colId) cands.push('pb_data/storage/' + colId + '/' + cr.id + '/' + certFile)
            cands.push('storage/' + certFile)
            for (let i = 0; i < cands.length; i++) {
              try {
                const b = $os.readFile(cands[i])
                if (b && (typeof b.length !== 'number' || b.length > 0)) return b
              } catch (_) {}
            }
            return null
          }

          const raw = readPfxBestEffort()
          if (!raw) {
            certAviso =
              'Arquivo do certificado não encontrado no servidor — reenvie o .pfx nesta tela.'
          } else {
            const buf = toBytes(raw)
            const c = buf ? findLeafCert(buf) : null
            if (!c) {
              certAviso =
                'Não foi possível ler os dados do titular deste .pfx (certificado embutido cifrado ou arquivo inválido) — a transmissão usa a senha salva normalmente.'
            } else {
              const parsed = parseCertDer(buf, c)
              const info = extractInfo(parsed)
              certInfo = info
              const faltando = []
              if (!info.titular) faltando.push('titular')
              if (!info.cnpj) faltando.push('CNPJ/CPF')
              if (!info.validade) faltando.push('validade')
              if (faltando.length > 0) {
                certAviso =
                  'Certificado lido parcialmente — ' + faltando.join(', ') + ' não encontrado(s).'
              }
            }
          }
        } catch (errParse) {
          certAviso =
            'Falha ao ler o certificado: ' +
            String(errParse && errParse.message ? errParse.message : errParse).slice(0, 160)
          console.log('nfe/emitter: parse do .pfx falhou — ' + certAviso)
        }
        if (certInfo || certAviso) {
          console.log(
            'nfe/emitter: parse pfx — titular=' +
              (certInfo ? certInfo.titular : '') +
              ' cnpj=' +
              (certInfo ? certInfo.cnpj : '') +
              ' validade=' +
              (certInfo ? certInfo.validade : '') +
              ' aviso=' +
              certAviso,
          )
          // Persistência best-effort (nunca lança; campo inexistente é ignorado).
          // Dados só sobrescrevem quando o parse LEU algo — falha não apaga o
          // que já estava gravado.
          if (certInfo) {
            try {
              cr.set('cert_subject_name', certInfo.titular || '')
            } catch (_) {}
            try {
              cr.set('cert_subject_cnpj', certInfo.cnpj || '')
            } catch (_) {}
            try {
              cr.set('cert_expires_at', certInfo.notAfterIso + ' 12:00:00.000Z')
            } catch (_) {}
          }
          try {
            cr.set('parse_ok', !!certInfo && !certAviso)
          } catch (_) {}
          try {
            cr.set('parse_error', certAviso)
          } catch (_) {}
          try {
            $app.save(cr)
          } catch (errSave) {
            console.log('nfe/emitter: persistência do parse falhou — ' + errSave)
          }
        }
      }

      certificate = {
        id: cr.id,
        cert_filename: cr.get('cert_filename') || certFile || 'certificado.pfx',
        cert_expires_at: cr.get('cert_expires_at') || '',
        parse_ok: !!cr.get('parse_ok'),
        titular: certInfo ? certInfo.titular : '',
        cnpj: certInfo ? certInfo.cnpj : '',
        validade: certInfo ? certInfo.validade : '',
        aviso: certAviso,
        updated: cr.get('updated') || '',
      }
      certificate_saved_password = !!cr.get('password_enc')
    }
  } catch (_) {}

  return e.json(200, {
    ok: true,
    emitter,
    company: companyData,
    certificate,
    certificate_saved_password,
  })
})

routerAdd('POST', '/backend/v1/nfe/emitter', (e) => {
  const user = e.auth
  if (!user) {
    return e.json(401, { ok: false, error: 'Não autenticado.' })
  }

  const userRec = $app.findRecordById('users', user.id)
  const companyId = userRec.get('company') || user.company || ''
  if (!companyId) {
    return e.json(400, { ok: false, error: 'Empresa do usuário não identificada.' })
  }

  let body = {}
  try {
    body = e.requestInfo().body || {}
  } catch (_) {}

  const emitterInput = body.emitter || body || {}

  let emitterRec = null
  try {
    const list = $app.findRecordsByFilter('nfe_emitters', 'company = {:c}', '-updated', 1, 0, {
      c: companyId,
    })
    if (list.length > 0) {
      emitterRec = list[0]
    }
  } catch (_) {}

  if (!emitterRec) {
    const col = $app.findCollectionByNameOrId('nfe_emitters')
    emitterRec = new Record(col)
    emitterRec.set('company', companyId)
  }

  if (emitterInput.ambiente !== undefined) emitterRec.set('ambiente', emitterInput.ambiente)
  if (emitterInput.serie !== undefined) emitterRec.set('serie', Number(emitterInput.serie) || 1)
  if (emitterInput.proximo_numero !== undefined)
    emitterRec.set('proximo_numero', Number(emitterInput.proximo_numero) || 1)
  if (emitterInput.regime_tributario !== undefined)
    emitterRec.set('regime_tributario', String(emitterInput.regime_tributario))
  if (emitterInput.crt !== undefined) emitterRec.set('crt', String(emitterInput.crt))
  if (emitterInput.ie !== undefined) emitterRec.set('ie', String(emitterInput.ie || ''))
  if (emitterInput.cst_padrao !== undefined)
    emitterRec.set('cst_padrao', String(emitterInput.cst_padrao || ''))
  if (emitterInput.csosn_padrao !== undefined)
    emitterRec.set('csosn_padrao', String(emitterInput.csosn_padrao || '102'))
  if (emitterInput.origem_padrao !== undefined)
    emitterRec.set('origem_padrao', String(emitterInput.origem_padrao || '0'))
  if (emitterInput.cfop_padrao !== undefined)
    emitterRec.set('cfop_padrao', String(emitterInput.cfop_padrao || '5102'))
  if (emitterInput.ncm_padrao !== undefined)
    emitterRec.set('ncm_padrao', String(emitterInput.ncm_padrao || ''))
  if (emitterInput.aliquota_icms_padrao !== undefined)
    emitterRec.set('aliquota_icms_padrao', Number(emitterInput.aliquota_icms_padrao) || 0)

  $app.save(emitterRec)

  return e.json(200, {
    ok: true,
    emitter: {
      id: emitterRec.id,
      company: emitterRec.get('company'),
      ambiente: emitterRec.get('ambiente') || 'homologacao',
      serie: Number(emitterRec.get('serie')) || 1,
      proximo_numero: Number(emitterRec.get('proximo_numero')) || 1,
      regime_tributario: emitterRec.get('regime_tributario') || '1',
      crt: emitterRec.get('crt') || '1',
      ie: emitterRec.get('ie') || '',
      cst_padrao: emitterRec.get('cst_padrao') || '',
      csosn_padrao: emitterRec.get('csosn_padrao') || '102',
      origem_padrao: emitterRec.get('origem_padrao') || '0',
      cfop_padrao: emitterRec.get('cfop_padrao') || '5102',
      ncm_padrao: emitterRec.get('ncm_padrao') || '',
      aliquota_icms_padrao: Number(emitterRec.get('aliquota_icms_padrao')) || 0,
    },
  })
})
