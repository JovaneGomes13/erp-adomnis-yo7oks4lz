// ============================================================================
// pkcs12.js — Parser PKCS#12 (.pfx) em JavaScript puro (2026-12-22)
//
// OBJETIVO: substituir a chamada ao executável `openssl` na extração de
// chave privada + certificado de arquivos .pfx A1 (ICP-Brasil), porque a VM
// do Skip Cloud NÃO possui openssl no PATH.
//
// Este arquivo foi escrito para ser EMBUTIDO (copiado) dentro do hook
// nfe_transmit_route.pb.js — em pb_hooks NÃO usar require(): módulos sem
// sufixo .pb.js não chegam ao ${__hooks} e o require morre com
// "Invalid module" (status 0). A rota é autocontida (helpers inline).
//
// Implementa (fontes primárias):
//  - RFC 5652 (CMS/PKCS#7)  — ContentInfo, SignedData (certificados),
//  - RFC 7292 (PKCS#12)     — MAC, KDF (id-PBKDF2 e PKCS12-PBE), safe bags
//  - RFC 2268 (RC2)         — PITABLE, key expansion, mix/mash + vetores
//  - RFC 1321 (MD5)         — PBES1 pbeWithMD5And3DES
//  - FIPS 46-3 (DES/3DES)   — IP, PC-1, PC-2, E, P, S-boxes + vetores
//  - RFC 8018 (PBES2/PBKDF2)- PBKDF2-HMAC-SHA1/SHA256, aes128/192/256-CBC
//  - RFC 6234 (SHA-1/SHA-2) — hashes pura e em HMAC
//  - RFC 5280 (X.509)       — parse do certificado (Certificate, TBSCert)
//  - RFC 5958/RFC 5208      — PrivateKeyInfo (PKCS#8) e encrypted PrivateKey
//
// JSVM: sem BigInt, sem getters, sem arrow functions, sem spread, sem
// template literals, sem Map/Set, sem atob/btoa (usados os helpers locais).
// ============================================================================

// ------------------------- ASN.1 / DER básico -------------------------------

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

// Itera os filhos de um elemento construído (SEQUENCE/SET) de der[offset..]
function asn1Children(der, el) {
  const out = []
  let cur = el.valueStart
  const end = el.nextStart
  while (cur < end) {
    const ch = asn1Read(der, cur)
    out.push(ch)
    cur = ch.nextStart
  }
  return out
}

function asn1OidToString(der, el) {
  const bytes = der.slice(el.valueStart, el.nextStart)
  const parts = []
  const first = bytes[0]
  parts.push(Math.floor(first / 40) > 2 ? 2 : Math.floor(first / 40))
  parts.push(first % 40)
  let acc = 0
  for (let i = 1; i < bytes.length; i++) {
    const b = bytes[i]
    if (b & 0x80) {
      acc = acc * 128 + (b & 0x7f)
    } else {
      acc = acc * 128 + b
      parts.push(acc)
      acc = 0
    }
  }
  return parts.join('.')
}

function asn1OidFrom(s) {
  const parts = String(s).split('.')
  const out = []
  for (let i = 0; i < parts.length; i++) {
    const v = Number(parts[i]) || 0
    if (i === 0) {
      out.push(v * 40 + (Number(parts[1]) || 0))
      ri
    } else if (i === 1) {
      continue
    } else {
      if (v === 0) {
        out.push(0)
      } else {
        const b = []
        let x = v
        while (x > 0) {
          b.unshift(x & 0x7f)
          x = x >> 7
        }
        for (let j = 0; j < b.length - 1; j++) b[j] |= 0x80
        for (let j = 0; j < b.length; j++) out.push(b[j])
      }
    }
  }
  return out
}
