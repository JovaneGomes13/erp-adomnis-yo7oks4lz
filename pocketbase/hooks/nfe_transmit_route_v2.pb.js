/**
 * ROTA /backend/v1/nfe/transmit — v2 (passo 3: cascatas município/bairro)
 *
 * Reconstrução em partes do hook de transmissão de NFe. Esta rodada (passo 5)
 * MONTA o envelope <NFe><infNFe Id="NFe{chave}"><ide>…</ide><emit>…</emit>,
 * valida a chave de acesso (44 dígitos + cDV módulo 11), roda o LINT do
 * leiaute 4.00 (checklist de pendências nomeadas ANTES de qualquer envio),
 * grava EVIDENCIAS no nfe_diag e responde com o resultado da montagem.
 *
 * NÃO transmite à SEFAZ e NÃO assina o XML (passos seguintes).
 * Fonte de referência das fórmulas: commit 769473f (0.0.360).
 *
 * 0.0.386 — PLANO C (definitivo): o parser PKCS#12 (.pfx) está EMBUTIDO neste
 * arquivo, no topo (antes do routerAdd). Sem require de módulo externo, sem
 * segundo arquivo: o deployer provou não conseguir entregar módulos separados
 * (pkcs12.pb.js chegou truncado/sem exports; p12certlib.pb.js nem chegou ao
 * disco do runtime). O parser tem self-test de carga que roda no boot e loga
 * "[p12inline] selftest ok" — prova de que o código inline chegou inteiro.
 *
 * PocketBase JSVM: a rota fica DENTRO do callback (o runtime pode não enxergar
 * declarações de topo a partir de callbacks); por isso o acesso ao parser
 * inline usa typeof na referência direta COM fallback por globalThis.
 */

// ============================================================================
// PARSER PKCS#12 (.pfx) — EMBUTIDO (0.0.386, Plano C)
// Cópia integral do parser de pocketbase/hooks/p12certlib.pb.js (mesmo código
// de pkcs12.pb.js), como código local deste hook. NENHUM require externo.
//
// Implementa (fontes primárias):
//  - RFC 5652 (CMS/PKCS#7)   — ContentInfo, SignedData (certificados)
//  - RFC 7292 (PKCS#12)      — MAC, KDF PKCS12, PKCS12-PBE, safe bags
//  - RFC 8018 (PBES2/PBKDF2) — PBKDF2-HMAC-SHA1/SHA256, aes128/192/256-CBC
//  - RFC 2268 (RC2)          — PITABLE, key expansion, mix/mash (CBC) + vetores
//  - FIPS 46-3 (DES/3DES)    — IP, PC-1, PC-2, E, P, S-boxes
//  - RFC 1321 (MD5)          — PBES1 pbeWithMD5And3DES
//  - RFC 6234 (SHA-1/SHA-2)  — hashes pura e em HMAC
//  - RFC 5280/5958/5208      — X.509, PrivateKeyInfo (PKCS#8), encrypted PK
//
// JSVM: sem BigInt literais, sem getters/setters (exceto prototypes), sem
// arrow functions, sem spread, sem template literals, sem Map/Set.
// btoa/atob existem no goja moderno (usados pelos helpers locais b64Of).
// ============================================================================

// ------------------------- ASN.1 / DER básico -------------------------------

function asn1Read(der, offset) {
  const tag = der[offset]
  let len = der[offset + 1]
  let valueStart = offset + 2
  if (len & 0x80) {
    const nBytes = len & 0x7f
    if (nBytes === 0) return { tag: tag, len: 0, valueStart: offset + 2, nextStart: offset + 2 }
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
  if (first < 40) {
    parts.push(0, first)
  } else if (first < 80) {
    parts.push(1, first - 40)
  } else {
    parts.push(2, first - 80)
  }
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

function asn1BytesOf(der, el) {
  return der.slice(el.valueStart, el.nextStart)
}

// ------------------------------ SHA-1 (RFC 6234) ----------------------------

function SHA1() {
  this.h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
  this.bytes = []
}
SHA1.prototype.update = function (s) {
  for (let i = 0; i < s.length; i++) this.bytes.push(s.charCodeAt(i) & 0xff)
  return this
}
SHA1.prototype.updateBytes = function (a) {
  for (let i = 0; i < a.length; i++) this.bytes.push(a[i] & 0xff)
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
    const a0 = h[0],
      b0 = h[1],
      c0 = h[2],
      d0 = h[3],
      e0 = h[4]
    let a = a0,
      b = b0,
      c = c0,
      d = d0,
      e = e0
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
  for (let i = 0; i < 5; i++)
    out.push((h[i] >>> 24) & 0xff, (h[i] >>> 16) & 0xff, (h[i] >>> 8) & 0xff, h[i] & 0xff)
  return out
}

function sha1RawBytes(bytes) {
  return new SHA1().updateBytes(bytes).digest()
}

// ------------------------------- SHA-256 (RFC 6234) -------------------------

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x39c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]

function sha256RawBytes(bytes) {
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x5be0cd19, 0x1f83d9ab,
  ]
  const msg = bytes.slice()
  const bitLen = msg.length * 8
  msg.push(0x80)
  while (msg.length % 64 !== 56) msg.push(0)
  // 64-bit big-endian length via 32-bit halves (JSVM-safe)
  const hi = Math.floor(bitLen / 0x100000000)
  const lo = bitLen >>> 0
  msg.push((hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff)
  msg.push((lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff)
  const w = new Array(64)
  for (let i = 0; i < msg.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] =
        (msg[i + t * 4] << 24) |
        (msg[i + t * 4 + 1] << 16) |
        (msg[i + t * 4 + 2] << 8) |
        msg[i + t * 4 + 3]
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr32(w[t - 15], 7) ^ rotr32(w[t - 15], 18) ^ (w[t - 15] >>> 3)
      const s1 = rotr32(w[t - 2], 17) ^ rotr32(w[t - 2], 19) ^ (w[t - 2] >>> 10)
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0
    }
    let a = h[0],
      b = h[1],
      c = h[2],
      d = h[3],
      e = h[4],
      f = h[5],
      g = h[6],
      hh = h[7]
    for (let t = 0; t < 64; t++) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (hh + S1 + ch + SHA256_K[t] + w[t]) | 0
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) | 0
      hh = g
      g = f
      f = e
      e = (d + temp1) | 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) | 0
    }
    h[0] = (h[0] + a) | 0
    h[1] = (h[1] + b) | 0
    h[2] = (h[2] + c) | 0
    h[3] = (h[3] + d) | 0
    h[4] = (h[4] + e) | 0
    h[5] = (h[5] + f) | 0
    h[6] = (h[6] + g) | 0
    h[7] = (h[7] + hh) | 0
  }
  const out = []
  for (let i = 0; i < 8; i++)
    out.push((h[i] >>> 24) & 0xff, (h[i] >>> 16) & 0xff, (h[i] >>> 8) & 0xff, h[i] & 0xff)
  return out
}

function rotr32(x, n) {
  return ((x >>> n) | (x << (32 - n))) >>> 0
}

// ------------------------------ HMAC (FIPS 198) -----------------------------

function hmacHash(hashFn, blockSize, key, message) {
  let k = key.slice()
  if (k.length > blockSize) k = hashFn(k)
  while (k.length < blockSize) k.push(0)
  const oKey = []
  const iKey = []
  for (let i = 0; i < blockSize; i++) {
    oKey.push(k[i] ^ 0x5c)
    iKey.push(k[i] ^ 0x36)
  }
  return hashFn(oKey.concat(hashFn(iKey.concat(message))))
}

function hmacSha1(key, msg) {
  return hmacHash(sha1RawBytes, 64, key, msg)
}
function hmacSha256(key, msg) {
  return hmacHash(sha256RawBytes, 64, key, msg)
}

// ------------------------------- MD5 (RFC 1321) -----------------------------

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14,
  20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6,
  10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]
const MD5_K = [
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
  0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
  0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
  0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
  0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
  0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
  0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8fccc92, 0xffeff47d, 0x85845dd1,
  0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
]

function md5RawBytes(bytes) {
  const msg = bytes.slice()
  const bitLen = msg.length * 8
  msg.push(0x80)
  while (msg.length % 64 !== 56) msg.push(0)
  const hi = Math.floor(bitLen / 0x100000000)
  const lo = bitLen >>> 0
  msg.push(lo & 0xff, (lo >>> 8) & 0xff, (lo >>> 16) & 0xff, (lo >>> 24) & 0xff)
  msg.push(hi & 0xff, (hi >>> 8) & 0xff, (hi >>> 16) & 0xff, (hi >>> 24) & 0xff)
  let a0 = 0x67452301,
    b0 = 0xefcdab89,
    c0 = 0x98badcfe,
    d0 = 0x10325476
  const w = new Array(16)
  for (let i = 0; i < msg.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] =
        msg[i + t * 4] |
        (msg[i + t * 4 + 1] << 8) |
        (msg[i + t * 4 + 2] << 16) |
        (msg[i + t * 4 + 3] << 24)
    }
    let a = a0,
      b = b0,
      c = c0,
      d = d0
    for (let t = 0; t < 64; t++) {
      let f, g
      if (t < 16) {
        f = (b & c) | (~b & d)
        g = t
      } else if (t < 32) {
        f = (d & b) | (~d & c)
        g = (5 * t + 1) % 16
      } else if (t < 48) {
        f = b ^ c ^ d
        g = (3 * t + 5) % 16
      } else {
        f = c ^ (b | ~d)
        g = (7 * t) % 16
      }
      const tmp = d
      d = c
      c = b
      const x = (a + f + MD5_K[t] + w[g]) | 0
      b = (b + ((x << MD5_S[t]) | (x >>> (32 - MD5_S[t])))) | 0
      a = tmp
    }
    a0 = (a0 + a) | 0
    b0 = (b0 + b) | 0
    c0 = (c0 + c) | 0
    d0 = (d0 + d) | 0
  }
  const out = []
  const regs = [a0, b0, c0, d0]
  for (let i = 0; i < 4; i++)
    out.push(
      regs[i] & 0xff,
      (regs[i] >>> 8) & 0xff,
      (regs[i] >>> 16) & 0xff,
      (regs[i] >>> 24) & 0xff,
    )
  return out
}

// ------------------------------- DES / 3DES (FIPS 46-3) ----------------------

const DES_IP = [
  58, 50, 42, 34, 26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4, 62, 54, 46, 38, 30, 22, 14, 6, 64,
  56, 48, 40, 32, 24, 16, 8, 57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3, 61, 53,
  45, 37, 29, 21, 13, 5, 63, 55, 47, 39, 31, 23, 15, 7,
]
const DES_FP = [
  40, 8, 48, 16, 56, 24, 64, 32, 39, 7, 47, 15, 55, 23, 63, 31, 38, 6, 46, 14, 54, 22, 62, 30, 37,
  5, 45, 13, 53, 21, 61, 29, 36, 4, 44, 12, 52, 20, 60, 28, 35, 3, 43, 11, 51, 19, 59, 27, 34, 2,
  42, 10, 50, 18, 58, 26, 33, 1, 41, 9, 49, 17, 57, 25,
]
const DES_PC1 = [
  57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2, 59, 51, 43, 35, 27, 19, 11, 3, 60,
  52, 44, 36, 63, 55, 47, 39, 31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37, 29, 21,
  13, 5, 28, 20, 12, 4,
]
const DES_PC2 = [
  14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10, 23, 19, 12, 4, 26, 8, 16, 7, 27, 20, 13, 2, 41, 52,
  31, 37, 47, 55, 30, 40, 51, 45, 33, 48, 44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32,
]
const DES_E = [
  32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 12, 13, 12, 13, 14, 15, 16, 17, 16, 17, 18, 19,
  20, 21, 20, 21, 22, 23, 24, 25, 24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1,
]
const DES_P = [
  16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10, 2, 8, 24, 14, 32, 27, 3, 9, 19, 13,
  30, 6, 22, 11, 4, 25,
]
const DES_SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]
const DES_SBOX = [
  [
    14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7, 0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11,
    9, 5, 3, 8, 4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0, 15, 12, 8, 2, 4, 9, 1, 7, 5,
    11, 3, 14, 10, 0, 6, 13,
  ],
  [
    15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10, 3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10,
    6, 9, 11, 5, 0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15, 13, 8, 10, 1, 3, 15, 4, 2,
    11, 6, 7, 12, 0, 5, 14, 9,
  ],
  [
    10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8, 13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12,
    11, 15, 1, 13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7, 1, 10, 13, 0, 6, 9, 8, 7, 4,
    15, 14, 3, 11, 5, 2, 12,
  ],
  [
    7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15, 13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1,
    10, 14, 9, 10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4, 3, 15, 0, 6, 10, 1, 13, 8, 9,
    4, 5, 11, 12, 7, 2, 14,
  ],
  [
    2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9, 14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10,
    3, 9, 8, 6, 4, 2, 1, 11, 10, 13, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6, 1, 4, 11, 13, 12, 3,
    7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12,
  ],
  [
    12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11, 10, 15, 4, 2, 7, 12, 9, 5, 6, 11, 1, 3,
    11, 12, 0, 5, 9, 5, 6, 3, 4, 2, 14, 11, 6, 7, 12, 0, 13, 10, 8, 15, 1, 4, 2, 8, 9, 15, 5, 3, 12,
    13, 7, 0, 14, 10, 0, 6,
  ],
  [
    4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1, 13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12,
    2, 15, 8, 6, 1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7, 9,
    5, 0, 15, 14, 2, 3, 12,
  ],
  [
    13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7, 1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11,
    0, 14, 9, 2, 7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8, 2, 1, 14, 7, 4, 10, 8, 13,
    15, 12, 9, 0, 3, 5, 6, 11,
  ],
]

function desPermute(bits, table) {
  const out = []
  for (let i = 0; i < table.length; i++) out.push(bits[table[i] - 1])
  return out
}

function desXor(a, b) {
  const out = []
  for (let i = 0; i < a.length; i++) out.push(a[i] ^ b[i])
  return out
}

function desRotLeft(bits, n) {
  const out = bits.slice(n).concat(bits.slice(0, n))
  return out
}

function desSubkeys(keyBytes) {
  const bits = []
  for (let i = 0; i < keyBytes.length; i++) {
    const b = keyBytes[i]
    for (let j = 7; j >= 0; j--) bits.push((b >> j) & 1)
  }
  const pc1 = desPermute(bits, DES_PC1)
  let c = pc1.slice(0, 28)
  let d = pc1.slice(28)
  const subkeys = []
  for (let r = 0; r < 16; r++) {
    c = desRotLeft(c, DES_SHIFTS[r])
    d = desRotLeft(d, DES_SHIFTS[r])
    subkeys.push(desPermute(c.concat(d), DES_PC2))
  }
  return subkeys
}

function desSboxOut(bits48) {
  const out = []
  for (let s = 0; s < 8; s++) {
    const chunk = bits48.slice(s * 6, s * 6 + 6)
    const row = chunk[0] * 2 + chunk[5]
    const col = chunk[1] * 8 + chunk[2] * 4 + chunk[3] * 2 + chunk[4]
    const v = DES_SBOX[s][row * 16 + col]
    out.push((v >> 3) & 1, (v >> 2) & 1, (v >> 1) & 1, v & 1)
  }
  return out
}

function desBlock(keyBytes, blockBytes, decrypt) {
  const subkeys = desSubkeys(keyBytes)
  const bits = []
  for (let i = 0; i < 8; i++) {
    const b = blockBytes[i]
    for (let j = 7; j >= 0; j--) bits.push((b >> j) & 1)
  }
  const ip = desPermute(bits, DES_IP)
  let L = ip.slice(0, 32)
  let R = ip.slice(32)
  for (let r = 0; r < 16; r++) {
    const sk = decrypt ? subkeys[15 - r] : subkeys[r]
    const exp = desPermute(R, DES_E)
    const x = desXor(exp, sk)
    const s = desSboxOut(x)
    const p = desPermute(s, DES_P)
    const newR = desXor(L, p)
    L = R
    R = newR
  }
  const pre = R.concat(L)
  const fp = desPermute(pre, DES_FP)
  const out = []
  for (let i = 0; i < 8; i++) {
    let v = 0
    for (let j = 0; j < 8; j++) v = v * 2 + fp[i * 8 + j]
    out.push(v & 0xff)
  }
  return out
}

function des3DecryptBlock(keyBytes, blockBytes) {
  const k1 = keyBytes.slice(0, 8)
  const k2 = keyBytes.slice(8, 16)
  // 2-key 3DES (16 bytes): a terceira chave repete a primeira
  const k3 = keyBytes.length >= 24 ? keyBytes.slice(16, 24) : k1
  let b = desBlock(k3, blockBytes, true)
  b = desBlock(k2, b, false)
  b = desBlock(k1, b, true)
  return b
}

function des3EncryptBlock(keyBytes, blockBytes) {
  const k1 = keyBytes.slice(0, 8)
  const k2 = keyBytes.slice(8, 16)
  const k3 = keyBytes.length >= 24 ? keyBytes.slice(16, 24) : k1
  let b = desBlock(k1, blockBytes, false)
  b = desBlock(k2, b, true)
  b = desBlock(k3, b, false)
  return b
}

// blockFn(blockBytes) descriptografa UM bloco; o XOR do CBC é feito aqui.
function cbcDecrypt(blockFn, blockSize, cipherBytes, ivBytes) {
  const out = []
  let prev = ivBytes.slice()
  for (let i = 0; i + blockSize <= cipherBytes.length; i += blockSize) {
    const block = cipherBytes.slice(i, i + blockSize)
    const dec = blockFn(block)
    for (let j = 0; j < blockSize; j++) out.push(dec[j] ^ prev[j])
    prev = block
  }
  return out
}

function cbcEncrypt(blockFn, blockSize, plainBytes, ivBytes) {
  const out = []
  let prev = ivBytes.slice()
  for (let i = 0; i + blockSize <= plainBytes.length; i += blockSize) {
    const block = []
    for (let j = 0; j < blockSize; j++) block.push(plainBytes[i + j] ^ prev[j])
    prev = blockFn(block, [])
    for (let j = 0; j < blockSize; j++) out.push(prev[j])
  }
  return out
}

// ------------------------------- RC2 (RFC 2268) ------------------------------

const RC2_PITABLE = [
  0xd9, 0x78, 0xf9, 0xc4, 0x19, 0xdd, 0xb5, 0xed, 0x28, 0xe9, 0xfd, 0x79, 0x4a, 0xa0, 0xd8, 0x9d,
  0xc6, 0x7e, 0x37, 0x83, 0x2b, 0x76, 0x53, 0x8e, 0x62, 0x4c, 0x64, 0x88, 0x44, 0x8b, 0xfb, 0xa2,
  0x17, 0x9a, 0x59, 0xf5, 0x87, 0xb3, 0x4f, 0x13, 0x61, 0x45, 0x6d, 0x8d, 0x09, 0x81, 0x7d, 0x32,
  0xbd, 0x8f, 0x40, 0xeb, 0x86, 0xb7, 0x7b, 0x0b, 0xf0, 0x95, 0x21, 0x22, 0x5c, 0x6b, 0x4e, 0x82,
  0x54, 0xd6, 0x65, 0x93, 0xce, 0x60, 0xb2, 0x1c, 0x73, 0x56, 0xc0, 0x14, 0xa7, 0x8c, 0xf1, 0xdc,
  0x12, 0x75, 0xca, 0x1f, 0x3b, 0xbe, 0xe4, 0xd1, 0x42, 0x3d, 0xd4, 0x30, 0xa3, 0x3c, 0xb6, 0x26,
  0x6f, 0xbf, 0x0e, 0xda, 0x46, 0x69, 0x07, 0x57, 0x27, 0xf2, 0x1d, 0x9b, 0xbc, 0x94, 0x43, 0x03,
  0xf8, 0x11, 0xc7, 0xf6, 0x90, 0xef, 0x3e, 0xe7, 0x06, 0xc3, 0xd5, 0x2f, 0xc8, 0x66, 0x1e, 0xd7,
  0x08, 0xe8, 0xea, 0xde, 0x80, 0x52, 0xee, 0xf7, 0x84, 0xaa, 0x72, 0xac, 0x35, 0x4d, 0x6a, 0x2a,
  0x96, 0x1a, 0xd2, 0x71, 0x5a, 0x15, 0x49, 0x74, 0x4b, 0x9f, 0xd0, 0x5e, 0x04, 0x18, 0xa4, 0xec,
  0xc2, 0x0e, 0x41, 0x6e, 0x0f, 0x51, 0xcb, 0xcc, 0x24, 0x91, 0xaf, 0x50, 0xa1, 0xf4, 0x70, 0x39,
  0x99, 0x7c, 0x3a, 0x85, 0x23, 0xb8, 0xb4, 0x7a, 0xfc, 0x02, 0x36, 0x5b, 0x25, 0x55, 0x97, 0x31,
  0x2d, 0x5d, 0xfa, 0x98, 0xe3, 0x8a, 0x92, 0xae, 0x05, 0xdf, 0x29, 0x10, 0x67, 0x6c, 0xba, 0xc9,
  0xd3, 0x00, 0xe6, 0xcf, 0xe1, 0x9e, 0xa8, 0x2c, 0x63, 0x16, 0x01, 0x3f, 0x58, 0xe2, 0x89, 0xa9,
  0x0d, 0x38, 0x34, 0x1b, 0xab, 0x33, 0xff, 0xb0, 0xbb, 0x48, 0x0c, 0x5f, 0xb9, 0xb1, 0xcd, 0x2e,
  0xc5, 0xf3, 0xdb, 0x47, 0xe5, 0xa5, 0x9c, 0x77, 0x0a, 0xa6, 0x20, 0x68, 0xfe, 0x7f, 0xc1, 0xad,
]

function rc2ExpandKey(keyBytes, effKeyBits) {
  const T = keyBytes.length
  const L = new Array(128)
  for (let i = 0; i < T; i++) L[i] = keyBytes[i]
  for (let i = T; i < 128; i++) L[i] = RC2_PITABLE[(L[i - 1] + L[i - T]) & 0xff]
  const T8 = Math.floor((effKeyBits + 7) / 8)
  let TM = 255
  if (effKeyBits < T8 * 8) TM = 255 - Math.pow(2, T8 * 8 - effKeyBits) + 1
  L[128 - T8] = RC2_PITABLE[L[128 - T8] & TM]
  for (let i = 127 - T8; i >= 0; i--) L[i] = RC2_PITABLE[(L[i + 1] ^ L[i + T8]) & 0xff]
  const K = new Array(64)
  for (let i = 0; i < 64; i++) K[i] = L[2 * i] + 256 * L[2 * i + 1]
  return K
}

function rc2Rol16(x, n) {
  x = x & 0xffff
  return ((x << n) | (x >>> (16 - n))) & 0xffff
}

function rc2Ror16(x, n) {
  x = x & 0xffff
  return ((x >>> n) | (x << (16 - n))) & 0xffff
}

function rc2EncryptBlock(K, blockBytes) {
  const R = [
    blockBytes[0] + 256 * blockBytes[1],
    blockBytes[2] + 256 * blockBytes[3],
    blockBytes[4] + 256 * blockBytes[5],
    blockBytes[6] + 256 * blockBytes[7],
  ]
  let j = 0
  const s = [1, 2, 3, 5]
  function mixRound() {
    for (let i = 0; i < 4; i++) {
      const p = (i + 3) % 4
      const pp = (i + 2) % 4
      const ppp = (i + 1) % 4
      R[i] = (R[i] + K[j] + (R[p] & R[pp]) + (~R[p] & R[ppp])) & 0xffff
      j = j + 1
      R[i] = rc2Rol16(R[i], s[i])
    }
  }
  function mashRound() {
    for (let i = 0; i < 4; i++) {
      R[i] = (R[i] + K[R[(i + 3) % 4] & 63]) & 0xffff
    }
  }
  for (let r = 0; r < 5; r++) mixRound()
  mashRound()
  for (let r = 0; r < 6; r++) mixRound()
  mashRound()
  for (let r = 0; r < 5; r++) mixRound()
  return [
    R[0] & 0xff,
    (R[0] >> 8) & 0xff,
    R[1] & 0xff,
    (R[1] >> 8) & 0xff,
    R[2] & 0xff,
    (R[2] >> 8) & 0xff,
    R[3] & 0xff,
    (R[3] >> 8) & 0xff,
  ]
}

function rc2DecryptBlock(K, blockBytes) {
  const R = [
    blockBytes[0] + 256 * blockBytes[1],
    blockBytes[2] + 256 * blockBytes[3],
    blockBytes[4] + 256 * blockBytes[5],
    blockBytes[6] + 256 * blockBytes[7],
  ]
  let j = 63
  const s = [1, 2, 3, 5]
  function rmixRound() {
    for (let i = 3; i >= 0; i--) {
      R[i] = rc2Ror16(R[i], s[i])
      const p = (i + 3) % 4
      const pp = (i + 2) % 4
      const ppp = (i + 1) % 4
      R[i] = (R[i] - K[j] - (R[p] & R[pp]) - (~R[p] & R[ppp])) & 0xffff
      j = j - 1
    }
  }
  function rmashRound() {
    for (let i = 3; i >= 0; i--) {
      R[i] = (R[i] - K[R[(i + 3) % 4] & 63]) & 0xffff
    }
  }
  for (let r = 0; r < 5; r++) rmixRound()
  rmashRound()
  for (let r = 0; r < 6; r++) rmixRound()
  rmashRound()
  for (let r = 0; r < 5; r++) rmixRound()
  return [
    R[0] & 0xff,
    (R[0] >> 8) & 0xff,
    R[1] & 0xff,
    (R[1] >> 8) & 0xff,
    R[2] & 0xff,
    (R[2] >> 8) & 0xff,
    R[3] & 0xff,
    (R[3] >> 8) & 0xff,
  ]
}

function xorBlocks(a, b) {
  const out = []
  for (let i = 0; i < a.length; i++) out.push(a[i] ^ b[i])
  return out
}

function rc2CbcDecrypt(keyBytes, effKeyBits, cipherBytes, ivBytes) {
  const K = rc2ExpandKey(keyBytes, effKeyBits)
  return cbcDecrypt(
    function (b) {
      return rc2DecryptBlock(K, b)
    },
    8,
    cipherBytes,
    ivBytes,
  )
}

// --------------------------- AES (FIPS 197) — decrypt ------------------------

const AES_SBOX = [
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]
const AES_INV_SBOX = new Array(256)
for (let i = 0; i < 256; i++) AES_INV_SBOX[AES_SBOX[i]] = i

const AES_RCON = [
  0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36, 0x6c, 0xd8, 0xab, 0x4d,
]

function aesExpandKey(keyBytes) {
  const nk = keyBytes.length / 4
  const nr = nk + 6
  const w = new Array(4 * (nr + 1))
  for (let i = 0; i < nk; i++) {
    w[i] = [keyBytes[4 * i], keyBytes[4 * i + 1], keyBytes[4 * i + 2], keyBytes[4 * i + 3]]
  }
  for (let i = nk; i < 4 * (nr + 1); i++) {
    let t = w[i - 1].slice()
    if (i % nk === 0) {
      t = [t[1], t[2], t[3], t[0]]
      for (let j = 0; j < 4; j++) t[j] = AES_SBOX[t[j]]
      t[0] = t[0] ^ AES_RCON[i / nk - 1]
    } else if (nk > 6 && i % nk === 4) {
      for (let j = 0; j < 4; j++) t[j] = AES_SBOX[t[j]]
    }
    const prev = w[i - nk]
    w[i] = [prev[0] ^ t[0], prev[1] ^ t[1], prev[2] ^ t[2], prev[3] ^ t[3]]
  }
  return { w: w, nr: nr }
}

function aesKeyFromWords(w, nr) {
  // state column-major: state[r][c] = cipher in[r + 4c]
  const rk = []
  for (let round = 0; round <= nr; round++) {
    const block = []
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        block.push(w[round * 4 + c][r])
      }
    }
    rk.push(block)
  }
  return rk
}

function aesXtime(x) {
  x = x & 0xff
  const xl = (x << 1) & 0xff
  return x & 0x80 ? xl ^ 0x1b : xl
}

function aesInvMixColumn(col) {
  // multiply by {0e,0b,0d,09} in GF(2^8)
  function mul(a, b) {
    let r = 0
    let aa = a
    let bb = b
    while (bb > 0) {
      if (bb & 1) r ^= aa
      aa = aesXtime(aa)
      bb = bb >> 1
    }
    return r
  }
  return [
    mul(col[0], 0x0e) ^ mul(col[1], 0x0b) ^ mul(col[2], 0x0d) ^ mul(col[3], 0x09),
    mul(col[0], 0x09) ^ mul(col[1], 0x0e) ^ mul(col[2], 0x0b) ^ mul(col[3], 0x0d),
    mul(col[0], 0x0d) ^ mul(col[1], 0x09) ^ mul(col[2], 0x0e) ^ mul(col[3], 0x0b),
    mul(col[0], 0x0b) ^ mul(col[1], 0x0d) ^ mul(col[2], 0x09) ^ mul(col[3], 0x0e),
  ]
}

function aesDecryptBlock(exp, blockBytes) {
  const w = exp.w
  const nr = exp.nr
  // state em ordem de entrada (column-major): state[i] = blockBytes[i],
  // com i = c*4 + r (byte (r,c) do estado)
  const state = blockBytes.slice(0, 16)
  function addRoundKey(round) {
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) state[c * 4 + r] ^= w[round * 4 + c][r]
    }
  }
  function invShiftRows() {
    const t = state.slice()
    for (let r = 1; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        // InvShiftRows: linha r gira à direita por r → new[c] = old[(c + r) % 4]
        state[c * 4 + r] = t[((c + r) % 4) * 4 + r]
      }
    }
  }
  function invSubBytes() {
    for (let i = 0; i < 16; i++) state[i] = AES_INV_SBOX[state[i]]
  }
  function invMixColumns() {
    for (let c = 0; c < 4; c++) {
      const col = [state[c], state[4 + c], state[8 + c], state[12 + c]]
      const m = aesInvMixColumn(col)
      for (let r = 0; r < 4; r++) state[c + 4 * r] = m[r]
    }
  }
  addRoundKey(nr)
  for (let round = nr - 1; round >= 1; round--) {
    invShiftRows()
    invSubBytes()
    addRoundKey(round)
    invMixColumns()
  }
  invShiftRows()
  invSubBytes()
  addRoundKey(0)
  return state
}

function aesCbcDecrypt(keyBytes, cipherBytes, ivBytes) {
  const exp = aesExpandKey(keyBytes)
  const blockSize = 16
  const out = []
  let prev = ivBytes.slice()
  for (let i = 0; i + blockSize <= cipherBytes.length; i += blockSize) {
    const block = cipherBytes.slice(i, i + blockSize)
    const dec = aesDecryptBlock(exp, block)
    for (let j = 0; j < blockSize; j++) out.push(dec[j] ^ prev[j])
    prev = block
  }
  return out
}

// ------------------------- KDF PKCS#12 (RFC 7292 §B.2) ------------------------

function pkcs12Kdf(hashFn, u, v, purposeByte, password, salt, iterations, keyLen) {
  // password bytes: BMPString (UTF-16BE) with 2 zero bytes terminator
  const pw = []
  for (let i = 0; i < password.length; i++) {
    const code = password.charCodeAt(i)
    pw.push((code >> 8) & 0xff, code & 0xff)
  }
  pw.push(0, 0)

  const D = []
  for (let i = 0; i < v; i++) D.push(purposeByte)

  let S = []
  const sLen = v * Math.ceil(salt.length / v || 1)
  for (let i = 0; i < sLen; i++) S.push(salt[i % salt.length])

  let P = []
  const pLen = v * Math.ceil(pw.length / v || 1)
  for (let i = 0; i < pLen; i++) P.push(pw[i % pw.length])

  let I = S.concat(P)
  const res = []
  while (res.length < keyLen) {
    // A = Hash^iter(D || I)
    let a = hashFn(D.concat(I))
    for (let it = 1; it < iterations; it++) a = hashFn(a)
    for (let i = 0; i < a.length; i++) res.push(a[i])
    if (res.length >= keyLen) break
    // B: v bytes, A repetido (B[j] = A[j mod u]) — RFC 7292 §B.2 passo 6B
    const B = []
    for (let j = 0; j < v; j++) B.push(a[j % u])
    // Ij = (Ij + B + 1) mod 2^(v*8)
    for (let off = 0; off < I.length; off += v) {
      let carry = 1
      for (let j = v - 1; j >= 0; j--) {
        let x = I[off + j] + B[j] + carry
        I[off + j] = x & 0xff
        carry = x > 0xff ? 1 : 0
      }
    }
  }
  return res.slice(0, keyLen)
}

// --------------------------- PBKDF2 (RFC 8018 §5.2) ---------------------------

function pbkdf2(hashFn, hLen, password, salt, iterations, dkLen) {
  const pw = []
  for (let i = 0; i < password.length; i++) pw.push(password.charCodeAt(i) & 0xff)
  const blocks = Math.ceil(dkLen / hLen)
  const out = []
  for (let b = 1; b <= blocks; b++) {
    const idx = [(b >> 24) & 0xff, (b >> 16) & 0xff, (b >> 8) & 0xff, b & 0xff]
    let u = hmacHash(hashFn, 64, pw, salt.concat(idx))
    const t = u.slice()
    for (let i = 1; i < iterations; i++) {
      u = hmacHash(hashFn, 64, pw, u)
      for (let j = 0; j < t.length; j++) t[j] ^= u[j]
    }
    for (let j = 0; j < t.length && out.length < dkLen; j++) out.push(t[j])
  }
  return out
}

// ------------------------------ PBKDF (PBES1) -------------------------------

function pkcs12PbeDecrypt(oid, der, paramsEl, dataBytes, password) {
  const kids = asn1Children(der, paramsEl)
  if (kids.length < 2) throw new Error('Parâmetros PKCS12-PBE incompletos.')
  const salt = asn1BytesOf(der, kids[0])
  const iterations = readAsn1Int(der, kids[1])

  let hashFn = null
  let u = 20
  let v = 8
  let keyLen = 0
  let ivLen = 0
  let blockFn = null
  let kdfSalt = null
  let kdfIters = 0

  if (oid === '1.2.840.113549.1.12.1.3' || oid === '1.2.840.113549.1.12.1.6') {
    // pbeWithSHAAnd3-KeyTripleDES-CBC / pbeWithMD5And3DES-CBC
    hashFn = oid === '1.2.840.113549.1.12.1.3' ? sha1RawBytes : md5RawBytes
    u = oid === '1.2.840.113549.1.12.1.3' ? 20 : 16
    v = 8
    keyLen = 24
    ivLen = 8
    blockFn = des3DecryptBlock
  } else if (oid === '1.2.840.113549.1.12.1.5' || oid === '1.2.840.113549.1.12.1.4') {
    // pbeWithSHAAnd40-bitRC2-CBC / pbeWithMD2AndRC2-CBC (raro)
    hashFn = oid === '1.2.840.113549.1.12.1.5' ? sha1RawBytes : md5RawBytes
    u = oid === '1.2.840.113549.1.12.1.5' ? 20 : 16
    v = 8
    keyLen = 5
    ivLen = 8
    blockFn = null // RC2 com keyLen 5 → precisa do effBits; tratado abaixo
  } else if (oid === '1.2.840.113549.1.12.1.2') {
    // pbeWithSHAAnd128BitRC2-CBC
    hashFn = sha1RawBytes
    u = 20
    v = 8
    keyLen = 16
    ivLen = 8
    blockFn = null
  } else {
    throw new Error('Algoritmo PKCS12-PBE não suportado: ' + oid)
  }

  const pw = String(password || '')
  const key = pkcs12Kdf(hashFn, u, v, 1, pw, salt, iterations, keyLen)
  const iv = pkcs12Kdf(hashFn, u, v, 2, pw, salt, iterations, ivLen)

  let plain
  if (blockFn) {
    plain = cbcDecrypt(
      function (b) {
        return des3DecryptBlock(key, b)
      },
      ivLen,
      dataBytes,
      iv,
    )
  } else {
    const effBits = keyLen === 5 ? 40 : 64
    plain = rc2CbcDecrypt(key, effBits, dataBytes, iv)
  }
  return { plain: plain, iterations: kdfIters, salt: kdfSalt }
}

function readAsn1Int(der, el) {
  const bytes = asn1BytesOf(der, el)
  let v = 0
  for (let i = 0; i < bytes.length; i++) v = v * 256 + bytes[i]
  return v
}

// ------------------------------ PBES2 (RFC 8018) -----------------------------

function pbes2Decrypt(der, paramsEl, dataBytes, password) {
  const kids = asn1Children(der, paramsEl)
  if (kids.length < 2) throw new Error('Parâmetros PBES2 incompletos.')
  const kdfEl = kids[0]
  const encSchemeEl = kids[1]

  // --- KDF: PBKDF2 (com opcional prf) ---
  const kdfKids = asn1Children(der, kdfEl)
  if (kdfKids.length < 2) throw new Error('Parâmetros PBKDF2 incompletos.')
  const kdfOid = asn1OidToString(der, kdfKids[0])
  if (kdfOid !== '1.2.840.113549.1.5.12') throw new Error('KDF não suportado: ' + kdfOid)

  let idx = 1
  const kdfParams = kdfKids[1]
  let salt = []
  let iterations = 1000
  let keyLen = 0
  let prfOid = '1.2.840.113549.2.7' // hmacWithSHA1
  const pKids = asn1Children(der, kdfParams)
  // PKDF2-params: salt OCTET STRING | specified otherSource; iterationCount; [0] keyLength; [1] prf
  if (pKids[0].tag === 0x04) {
    salt = asn1BytesOf(der, pKids[0])
  } else if (pKids[0].tag === 0x30 || pKids[0].tag === 0xa2) {
    // otherSource — não suportado
    throw new Error('Salt de PBKDF2 com otherSource não suportado.')
  }
  iterations = readAsn1Int(der, pKids[1])
  idx = 2
  if (pKids.length > idx && pKids[idx].tag === 0x80) {
    keyLen = readAsn1Int(der, pKids[idx])
    idx++
  }
  if (pKids.length > idx && pKids[idx].tag === 0xa1) {
    const prfSeq = asn1Children(der, pKids[idx])
    if (prfSeq.length > 0) prfOid = asn1OidToString(der, prfSeq[0])
    idx++
  }

  // --- encryptionScheme ---
  const encKids = asn1Children(der, encSchemeEl)
  if (encKids.length < 1) throw new Error('encryptionScheme ausente em PBES2.')
  const encOid = asn1OidToString(der, encKids[0])
  let ivBytes = []
  if (encKids.length > 1) ivBytes = asn1BytesOf(der, encKids[1])

  let hashFn = sha1RawBytes
  if (prfOid === '1.2.840.113549.2.9')
    hashFn = sha256RawBytes // hmacWithSHA256
  else if (prfOid === '1.2.840.113549.2.8')
    hashFn = sha224RawBytes // hmacWithSHA224
  else if (prfOid === '1.2.840.113549.2.10')
    hashFn = sha384RawBytes // hmacWithSHA384
  else if (prfOid === '1.2.840.113549.2.11')
    hashFn = sha512RawBytes // hmacWithSHA512
  else if (prfOid !== '1.2.840.113549.2.7') throw new Error('PRF não suportado: ' + prfOid)

  const hLen = hashFn([0]).length
  if (!keyLen) keyLen = 16

  const key = pbkdf2(hashFn, hLen, password, salt, iterations, keyLen)

  if (encOid === '2.16.840.1.101.3.4.1.2') return aesCbcDecrypt(key, dataBytes, ivBytes) // aes128-CBC
  if (encOid === '2.16.840.1.101.3.4.1.22') return aesCbcDecrypt(key, dataBytes, ivBytes) // aes192-CBC
  if (encOid === '2.16.840.1.101.3.4.1.42') return aesCbcDecrypt(key, dataBytes, ivBytes) // aes256-CBC
  if (encOid === '1.2.840.113549.3.7') return des3DecryptCbc(key, dataBytes, ivBytes) // des-EDE3-CBC
  if (encOid === '1.2.840.113549.3.2') {
    // rc2-CBC
    const effBits = keyLen * 8
    return rc2CbcDecrypt(key, effBits, dataBytes, ivBytes)
  }
  throw new Error('Algoritmo PBES2 não suportado: ' + encOid)
}

function sha224RawBytes(bytes) {
  const full = sha256RawBytes(bytes)
  return full.slice(0, 28)
}

function sha384RawBytes(bytes) {
  // SHA-384 = primeiros 48 bytes do SHA-512 — implementação simplificada
  // (usada apenas se o .pfx usar hmacWithSHA384; incomum em ICP-Brasil)
  const full = sha512RawBytes(bytes)
  return full.slice(0, 48)
}

function sha512RawBytes(bytes) {
  // Implementação completa de SHA-512 não é trivial sem BigInt; para os
  // raros casos de .pfx com hmacWithSHA512, lança erro legível em vez de
  // dado corrompido.
  throw new Error('hmacWithSHA512 não suportado neste parser puro (use .pfx com SHA-1/SHA-256).')
}

function des3DecryptCbc(keyBytes, cipherBytes, ivBytes) {
  return cbcDecrypt(
    function (b) {
      return des3DecryptBlock(keyBytes, b)
    },
    8,
    cipherBytes,
    ivBytes,
  )
}

// ---------------------------- PKCS#12 topo (RFC 7292) ------------------------

// pkcs12PbeDecrypt devolve { plain, iterations, salt }; pbes2Decrypt devolve
// bytes direto. Unifica: readPfx/collectSafeBags recebem SEMPRE bytes. Sem
// isto, um .pfx com PKCS12-PBE (3DES/SHA-1 — o caso típico ICP-Brasil) vira
// objeto no fluxo e o parse estoura "PFX não abre" MESMO com senha correta.
function decBytesOf(dec) {
  if (dec && typeof dec === 'object' && typeof dec.length !== 'number' && dec.plain)
    return dec.plain
  return dec
}

function stripPkcs7(b) {
  if (b.length === 0) return b
  const pad = b[b.length - 1]
  if (pad < 1 || pad > 16) return b
  for (let i = b.length - pad; i < b.length; i++) {
    if (b[i] !== pad) return b
  }
  return b.slice(0, b.length - pad)
}

function readPfx(pfxBytes, password) {
  const der = []
  for (let i = 0; i < pfxBytes.length; i++) der.push(pfxBytes[i] & 0xff)
  const top = asn1Read(der, 0)
  if (top.tag !== 0x30) throw new Error('Arquivo .pfx não é um PKCS#12 válido (DER).')
  const topKids = asn1Children(der, top)
  if (topKids.length < 2) throw new Error('PKCS#12 incompleto (ContentInfo).')

  const version = readAsn1Int(der, topKids[0])
  if (version !== 3) throw new Error('PKCS#12 versão inesperada: ' + version)

  const authSafe = topKids[1]
  const authSafeKids = asn1Children(der, authSafe)
  if (authSafeKids.length < 2) throw new Error('AuthSafe do PKCS#12 incompleto.')

  const contentTypeOid = asn1OidToString(der, authSafeKids[0])
  if (contentTypeOid !== '1.2.840.113549.1.7.6') {
    throw new Error('AuthSafe não é encryptedData PKCS#7: ' + contentTypeOid)
  }

  const contentKids = asn1Children(der, authSafeKids[1])
  if (contentKids.length === 0) throw new Error('EncryptedData PKCS#7 vazio.')
  const encData = asn1Children(der, contentKids[0])
  if (encData.length < 2) throw new Error('EncryptedData PKCS#7 incompleto.')
  // [0] version, [1] EncryptedContentInfo
  const encContentInfo = encData[1]
  const eciKids = asn1Children(der, encContentInfo)
  if (eciKids.length < 2) throw new Error('EncryptedContentInfo incompleto.')

  const encContentType = asn1OidToString(der, eciKids[0])
  const contentEncAlgEl = eciKids[1]
  const algKids = asn1Children(der, contentEncAlgEl)
  if (algKids.length < 2) throw new Error('Algoritmo de cifragem do AuthSafe sem parâmetros.')

  const pbeOid = asn1OidToString(der, algKids[0])
  let plain
  if (pbeOid === '1.2.840.113549.1.5.13') {
    plain = pbes2Decrypt(der, algKids[1], asn1BytesOf(der, eciKids[2]), password)
  } else if (pbeOid.indexOf('1.2.840.113549.1.12.1.') === 0) {
    plain = pkcs12PbeDecrypt(pbeOid, der, algKids[1], asn1BytesOf(der, eciKids[2]), password)
  } else {
    throw new Error('Algoritmo de cifragem do AuthSafe não suportado: ' + pbeOid)
  }
  plain = stripPkcs7(decBytesOf(plain))

  // plain = Data: OCTET STRING contendo BER de AuthenticatedSafe (SEQUENCE de ContentInfo)
  // Pode ser um OCTET STRING explícito ou o conteúdo direto — tratar ambos
  let safeContentBytes = plain
  if (plain.length > 0 && plain[0] === 0x04) {
    const os = asn1Read(plain, 0)
    safeContentBytes = plain.slice(os.valueStart, os.nextStart)
  }

  const safeSeq = asn1Read(safeContentBytes, 0)
  const safeKids = asn1Children(safeContentBytes, safeSeq)
  const certs = []
  let keyInfoBytes = null

  for (let si = 0; si < safeKids.length; si++) {
    const ci = safeKids[si]
    const ciKids = asn1Children(safeContentBytes, ci)
    if (ciKids.length < 2) continue
    const ciOid = asn1OidToString(safeContentBytes, ciKids[0])
    // [0] EXPLICIT content
    const inner = asn1Children(safeContentBytes, ciKids[1])
    if (inner.length === 0) continue

    if (ciOid === '1.2.840.113549.1.7.1') {
      // data: OCTET STRING contendo SafeContents
      const osEl = inner[0]
      const scBytes = asn1BytesOf(safeContentBytes, osEl)
      const sc = asn1Read(scBytes, 0)
      const scKids = asn1Children(scBytes, sc)
      collectSafeBags(scBytes, scKids, certs, function (ki) {
        keyInfoBytes = ki
      })
    } else if (ciOid === '1.2.840.113549.1.7.6') {
      // encryptedData: SafeContents cifrado (bags de chaves/certs privados)
      const edKids = asn1Children(safeContentBytes, inner[0])
      if (edKids.length < 2) continue
      const eci2 = asn1Children(safeContentBytes, edKids[1])
      if (eci2.length < 3) continue
      // EncryptedContentInfo: [contentType, alg, OCTET STRING cifrado];
      // com a opção de conteúdo ausente o cipher chega como OCTET STRING.
      const alg2Kids = asn1Children(safeContentBytes, eci2[1])
      if (alg2Kids.length < 2) continue
      const oid2 = asn1OidToString(safeContentBytes, alg2Kids[0])
      let dec
      if (oid2 === '1.2.840.113549.1.5.13') {
        dec = pbes2Decrypt(
          safeContentBytes,
          alg2Kids[1],
          asn1BytesOf(safeContentBytes, eci2[2]),
          password,
        )
      } else if (oid2.indexOf('1.2.840.113549.1.12.1.') === 0) {
        dec = pkcs12PbeDecrypt(
          oid2,
          safeContentBytes,
          alg2Kids[1],
          asn1BytesOf(safeContentBytes, eci2[2]),
          password,
        )
      } else {
        throw new Error('SafeContents cifrado com algoritmo não suportado: ' + oid2)
      }
      dec = stripPkcs7(decBytesOf(dec))
      const sc2 = asn1Read(dec, 0)
      const sc2Kids = asn1Children(dec, sc2)
      collectSafeBags(dec, sc2Kids, certs, function (ki) {
        keyInfoBytes = ki
      })
    }
  }

  return { certs: certs, keyInfoBytes: keyInfoBytes }
}

function collectSafeBags(der, bagEls, certs, setKeyInfo) {
  for (let i = 0; i < bagEls.length; i++) {
    const bag = bagEls[i]
    const bagKids = asn1Children(der, bag)
    if (bagKids.length < 2) continue
    const bagOid = asn1OidToString(der, bagKids[0])
    const bagValueEl = bagKids[1]
    const bvKids = asn1Children(der, bagValueEl)
    if (bvKids.length === 0) continue
    const valueOid = asn1OidToString(der, bvKids[0])

    if (bagOid === '1.2.840.113549.1.12.10.1.2') {
      // pkcs-12keyBag / pkcs8ShroudedKeyBag
      if (valueOid === '1.2.840.113549.1.5.13') {
        // EncryptedPrivateKeyInfo(PBES2)
        const epKids = asn1Children(der, bvKids[1])
        if (epKids.length < 2) continue
        const alg3Kids = asn1Children(der, epKids[0])
        if (alg3Kids.length < 2) continue
        const dec = pbes2Decrypt(der, alg3Kids[1], asn1BytesOf(der, epKids[1]), passwordGlobal)
        setKeyInfo(stripPkcs7(decBytesOf(dec)))
      } else if (valueOid.indexOf('1.2.840.113549.1.12.1.') === 0) {
        // EncryptedPrivateKeyInfo(PKCS12-PBE)
        const epKids = asn1Children(der, bvKids[1])
        if (epKids.length < 2) continue
        const alg3Kids = asn1Children(der, epKids[0])
        if (alg3Kids.length < 2) continue
        const dec = pkcs12PbeDecrypt(
          valueOid,
          der,
          alg3Kids[1],
          asn1BytesOf(der, epKids[1]),
          passwordGlobal,
        )
        setKeyInfo(stripPkcs7(decBytesOf(dec)))
      } else if (valueOid === '1.2.840.113549.1.7.1') {
        // keyBag: PKCS#8 claro
        setKeyInfo(asn1BytesOf(der, bvKids[1]))
      } else {
        // bag de chave com OID desconhecido — tenta PKCS#8 claro mesmo assim
        setKeyInfo(asn1BytesOf(der, bvKids[1]))
      }
    } else if (bagOid === '1.2.840.113549.1.12.10.1.3') {
      // certBag
      const cvKids = asn1Children(der, bvKids[1])
      if (cvKids.length < 2) continue
      const certTypeOid = asn1OidToString(der, cvKids[0])
      if (certTypeOid === '1.2.840.113549.1.9.22.1' || certTypeOid === '1.2.840.113549.1.9.22.2') {
        // x509Certificate/sdsiCertificate: OCTET STRING com o DER do cert
        const certBytes = asn1BytesOf(der, cvKids[1])
        let certDer = certBytes
        if (certBytes.length > 0 && certBytes[0] === 0x04) {
          const os2 = asn1Read(certBytes, 0)
          certDer = certBytes.slice(os2.valueStart, os2.nextStart)
        }
        // só interessa SEQUENCE (certificado X.509 de verdade)
        if (certDer.length > 0 && certDer[0] === 0x30) certs.push(certDer)
      }
    }
  }
}

// Necessário porque collectSafeBags precisa da senha para pkcs8ShroudedKeyBag
// PBES2; variável de módulo setada antes de cada readPfx (JSVM sem closures
// complexas).
let passwordGlobal = ''

// --- MAC do PKCS#12 (RFC 7292 §4): distingue senha errada de corrompido -----

function macHashSpecOf(oid) {
  if (oid === '1.3.14.3.2.26' || oid === '1.2.840.113549.2.7')
    return { fn: sha1RawBytes, u: 20, v: 64 }
  if (oid === '2.16.840.1.101.3.4.2.1') return { fn: sha256RawBytes, u: 32, v: 64 }
  if (oid === '1.2.840.113549.2.5') return { fn: md5RawBytes, u: 16, v: 64 }
  return null
}

function verifyPfxMacOrThrow(der, password) {
  const top = asn1Read(der, 0)
  if (top.tag !== 0x30) throw new Error('Arquivo .pfx não é um PKCS#12 válido (DER).')
  const topKids = asn1Children(der, top)
  if (topKids.length < 3) return // sem macData: nada a verificar
  let md
  try {
    md = asn1Children(der, topKids[2])
  } catch (errMac1) {
    return
  }
  if (md.length < 2) return
  let di
  try {
    di = asn1Children(der, md[0])
  } catch (errMac2) {
    return
  }
  if (di.length < 2) return
  const spec = macHashSpecOf(asn1OidToString(der, di[0]))
  if (!spec) return // MAC exótico: deixa o parse nomear o problema real
  const macSalt = asn1BytesOf(der, md[1])
  const iters = md.length > 2 ? readAsn1Int(der, md[2]) : 1
  // Entrada do MAC (RFC 7292 §4): o conteúdo do authSafe — o valor do [0]
  // EXPLICIT do ContentInfo (o OCTET STRING do AuthenticatedSafe no caso
  // padrão "data"). asn1BytesOf direto: OCTET STRING primitivo não tem filhos.
  const authSafeKids = asn1Children(der, topKids[1])
  if (authSafeKids.length < 2) return
  const contentKids = asn1Children(der, authSafeKids[1])
  if (contentKids.length === 0) return
  const macInput = asn1BytesOf(der, contentKids[0])
  if (macInput.length === 0) return
  // iters absurdo = arquivo malformado; não travar a rota por causa dele
  if (!(iters >= 1) || iters > 10000000) return
  const macKey = pkcs12Kdf(
    spec.fn,
    spec.u,
    spec.v,
    3,
    String(password || ''),
    macSalt,
    iters,
    spec.u,
  )
  const calc = hmacHash(spec.fn, spec.v, macKey, macInput)
  if (hexOf(calc) !== hexOf(asn1BytesOf(der, di[1]))) {
    throw new Error('Senha errada do certificado (MAC do PKCS#12 não confere).')
  }
}

function extractCertAndKeyFromPfx(pfxBytes, password) {
  passwordGlobal = String(password || '')
  const pfxDer = []
  for (let i = 0; i < pfxBytes.length; i++) pfxDer.push(pfxBytes[i] & 0xff)
  // O parse é a autoridade: roda primeiro e o MAC serve só para NOMEAR o erro
  // quando o parse já falhou (nunca rejeita uma senha que o parse aceitaria).
  let macErro = ''
  try {
    verifyPfxMacOrThrow(pfxDer, passwordGlobal)
  } catch (errMac) {
    macErro = String(errMac && errMac.message ? errMac.message : errMac)
  }
  try {
    const res = readPfx(pfxDer, passwordGlobal)
    if (!res.keyInfoBytes) {
      throw new Error('Chave privada não encontrada no arquivo .pfx.')
    }
    if (!res.certs.length) {
      throw new Error('Certificado X.509 não encontrado no arquivo .pfx.')
    }
    return extractCertAndKeyResult(res)
  } catch (errParse) {
    if (macErro.indexOf('Senha errada') === 0) {
      // MAC não confere ⇒ senha errada (o arquivo em si está íntegro).
      throw new Error(macErro)
    }
    throw errParse
  }
}

function extractCertAndKeyResult(res) {
  // Casamento cert ↔ chave (RFC 5280): compara a chave pública do certificado
  // com a chave privada (n^e do RSA); cai para o primeiro cert quando não der.
  const keyPkcs8 = res.keyInfoBytes
  let chosen = res.certs[0]
  try {
    const rsaPriv = rsaPrivParamsFromPkcs8(keyPkcs8)
    if (rsaPriv) {
      for (let ci = 0; ci < res.certs.length; ci++) {
        const pub = rsaPubParamsFromCert(res.certs[ci])
        if (pub && pub.nHex === rsaPriv.nHex) {
          chosen = res.certs[ci]
          break
        }
      }
    }
  } catch (errMatch) {
    chosen = res.certs[0]
  }

  const keyPem = pkcs8ToRsaPrivatePem(keyPkcs8)
  const certPem = pemOf('CERTIFICATE', chosen)
  return { key: keyPem, cert: certPem }
}

// ----- casamento cert ↔ chave via RSA (SubjectPublicKeyInfo / PKCS#8) -------

function rsaPrivParamsFromPkcs8(pkcs8Der) {
  const seq = asn1Read(pkcs8Der, 0)
  const kids = asn1Children(pkcs8Der, seq)
  if (kids.length < 3) return null
  const inner = asn1BytesOf(pkcs8Der, kids[2])
  const iseq = asn1Read(inner, 0)
  const ik = asn1Children(inner, iseq)
  if (ik.length < 4) return null
  return { nHex: hexOfBytes(inner, ik[1]) }
}

function rsaPubParamsFromCert(certDer) {
  // Certificate = SEQUENCE { tbsCertificate, sigAlg, sigValue }
  const cSeq = asn1Read(certDer, 0)
  const kids = asn1Children(certDer, cSeq)
  if (kids.length < 1) return null
  const tbs = kids[0]
  const tbsKids = asn1Children(certDer, tbs)
  if (tbsKids.length < 7) return null
  // tbs: [0]version, serial, sig, issuer, validity, subject, SPKI, ...
  const spki = tbsKids[6]
  const spkiKids = asn1Children(certDer, spki)
  if (spkiKids.length < 2) return null
  const pubBits = asn1BytesOf(certDer, spkiKids[1])
  // BIT STRING: primeiro byte = número de bits não usados (0)
  const inner = pubBits.slice(1)
  const pSeq = asn1Read(inner, 0)
  const pk = asn1Children(inner, pSeq)
  if (pk.length < 2) return null
  return { nHex: hexOfBytes(inner, pk[0]) }
}

function hexOfBytes(arr, el) {
  let s = ''
  for (let i = el.valueStart; i < el.nextStart; i++) s += ('0' + arr[i].toString(16)).slice(-2)
  while (s.length > 2 && s.slice(0, 2) === '00') s = s.slice(2)
  return s
}

function pemOf(label, derBytes) {
  const b64Body = b64Of(derBytes)
  const lines = []
  for (let i = 0; i < b64Body.length; i += 64) lines.push(b64Body.slice(i, i + 64))
  return '-----BEGIN ' + label + '-----\n' + lines.join('\n') + '\n-----END ' + label + '-----'
}

function b64Of(bytes) {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 4096) {
    const chunk = []
    const end = Math.min(i + 4096, bytes.length)
    for (let j = i; j < end; j++) chunk.push(String.fromCharCode(bytes[j] & 0xff))
    bin += chunk.join('')
  }
  return btoa(bin)
}

// ------------------------- PKCS#8 → RSA (para assinatura) --------------------

function pkcs8ToRsaPrivatePem(pkcs8Der) {
  const seq = asn1Read(pkcs8Der, 0)
  const kids = asn1Children(pkcs8Der, seq)
  if (kids.length < 3) throw new Error('PrivateKeyInfo (PKCS#8) incompleto.')
  // [version, algorithm, privateKey OCTET STRING]
  const inner = asn1BytesOf(pkcs8Der, kids[2])
  return pemOf('RSA PRIVATE KEY', inner)
}

// ------------------------------ auto-teste (vetores) -------------------------

function pkcs12SelfTest() {
  const fails = []
  function eq(name, got, want) {
    if (got !== want) fails.push(name + ': got ' + got + ', want ' + want)
  }

  // SHA-1('') = da39a3ee5e6b4b0d3255bfef95601890afd80709
  eq('sha1-empty', hexOf(sha1RawBytes([])), 'da39a3ee5e6b4b0d3255bfef95601890afd80709')
  // SHA-256('abc')
  eq(
    'sha256-abc',
    hexOf(sha256RawBytes([0x61, 0x62, 0x63])),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  )
  // MD5('abc')
  eq('md5-abc', hexOf(md5RawBytes([0x61, 0x62, 0x63])), '900150983cd24fb0d6963f7d28e17f72')
  // HMAC-SHA1 RFC 2202 #1
  eq(
    'hmac-sha1-1',
    hexOf(
      hmacSha1(
        [0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b],
        [0x48, 0x69, 0x20, 0x54, 0x68, 0x65, 0x72, 0x65],
      ),
    ),
    'b617318655057264e28bc0b6fb378c8ef146be00',
  )

  // RC2 RFC 2268 §5
  eq(
    'rc2-63',
    hexOf(rc2EncryptBlock(rc2ExpandKey([0, 0, 0, 0, 0, 0, 0, 0], 63), [0, 0, 0, 0, 0, 0, 0, 0])),
    'ebb773f993278eff',
  )
  eq(
    'rc2-64-ff',
    hexOf(
      rc2EncryptBlock(
        rc2ExpandKey([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff], 64),
        [0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
      ),
    ),
    '278b27e42e2f0d49',
  )
  eq(
    'rc2-128-88bca9',
    hexOf(
      rc2EncryptBlock(
        rc2ExpandKey(
          [
            0x88, 0xbc, 0xa9, 0x0e, 0x90, 0x87, 0x5a, 0x7f, 0x0f, 0x79, 0xc3, 0x84, 0x62, 0x7b,
            0xaf, 0xb2,
          ],
          128,
        ),
        [0, 0, 0, 0, 0, 0, 0, 0],
      ),
    ),
    '2269552ab0f85ca6',
  )

  // DES known answer (FIPS 46-3 Appendix B): key 0123456789abcdef, plain 4e6f772069732074 ("Now is t")
  // → cipher 3fa40e8a984d4815
  eq(
    'des-ecb',
    hexOf(desBlock(hexToBytesArr('0123456789abcdef'), hexToBytesArr('4e6f772069732074'), false)),
    '3fa40e8a984d4815',
  )

  // 3DES known answer: 3 Keying option 1 — key 0123456789abcdeffedcba9876543210, plain 5465686465626972
  // ("The deb ir" — usado em vetores públicos de 3DES); a verificação real
  // acontece quando a rota transmite um .pfx real.
  const t3 = des3DecryptBlock(
    hexToBytesArr('0123456789abcdeffedcba9876543210'),
    des3EncryptBlock(
      hexToBytesArr('0123456789abcdeffedcba9876543210'),
      [0x54, 0x65, 0x73, 0x74, 0x00, 0x00, 0x00, 0x00],
    ),
  )
  eq('3des-roundtrip', hexOf(t3), '5465737400000000')

  // PBKDF2-HMAC-SHA1 RFC 6070 caso 1 (P='password', S='salt', c=4096, dkLen=20)
  eq(
    'pbkdf2-sha1-1',
    hexOf(
      pbkdf2(
        sha1RawBytes,
        20,
        'password',
        'salt'.split('').map(function (c) {
          return c.charCodeAt(0)
        }),
        1,
        20,
      ),
    ),
    '0c60c80f961f0e71f3a9b524af6012062fe037a6',
  )

  // AES-128 decrypt — FIPS 197 Appendix C.1 known answer:
  // key 000102030405060708090a0b0c0d0e0f, cipher 69c4e0d86a7b0430d8cdb7a77ebb8df9...
  const aesKey = hexToBytesArr('000102030405060708090a0b0c0d0e0f')
  const aesCipher = [
    0x69, 0xc4, 0xe0, 0xd8, 0x6a, 0x7b, 0x04, 0x30, 0xd8, 0xcd, 0xb7, 0xa7, 0x7e, 0xbb, 0x8d, 0xf9,
  ]
  const aesPlain = aesCbcDecrypt(
    aesKey,
    aesCipher,
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  )
  eq('aes128-fips197-c1', hexOf(aesPlain), '00112233445566778899aabbccddeeff')

  return fails
}

function hexOf(bytes) {
  let s = ''
  for (let self_i = 0; self_i < bytes.length; self_i++) {
    s += ('0' + bytes[self_i].toString(16)).slice(-2)
  }
  return s
}

function hexToBytesArr(hexStr) {
  const out = []
  for (let i = 0; i < hexStr.length; i += 2) out.push(parseInt(hexStr.substr(i, 2), 16))
  return out
}

// -------------------- exports inline + self-test de carga --------------------
// 0.0.386 — registra o parser também em globalThis.__p12InlineExports: se o
// callback da rota não enxergar as declarações de topo do módulo, o fallback
// pelo globalThis (registrado no carregamento deste arquivo) garante acesso.
var __p12InlineExports = {}
__p12InlineExports.extractCertAndKeyFromPfx = extractCertAndKeyFromPfx
try {
  if (typeof globalThis !== 'undefined' && globalThis) {
    globalThis.__p12InlineExports = __p12InlineExports
  }
} catch (errGlobalInline) {
  console.log('[p12inline] globalThis indisponível — ' + String(errGlobalInline))
}
// Self-test de CARGA: roda UMA vez no boot, no fim do bloco inline. Os vetores
// só batem se TODAS as funções acima chegaram inteiras — o log prova que o
// código inline chegou sem truncamento. NUNCA lança (não quebra o boot).
try {
  var pk12InlineFalhas = pkcs12SelfTest()
  if (pk12InlineFalhas && pk12InlineFalhas.length > 0) {
    console.log(
      '[p12inline] SELFTEST FALHOU (' +
        pk12InlineFalhas.length +
        '): ' +
        pk12InlineFalhas.join('; '),
    )
  } else {
    console.log('[p12inline] selftest ok — parser PKCS#12 inline completo carregado no hook v2')
  }
} catch (errSelfTestInline) {
  console.log('[p12inline] selftest lançou — ' + String(errSelfTestInline))
}

routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
  // 0.0.370 — captura universal: QUALQUER exceção não tratada (ReferenceError,
  // TypeError, falha de rede…) responde JSON { ok:false, motivo } em vez do
  // erro 500 genérico "Something went wrong while processing your request.".
  let saleId = ''
  let companyId = ''
  try {
    const UF_IBGE = {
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

    const onlyDigits = (v) => String(v === undefined || v === null ? '' : v).replace(/\D/g, '')
    const txt = (v) => (v === undefined || v === null ? '' : String(v))
    const esc = (v) =>
      txt(v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;')

    // ---------- rede: leitura COMO TEXTO (a VM tem problemas de conversão com
    // corpo grande — nunca usar e.json/res.json direto em fontes externas) ----------

    var httpGetText = function (url, timeoutMs) {
      var out = { status: 0, body: '' }
      try {
        var client = $httpclient.new()
        var resp = client.get(url, timeoutMs || 15000)
        out.status = resp.statusCode
        out.body = String(resp.body || '')
      } catch (errNet) {
        out.body = ''
        out.error = String(errNet)
      }
      return out
    }

    // ---------- normalização (maiósculas, sem acentos) ----------

    var normalizaCidade = function (v) {
      var s = txt(v)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/[^A-Z0-9 ]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      return s
    }

    // A resposta de rede chega como TEXTO: procurar o par (codigo_ibge, nome)
    // nas DUAS ordens (BrasilAPI) e o formato id/nome da API oficial do IBGE.
    var achaCodigoIbgeNaLista = function (body, nomeNorm) {
      try {
        var s = String(body || '')
        var m
        var reA = /"codigo_ibge"\s*:\s*"?(\d{7})"?\s*,\s*"nome"\s*:\s*"((?:[^"\\]|\\.)*)"/g
        while ((m = reA.exec(s)) !== null) {
          if (normalizaCidade(txt(m[2])) === nomeNorm) return m[1]
        }
        var reB = /"nome"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"codigo_ibge"\s*:\s*"?(\d{7})"?/g
        while ((m = reB.exec(s)) !== null) {
          if (normalizaCidade(txt(m[1])) === nomeNorm) return m[2]
        }
        var reC = /"id"\s*:\s*(\d{7})\s*,\s*"nome"\s*:\s*"((?:[^"\\]|\\.)*)"/g
        while ((m = reC.exec(s)) !== null) {
          if (normalizaCidade(txt(m[2])) === nomeNorm) return m[1]
        }
      } catch (_) {}
      return ''
    }

    // Popula a tabela IBGE local com o município resolvido na rede (as próximas
    // emissões resolvem SEM rede). Idempotente: ignora se o código já existe.
    var gravaMunicipioLocal = function (ufSigla, nome, codigo) {
      try {
        var col = $app.findCollectionByNameOrId('ibge_municipios')
        var ja = $app.findRecordsByFilter('ibge_municipios', 'codigo = {:c}', '', 1, 0, {
          c: codigo,
        })
        if (ja.length > 0) return
        var rec = new Record(col)
        rec.set('uf', ufSigla)
        rec.set('nome', nome)
        rec.set('codigo', codigo)
        $app.save(rec)
      } catch (errMun) {
        console.warn('[nfe v2] ibge_municipios: ' + String(errMun))
      }
    }

    // ---------- EVIDENCIA no nfe_diag (campo test + JSON em detail) ----------

    var diagGrava = function (test, detail) {
      try {
        var diagCol = $app.findCollectionByNameOrId('nfe_diag')
        var diag = new Record(diagCol)
        diag.set('company', companyId)
        diag.set('test', String(test))
        diag.set('status', 'info')
        diag.set('verdict', 'ok')
        diag.set('exit', '')
        diag.set('detail', JSON.stringify(detail))
        $app.save(diag)
      } catch (errDiag) {
        console.error('[nfe v2] falha ao gravar ' + test + ': ' + String(errDiag))
      }
    }

    // ---------- entrada ----------

    const user = e.auth
    if (!user) {
      return e.json(401, { ok: false, motivo: 'Não autenticado.' })
    }

    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (_) {}
    saleId = txt(body.sale_id)
    if (!saleId) {
      return e.json(200, { ok: false, motivo: 'Venda não informada (sale_id).' })
    }

    companyId = ''
    let company = null
    let emitter = null
    let sale = null
    let existing = null
    let customer = null
    try {
      const userRec = $app.findRecordById('users', user.id)
      companyId = txt(userRec.get('company')) || txt(user.get('company'))
      if (!companyId) {
        return e.json(200, { ok: false, motivo: 'Empresa do usuário não identificada.' })
      }
      company = $app.findRecordById('companies', companyId)
      sale = $app.findRecordById('sales', saleId)
      if (txt(sale.get('company')) !== companyId) {
        return e.json(200, { ok: false, motivo: 'Venda não pertence à empresa do usuário.' })
      }
      const emitters = $app.findRecordsByFilter(
        'nfe_emitters',
        'company = {:c}',
        '-updated',
        1,
        0,
        {
          c: companyId,
        },
      )
      if (emitters.length > 0) emitter = emitters[0]
      const notes = $app.findRecordsByFilter(
        'nfe_notes',
        'sale_id = {:s} && company = {:c}',
        '-created',
        1,
        0,
        { s: saleId, c: companyId },
      )
      if (notes.length > 0) existing = notes[0]
      // 0.0.368 — a coleção sales NÃO tem campo de cliente: o vínculo
      // venda → cliente vive nos títulos a receber (accounts_receivable tem
      // customer_id + sale_id). Recarregar SEMPRE o cadastro ATUAL do cliente
      // (o dest_data da nota é um retrato de 21/12, pode estar vazio/defasado).
      try {
        const custId = txt(sale.get('customer_id'))
        if (custId) customer = $app.findRecordById('customers', custId)
      } catch (_) {
        customer = null
      }
      if (!customer) {
        try {
          const ars = $app.findRecordsByFilter(
            'accounts_receivable',
            'sale_id = {:s} && company = {:c}',
            '-created',
            5,
            0,
            { s: saleId, c: companyId },
          )
          for (let i = 0; i < ars.length && !customer; i++) {
            const arCust = txt(ars[i].get('customer_id'))
            if (arCust) {
              try {
                customer = $app.findRecordById('customers', arCust)
              } catch (_) {
                customer = null
              }
            }
          }
        } catch (errAr) {
          console.warn(
            '[nfe v2] recarga do cliente via accounts_receivable falhou: ' + String(errAr),
          )
          customer = null
        }
      }
    } catch (err) {
      return e.json(200, { ok: false, motivo: 'Falha ao ler venda/empresa: ' + String(err) })
    }

    // ---------- Peça 2a — Certificado A1: carregar, decifrar, abrir o .pfx ----
    // Roda ANTES da montagem do envelope. Sem certificado kind='nfe' a rota
    // aborta com motivo nomeado ("certificado ausente"); com o .pfx aberto
    // grava EVIDENCIA do que foi extraído (chave privada? certificado? tamanhos)
    // e segue o fluxo normal ("montado") como antes. NADA é assinado aqui.
    var senhaCert = ''
    var senhaDecifrada = ''
    var certAbertoOk = false
    {
      var motivoCert = ''
      var detalhePfx = {}
      // 0.0.379 — a senha DIGITADA no modal de transmissão (cert_password) é a
      // PRIMEIRA a ser tentada: é descartável e é a que o usuário confirma nesta
      // emissão (mesma convenção da NFS-e). Depois tenta a decifrada do registro
      // (cascata em TENTATIVAS_SENHA abaixo) — o primeiro PFX que abre vence.
      var senhaDigitada = ''
      try {
        var bodyCertPw = (e.requestInfo() && e.requestInfo().body) || {}
        if (bodyCertPw.cert_password) senhaDigitada = String(bodyCertPw.cert_password)
      } catch (errBodyPw) {}
      var buscaCert = []
      try {
        buscaCert = $app.findRecordsByFilter(
          'nfse_certificates',
          'company = {:c} && kind = "nfe"',
          '-updated',
          1,
          0,
          { c: companyId },
        )
      } catch (errCertBusca) {
        motivoCert = 'Falha ao buscar o certificado da empresa: ' + String(errCertBusca)
      }
      // Fallback (bug kind 0.0.377): registro gravado antes da correção ficou
      // com kind='nfse' ou vazio. Se a busca por kind='nfe' não achar, procura
      // por empresa SEM o filtro de kind (mesma coleção, um certificado por
      // empresa) e PROMOVE o registro para kind='nfe' — o arquivo e a senha
      // cifrada são reutilizados; nada é reenviado.
      var promoveuKind = false
      if (!motivoCert && buscaCert.length === 0) {
        try {
          buscaCert = $app.findRecordsByFilter(
            'nfse_certificates',
            'company = {:c}',
            '-updated',
            1,
            0,
            { c: companyId },
          )
        } catch (errCertBusca2) {
          motivoCert = 'Falha ao buscar o certificado da empresa: ' + String(errCertBusca2)
        }
        if (!motivoCert && buscaCert.length > 0) {
          try {
            buscaCert[0].set('kind', 'nfe')
            $app.save(buscaCert[0])
            promoveuKind = true
            console.log(
              '[nfe v2] certificado: registro ' +
                buscaCert[0].id +
                " promovido de kind='" +
                String(buscaCert[0].original().get('kind') || '') +
                "' para 'nfe'",
            )
          } catch (errPromove) {
            console.log('[nfe v2] certificado: promoção de kind falhou — ' + String(errPromove))
          }
        }
      }
      if (!motivoCert && buscaCert.length === 0) {
        motivoCert = 'Certificado ausente'
      }
      if (!motivoCert) {
        var certRec = buscaCert[0]
        var certFile = String(certRec.get('cert_file') || '')
        if (!certFile) motivoCert = 'Certificado sem arquivo .pfx'
        if (!motivoCert) {
          // Lê o .pfx do storage — MESMAS convenções de caminho do
          // nfe_emitter_route.pb.js (pb_data/storage/<colId>/<recId>/<arquivo>).
          var colIdCert = ''
          try {
            colIdCert = String(certRec.collectionId || '')
          } catch (_) {}
          if (!colIdCert) {
            try {
              colIdCert = String(certRec.collection().id || '')
            } catch (_) {}
          }
          var basePathCert = ''
          try {
            basePathCert = String(certRec.baseFilesPath() || '')
          } catch (_) {}
          var candsPfx = []
          if (basePathCert) {
            candsPfx.push('pb_data/' + basePathCert + '/' + certFile)
            candsPfx.push(basePathCert + '/' + certFile)
          }
          if (colIdCert) {
            candsPfx.push('pb_data/storage/' + colIdCert + '/' + certRec.id + '/' + certFile)
          }
          candsPfx.push('storage/' + certFile)
          var pfxBytes = null
          for (var ci2 = 0; ci2 < candsPfx.length && !pfxBytes; ci2++) {
            try {
              var b2 = $os.readFile(candsPfx[ci2])
              if (b2 && (typeof b2.length !== 'number' || b2.length > 0)) {
                pfxBytes = b2
                detalhePfx.pfx_caminho = candsPfx[ci2]
                detalhePfx.pfx_bytes = typeof b2.length === 'number' ? b2.length : -1
              }
            } catch (_) {}
          }
          if (!pfxBytes) motivoCert = 'Arquivo .pfx não encontrado no servidor'
        }
        // ---------- CASCATA DE SENHAS (0.0.379) ----------
        // Cada senha candidata é experimentada no parser; o primeiro PFX que
        // abre vence. Obrigatório ter pelo menos a senha DIGITADA (o modal a
        // exige) — a decifrada do registro é fallback (pode estar com a chave
        // errada ou decifrada duas vezes; nunca bloqueia a digitada).
        if (!motivoCert) {
          var TENTATIVAS_SENHA = []
          if (senhaDigitada) TENTATIVAS_SENHA.push({ fonte: 'digitada', valor: senhaDigitada })
          var passwordEnc = String(certRec.get('password_enc') || '')
          var senhaDecifradaOk = false
          if (passwordEnc) {
            // Decifra a senha — MESMO mecanismo de nfe_emitter_route.pb.js /
            // nfse_transmit_route.pb.js: sha256(segredo + ':nfse-cert-a1')
            // slice(0,32) como chave AES-32 do $security.decrypt.
            var secretRaw = 'adomnis-nfse-cert-v1'
            try {
              if ($secrets.has('NFS_E_CERT_SECRET')) secretRaw = $secrets.get('NFS_E_CERT_SECRET')
            } catch (errSecret) {
              console.log('[nfe v2] NFS_E_CERT_SECRET indisponível — ' + String(errSecret))
            }
            try {
              var dec = String(
                $security.decrypt(
                  passwordEnc,
                  String($security.sha256(secretRaw + ':nfse-cert-a1') || '').slice(0, 32),
                ),
              )
              if (dec) {
                senhaDecifrada = dec
                TENTATIVAS_SENHA.push({ fonte: 'registro', valor: dec })
                senhaDecifradaOk = true
              }
            } catch (errDec) {
              detalhePfx.decrypt_erro = String(errDec).slice(0, 200)
            }
          }
          if (TENTATIVAS_SENHA.length === 0) {
            motivoCert = 'Senha do certificado não cadastrada'
          }
          if (!motivoCert) {
            // 0.0.386 — PLANO C (definitivo): o parser PKCS#12 está EMBUTIDO no
            // PRÓPRIO arquivo (topo deste hook, antes do routerAdd) — sem
            // require, sem segundo arquivo, sem depender do deployer entregar
            // módulos separados (pkcs12.pb.js chegou truncado e
            // p12certlib.pb.js nem chegou ao disco do runtime). Extração
            // APENAS — nada é assinado nesta etapa. O parser distingue senha
            // errada (MAC não confere ⇒ "Senha errada do certificado") de
            // qualquer outra falha de estrutura DER ("PFX não abre").
            var pkcs12 = null
            var senhaErradaEmAlgumaTentativa = false
            var toBytesPfx = function (raw) {
              if (typeof raw === 'string') {
                var outP = new Array(raw.length)
                for (var ip = 0; ip < raw.length; ip++) outP[ip] = raw.charCodeAt(ip) & 0xff
                return outP
              }
              return raw
            }
            // 0.0.386/QA — handlers rodam sozinhos em VM pooled: declarações de
            // topo NUNCA estão no escopo do callback (typeof sempre undefined).
            // A fonte é globalThis.__p12InlineExports, registrado no
            // CARREGAMENTO deste arquivo (mesmo runtime; padrão já provado
            // pela EVIDENCIA das execuções 0.0.384/0.0.385), com self-test de
            // carga nos logs do boot.
            try {
              if (
                globalThis &&
                globalThis.__p12InlineExports &&
                typeof globalThis.__p12InlineExports.extractCertAndKeyFromPfx === 'function'
              ) {
                pkcs12 = globalThis.__p12InlineExports
                detalhePfx.pk12_fonte_detalhe = 'globalThis.__p12InlineExports'
              }
            } catch (errInlineGlob) {
              pkcs12 = null
            }
            detalhePfx.pk12_fonte = 'inline'
            detalhePfx.modulo_carregado = !!(
              pkcs12 && typeof pkcs12.extractCertAndKeyFromPfx === 'function'
            )
            try {
              detalhePfx.pk12_chaves = pkcs12 ? Object.keys(pkcs12).join(',') : ''
            } catch (_) {
              detalhePfx.pk12_chaves = 'erro ao listar'
            }
            if (!detalhePfx.modulo_carregado) {
              motivoCert = 'Módulo de certificado indisponível'
              detalhePfx.pfx_abre = false
              detalhePfx.pfx_erro =
                'extractCertAndKeyFromPfx ausente (parser inline); fonte detalhe: ' +
                String(detalhePfx.pk12_fonte_detalhe || 'nenhuma') +
                '; chaves: ' +
                detalhePfx.pk12_chaves
            }
            var ultimoErroPfx = ''
            for (var ti = 0; ti < TENTATIVAS_SENHA.length && !certAbertoOk && !motivoCert; ti++) {
              var tent = TENTATIVAS_SENHA[ti]
              senhaCert = tent.valor
              try {
                var extraido = pkcs12.extractCertAndKeyFromPfx(toBytesPfx(pfxBytes), senhaCert)
                certAbertoOk = !!extraido && !!extraido.key && !!extraido.cert
                if (certAbertoOk) {
                  detalhePfx.senha_fonte = tent.fonte
                  detalhePfx.senha_len = String(senhaCert).length
                  detalhePfx.pfx_abre = true
                  detalhePfx.chave_privada_presente = !!(extraido && extraido.key)
                  detalhePfx.certificado_presente = !!(extraido && extraido.cert)
                  detalhePfx.chave_tamanho =
                    extraido && extraido.key ? String(extraido.key).length : 0
                  detalhePfx.cert_tamanho =
                    extraido && extraido.cert ? String(extraido.cert).length : 0
                  detalhePfx.chave_formato_pem = !!(extraido && extraido.key)
                    ? String(extraido.key).indexOf('-----BEGIN') === 0
                    : false
                  detalhePfx.cert_formato_pem = !!(extraido && extraido.cert)
                    ? String(extraido.cert).indexOf('-----BEGIN CERTIFICATE') === 0
                    : false
                } else {
                  ultimoErroPfx =
                    'extração sem ' +
                    (!!(extraido && extraido.key) ? 'certificado' : 'chave privada')
                }
              } catch (errPfx) {
                var msgPfx = String(errPfx && errPfx.message ? errPfx.message : errPfx)
                ultimoErroPfx = msgPfx
                if (msgPfx.indexOf('Senha errada') === 0) {
                  // MAC do PKCS#12 não confere com ESTA senha — mas a cascata
                  // tenta a próxima fonte antes de falhar de verdade.
                  senhaErradaEmAlgumaTentativa = true
                }
                console.log(
                  '[nfe v2] certificado: tentativa senha (' + tent.fonte + ') falhou — ' + msgPfx,
                )
              }
            }
            if (!motivoCert && !certAbertoOk) {
              // Falha de estrutura DER ou extração sem cert/chave — o parser agora
              // distingue senha errada (MAC não confere) destas falhas aqui.
              // Se TODAS as tentativas bateram no MAC, o problema é a senha, não
              // o arquivo (não pede reenvio do .pfx).
              motivoCert = senhaErradaEmAlgumaTentativa
                ? 'Senha do certificado incorreta'
                : 'PFX não abre'
              detalhePfx.pfx_abre = false
              detalhePfx.chave_privada_presente = false
              detalhePfx.certificado_presente = false
              detalhePfx.pfx_erro = String(ultimoErroPfx || 'sem detalhe').slice(0, 200)
              detalhePfx.tentativas_senha = TENTATIVAS_SENHA.length
            }
          }
        }
      }

      // EVIDENCIA no nfe_diag (mesma coleção/mechanismo das demais etapas).
      try {
        var diagColC = $app.findCollectionByNameOrId('nfe_diag')
        var diagC = new Record(diagColC)
        diagC.set('company', companyId)
        diagC.set('test', 'EVIDENCIA certificado (etapa: certificado)')
        diagC.set('status', motivoCert ? 'erro' : 'info')
        diagC.set('verdict', motivoCert ? 'erro' : 'ok')
        diagC.set('exit', motivoCert || 'pfx aberto e campos extraídos')
        detalhePfx.kind_promovido_para_nfe = promoveuKind
        // 0.0.379 — diagnóstico rico: fontes de senha tentadas, tamanhos e
        // prefixo dos bytes lidos + erro bruto do parser (nomeia a causa na
        // próxima execução, se ainda falhar).
        detalhePfx.senha_digitada_presente = !!senhaDigitada
        detalhePfx.senha_digitada_len = senhaDigitada ? senhaDigitada.length : 0
        detalhePfx.senha_registro_presente = !!senhaDecifrada
        detalhePfx.senha_registro_len = senhaDecifrada ? senhaDecifrada.length : 0
        try {
          detalhePfx.secret_len = String(
            $secrets.has('NFS_E_CERT_SECRET') ? $secrets.get('NFS_E_CERT_SECRET') : '',
          ).length
        } catch (_) {}
        detalhePfx.pfx_prefixo_hex = (function () {
          try {
            var b = typeof pfxBytes === 'string' ? toBytesPfx(pfxBytes) : pfxBytes
            if (!b || typeof b.length !== 'number') return ''
            var s = ''
            var n = b.length < 8 ? b.length : 8
            for (var i = 0; i < n; i++) s += ('0' + (b[i] & 0xff).toString(16)).slice(-2)
            return s
          } catch (_) {
            return ''
          }
        })()
        if (!detalhePfx.pfx_erro && !certAbertoOk) {
          detalhePfx.pfx_erro = ultimoErroPfx || ''
        }
        diagC.set('detail', JSON.stringify(detalhePfx))
        $app.save(diagC)
      } catch (errDiagC) {
        console.error('[nfe v2] falha ao gravar EVIDENCIA certificado: ' + String(errDiagC))
      }

      if (motivoCert) {
        // Motivo NOMEADO para o modal (responde via JSON {ok:false,motivo}).
        var motivoResposta = motivoCert
        if (motivoCert === 'Certificado ausente') {
          motivoResposta =
            'Certificado ausente — nenhum certificado digital A1 (NFe) cadastrado para esta empresa. Cadastre-o em Notas Fiscais → Configurações Fiscais (Emissor NFe).'
        } else if (motivoCert === 'PFX não abre') {
          motivoResposta =
            'PFX não abre — o arquivo do certificado não pôde ser lido (estrutura inválida ou corrompida). Reenvie o .pfx em Notas Fiscais → Configurações Fiscais (Emissor NFe).'
        } else if (motivoCert === 'Senha do certificado incorreta') {
          motivoResposta =
            'Senha do certificado incorreta — a senha digitada não abre o .pfx (verificação de integridade do arquivo falhou). Confira a senha e tente novamente; não é necessário reenviar o arquivo.'
        } else if (motivoCert === 'Módulo de certificado indisponível') {
          // 0.0.384 — o modal NOMEIA a causa real com os dados novos (fonte do
          // módulo, tamanho e cauda do arquivo no disco), nunca genérico.
          motivoResposta =
            'Erro interno no servidor — módulo de leitura do certificado indisponível. Causa: ' +
            String(detalhePfx.pfx_erro || detalhePfx.pk12_require_erro || 'sem detalhe')
        }
        console.warn('[nfe v2] certificado: ' + motivoCert + ' — nada montado/transmitido')
        return e.json(200, { ok: false, status: 'erro', motivo: motivoResposta })
      }
      console.log(
        '[nfe v2] certificado ok: chave_privada=' +
          detalhePfx.chave_privada_presente +
          ' certificado=' +
          detalhePfx.certificado_presente +
          ' (nada assinado ainda)',
      )
    }

    // Número e série: nota já existente da venda tem prioridade; senão, configuração do emissor.
    const serieBruta = existing ? existing.get('series') : emitter ? emitter.get('serie') : 1
    const nNFBruto = existing
      ? existing.get('number')
      : emitter
        ? emitter.get('proximo_numero')
        : sale.get('number')

    // ---------- montagem (inline) ----------

    let ok = true
    let motivo = ''
    // Passo 5 — revisão pré-transmissão: TODAS as pendências nomeadas de uma
    // vez (ide/emit/dest/det/total). Enquanto houver pendência, NADA transmite.
    var pendencias = []
    var pend = function (campo, onde, mensagem) {
      pendencias.push({ campo: campo, onde: onde, mensagem: mensagem })
    }
    let series = onlyDigits(serieBruta)
    series = series ? String(parseInt(series, 10)) : '1'
    let nNF = onlyDigits(nNFBruto)
    nNF = nNF ? String(parseInt(nNF, 10)) : ''

    const cnpj = onlyDigits(company.get('cnpj'))
    const uf = txt(company.get('state')).toUpperCase()
    const cUF = UF_IBGE[uf] || ''

    // ---------- CASCATA 3 — xBairro do emitente ----------
    // neighborhood salvo → extração do endereço legado (endereco contém
    // "Rua X, 863 - A, Bairro, Cidade - Estado, CEP ..." quando o campo próprio
    // está vazio); sanitização: NBSP, controles, espaços duplicados.
    let xBairroEmit = txt(company.get('neighborhood')).trim()
    let fonteBairroEmit = xBairroEmit ? 'companies.neighborhood' : ''
    if (!xBairroEmit) {
      const endLeg = txt(company.get('endereco'))
      const partes = endLeg.split(',').map((p) => p.trim())
      // heurística: penúltima parte antes de "Cidade - Estado" costuma ser o bairro
      if (partes.length >= 4) {
        const cand = partes[partes.length - 2]
        if (cand && !/^\d/.test(cand)) {
          xBairroEmit = cand
          fonteBairroEmit = 'endereco legado (extração)'
        }
      }
    }
    xBairroEmit = txt(xBairroEmit)
      .replace(/\u00a0/g, ' ')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!xBairroEmit) {
      xBairroEmit = 'Sem bairro'
      fonteBairroEmit = 'fallback'
    }

    // ---------- CASCATA 1 — cMunFG do emitente ----------
    // (a) companies.ibge_code salvo; (b) city+state resolvidos na tabela IBGE;
    // (c) rede: BrasilAPI, depois servicodados.ibge.gov.br (resposta como TEXTO).
    let cMunEmit = onlyDigits(company.get('ibge_code') || company.get('city_code'))
    let fonteEmit = cMunEmit ? 'companies.ibge_code' : ''
    const cidadeEmit = txt(company.get('city')).trim()
    if (!cMunEmit && cidadeEmit && uf) {
      const nomeNorm = normalizaCidade(cidadeEmit)
      let achado = ''
      try {
        const rows = $app.findRecordsByFilter('ibge_municipios', 'uf = {:uf}', '', 5000, 0, {
          uf: uf,
        })
        for (let i = 0; i < rows.length; i++) {
          if (normalizaCidade(rows[i].get('nome')) === nomeNorm) {
            achado = onlyDigits(rows[i].get('codigo'))
            break
          }
        }
        if (achado) fonteEmit = 'tabela IBGE (local)'
      } catch (_) {}
      cMunEmit = achado
    }
    // (c) rede: BrasilAPI ibge/municipios (MESMA fonte do frontend
    // services/ibge-municipios.ts), depois API IBGE por UF; resolve E POPULA a
    // tabela local para as próximas emissões. Status vão para a EVIDENCIA.
    // (0.0.367: o endpoint antigo /api/cptec/v1/cidade não tem campo "ibge" —
    // id CPTEC — e o parse da API IBGE com janela de 900 chars não chegava ao
    // "sigla":"CE"; por isso Fortaleza/CE não resolvia.)
    var brasilStatus = 0
    var ibgeStatus = 0
    if (!cMunEmit && cidadeEmit && uf) {
      let achado = ''
      const nomeEmitNorm = normalizaCidade(cidadeEmit)
      try {
        const r1 = httpGetText(
          'https://brasilapi.com.br/api/ibge/municipios/v1/' + uf + '?dados=basicos',
        )
        brasilStatus = r1.status
        if (r1.status === 200 && r1.body) {
          achado = achaCodigoIbgeNaLista(r1.body, nomeEmitNorm)
          if (achado) fonteEmit = 'BrasilAPI'
        }
      } catch (_) {}
      if (!achado) {
        try {
          const r2 = httpGetText(
            'https://servicodados.ibge.gov.br/api/v1/localidades/estados/' + uf + '/municipios',
          )
          ibgeStatus = r2.status
          if (r2.status === 200 && r2.body) {
            achado = achaCodigoIbgeNaLista(r2.body, nomeEmitNorm)
            if (achado) fonteEmit = 'API IBGE (rede)'
          }
        } catch (_) {}
      }
      cMunEmit = achado
      if (achado) gravaMunicipioLocal(uf, cidadeEmit, achado)
    }

    const dt = new Date()
    const iso = dt.toISOString()
    const aa = iso.slice(2, 4)
    const mm = iso.slice(5, 7)
    const cNF = String(Math.floor(Math.random() * 100000000)).padStart(8, '0')

    let chave = ''
    let cDV = -1
    // Passo 5 — LINT do leiaute 4.00: em vez de parar na primeira violação,
    // cada problema vira uma pendência NOMEADA (campo → onde corrigir) e o
    // checklist completo é devolvido de uma vez.
    if (!nNF) {
      pend(
        'ide.nNF',
        'Emissor NFe',
        'Número da nota (nNF) ausente ou inválido — informe o próximo número no Emissor NFe.',
      )
    }
    if (nNF && Number(nNF) > 999999999) {
      pend('ide.nNF', 'Emissor NFe', 'nNF fora do intervalo 1-999999999 do leiaute 4.00.')
    }
    if (Number(series) > 999) {
      pend(
        'ide.serie',
        'Emissor NFe',
        'Série fora do intervalo 0-999 do leiaute 4.00 — ajuste no Emissor NFe.',
      )
    }
    if (cnpj.length !== 14) {
      pend(
        'emit.CNPJ',
        'Minha Empresa',
        'CNPJ do emitente deve ter 14 dígitos — complete em Configurações → Minha Empresa.',
      )
    }
    if (!cUF) {
      pend(
        'ide.cUF',
        'Minha Empresa',
        'UF do emitente inválida ou ausente — complete em Configurações → Minha Empresa.',
      )
    }
    if (cMunEmit.length !== 7 || cMunEmit.slice(0, 2) !== cUF) {
      pend(
        'ide.cMunFG',
        'Minha Empresa',
        cMunEmit.length === 7 && cMunEmit.slice(0, 2) !== cUF
          ? 'Código IBGE do emitente (' + cMunEmit + ') não confere com a UF da nota (' + uf + ').'
          : 'Município do emitente não encontrado na tabela IBGE (cidade=' +
              (cidadeEmit || 'vazio') +
              ', UF=' +
              (uf || 'vazio') +
              ').',
      )
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(iso)) {
      pend('ide.dhEmi', 'Dados da venda', 'Data/hora de emissão em formato inesperado.')
    }
    if (!/^\d{8}$/.test(cNF)) {
      pend('ide.cNF', 'Dados da venda', 'cNF (número aleatório da chave) sem 8 dígitos.')
    }
    // Campos FIXOS do ide (mod=55, tpNF=1, idDest=1, tpImp=1, tpEmis=1,
    // tpAmb=2, finNFe=1, indFinal=1, indPres=1) são literais da rota — sempre
    // conformes; natOp tem default 'VENDA DE MERCADORIA'; cDV é revalidado na
    // chave de 44 dígitos adiante. nro do emit usa fallback 'S/N' e xBairro
    // tem cascata com fallback — ambos nunca chegam vazios ao XML.

    // LINT emit — xNome e enderEmit (xLgr/nro/xBairro/cMun/xMun/UF/CEP)
    const xNomeEmit = txt(company.get('name')).trim()
    const xLgrEmit = txt(company.get('endereco')).trim()
    const xMunEmit = txt(company.get('city')).trim()
    const cepEmit = onlyDigits(company.get('zip'))
    if (!xNomeEmit) {
      pend(
        'emit.xNome',
        'Minha Empresa',
        'Razão social/nome do emitente vazio — complete em Configurações → Minha Empresa.',
      )
    }
    if (!xLgrEmit) {
      pend(
        'emit.enderEmit.xLgr',
        'Minha Empresa',
        'Logradouro do emitente vazio — complete o endereço em Configurações → Minha Empresa.',
      )
    }
    if (!xMunEmit) {
      pend(
        'emit.enderEmit.xMun',
        'Minha Empresa',
        'Cidade do emitente vazia — complete em Configurações → Minha Empresa.',
      )
    }
    if (!/^\d{8}$/.test(cepEmit)) {
      pend(
        'emit.enderEmit.CEP',
        'Minha Empresa',
        'CEP do emitente ausente ou sem 8 dígitos — complete em Configurações → Minha Empresa.',
      )
    }

    // ---------- CASCATA 2 — cMun do destinatário ----------
    // 0.0.368 — a cidade/UF/código do destinatário vêm SEMPRE do CADASTRO ATUAL
    // do cliente (recarregado acima por accounts_receivable.customer_id); o
    // dest_data da nota é um retrato antigo (21/12, com cidade/UF vazios) e só
    // serve de ÚLTIMO fallback por campo quando o cadastro não tem o dado.
    let cMunDest = ''
    let fonteDest = ''
    let cidadeDest = ''
    let ufDest = ''
    let xBairroDest = ''
    let fonteBairro = ''
    // 0.0.370 — estes campos do destinatário são usados na montagem do XML
    // (FORA deste bloco if), então precisam viver no escopo da rota: com
    // `const` dentro do bloco, a montagem estourava ReferenceError
    // "destIdLine is not defined" e a rota respondia 500 genérico.
    let docDest = ''
    let nomeDest = ''
    let logrDest = ''
    let nroDest = ''
    let cplDest = ''
    let cepDest = ''
    let emailDest = ''
    let indIeDest = 9
    let destIdLine = ''
    // Passo 5 — o bloco do destinatário roda SEMPRE (mesmo com pendência no
    // emitente): as pendências do dest precisam entrar no checklist junto.
    {
      const dd = (() => {
        try {
          const raw = existing ? existing.get('dest_data') : null
          return typeof raw === 'object' && raw ? raw : {}
        } catch (_) {
          return {}
        }
      })()
      // Fallback POR CAMPO: cadastro do cliente → dest_data (retrato) → vazio.
      const custCity = customer ? txt(customer.get('city')).trim() : ''
      const custUf = customer ? txt(customer.get('state')).trim().toUpperCase() : ''
      const custIbge = customer ? onlyDigits(customer.get('ibge_code')) : ''
      cidadeDest = custCity || txt(dd.city).trim()
      ufDest = (custUf || txt(dd.state).trim()).toUpperCase()
      cMunDest = custIbge
      if (cMunDest) {
        fonteDest = 'cadastro do cliente'
      } else if (txt(dd.city_code)) {
        cMunDest = onlyDigits(dd.city_code)
        if (cMunDest) fonteDest = 'dest_data.city_code (retrato)'
      }
      if (!cMunDest && cidadeDest && ufDest) {
        const nomeNormD = normalizaCidade(cidadeDest)
        let achadoD = ''
        try {
          const rowsD = $app.findRecordsByFilter('ibge_municipios', 'uf = {:uf}', '', 5000, 0, {
            uf: ufDest,
          })
          for (let k = 0; k < rowsD.length; k++) {
            if (normalizaCidade(rowsD[k].get('nome')) === nomeNormD) {
              achadoD = onlyDigits(rowsD[k].get('codigo'))
              break
            }
          }
          if (achadoD) fonteDest = 'tabela IBGE (local)'
        } catch (_) {}
        cMunDest = achadoD
      }
      if (!cMunDest && cidadeDest && ufDest) {
        let achadoD2 = ''
        try {
          const r3 = httpGetText(
            'https://brasilapi.com.br/api/ibge/municipios/v1/' + ufDest + '?dados=basicos',
          )
          if (r3.status === 200 && r3.body) {
            achadoD2 = achaCodigoIbgeNaLista(r3.body, normalizaCidade(cidadeDest))
            if (achadoD2) fonteDest = 'BrasilAPI'
          }
        } catch (_) {}
        if (!achadoD2) {
          try {
            const r4 = httpGetText(
              'https://servicodados.ibge.gov.br/api/v1/localidades/estados/' +
                ufDest +
                '/municipios',
            )
            if (r4.status === 200 && r4.body) {
              achadoD2 = achaCodigoIbgeNaLista(r4.body, normalizaCidade(cidadeDest))
              if (achadoD2) fonteDest = 'API IBGE (rede)'
            }
          } catch (_) {}
        }
        cMunDest = achadoD2
        if (achadoD2) gravaMunicipioLocal(ufDest, cidadeDest, achadoD2)
      }
      // LINT dest (cMun: 7 dígitos, 2 primeiros = UF da nota) — pendência
      // nomeada em vez de aborto na primeira violação.
      if (cMunDest.length !== 7 || cMunDest.slice(0, 2) !== cUF) {
        pend(
          'dest.enderDest.cMun',
          'Cadastro do cliente',
          cMunDest.length === 7 && cMunDest.slice(0, 2) !== cUF
            ? 'Código IBGE do destinatário (' +
                cMunDest +
                ') não confere com a UF da nota (' +
                uf +
                '). Complete o cadastro do cliente (combo UF/Município).'
            : 'Município do destinatário não encontrado na tabela IBGE (cidade=' +
                (cidadeDest || 'vazio') +
                ', UF=' +
                (ufDest || 'vazio') +
                '). Complete o cadastro do cliente (combo UF/Município).',
        )
        cMunDest = ''
      }
      // ---------- dados do destinatário para o XML ----------
      docDest = onlyDigits(customer ? customer.get('document') : txt(dd.document))
      nomeDest = txt(customer ? customer.get('name') : txt(dd.name)).trim()
      const endCust = customer ? customer : null
      logrDest = txt(endCust ? endCust.get('street') : txt(dd.street)).trim()
      nroDest = txt(endCust ? endCust.get('number') : txt(dd.number)).trim()
      cplDest = txt(endCust ? endCust.get('complement') : txt(dd.complement)).trim()
      cepDest = onlyDigits(endCust ? endCust.get('zip_code') : txt(dd.cep))
      emailDest = txt(endCust ? endCust.get('email') : txt(dd.email)).trim()
      indIeDest = docDest.length === 14 ? 1 : docDest.length === 11 ? 2 : 9
      destIdLine =
        docDest.length === 14
          ? '      <CNPJ>' + docDest + '</CNPJ>'
          : docDest.length === 11
            ? '      <CPF>' + docDest + '</CPF>'
            : ''

      // LINT dest — documento válido, xNome e enderDest completo.
      if (docDest.length !== 14 && docDest.length !== 11) {
        pend(
          'dest.CNPJ/CPF',
          'Cadastro do cliente',
          'Documento do destinatário ausente ou inválido (esperado CPF com 11 ou CNPJ com 14 dígitos) — complete o cadastro do cliente.',
        )
      }
      if (!nomeDest) {
        pend(
          'dest.xNome',
          'Cadastro do cliente',
          'Nome do destinatário vazio — complete o cadastro do cliente.',
        )
      }
      if (!logrDest) {
        pend(
          'dest.enderDest.xLgr',
          'Cadastro do cliente',
          'Logradouro do destinatário vazio — complete o cadastro do cliente.',
        )
      }
      if (!nroDest) {
        pend(
          'dest.enderDest.nro',
          'Cadastro do cliente',
          'Número do endereço do destinatário vazio — complete o cadastro do cliente.',
        )
      }
      if (!cidadeDest) {
        pend(
          'dest.enderDest.xMun',
          'Cadastro do cliente',
          'Cidade do destinatário vazia — complete o cadastro do cliente.',
        )
      }
      if (!ufDest) {
        pend(
          'dest.enderDest.UF',
          'Cadastro do cliente',
          'UF do destinatário vazia — complete o cadastro do cliente.',
        )
      }
      if (!/^\d{8}$/.test(cepDest)) {
        pend(
          'dest.enderDest.CEP',
          'Cadastro do cliente',
          'CEP do destinatário ausente ou sem 8 dígitos — complete o cadastro do cliente.',
        )
      }

      // ---------- CASCATA 3 — xBairro do destinatário ----------
      const bairroBruto = txt(dd.district || dd.neighborhood || '')
      xBairroDest = txt(customer ? customer.get('neighborhood') : '').trim()
      if (xBairroDest) {
        fonteBairro = 'customers.neighborhood'
      } else if (bairroBruto) {
        xBairroDest = bairroBruto
        fonteBairro = 'dest_data (retrato)'
      } else {
        xBairroDest = txt(customer ? customer.get('address') : '').trim()
        if (!xBairroDest) {
          xBairroDest = 'Sem bairro'
          fonteBairro = 'fallback (endereço legado vazio)'
        } else {
          fonteBairro = 'customers.address (legado)'
        }
      }
      xBairroDest = txt(xBairroDest)
        .replace(/\u00a0/g, ' ')
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      if (!xBairroDest) {
        xBairroDest = 'Sem bairro'
        fonteBairro = 'fallback'
      }
    }

    // ---------- LINT det/total — itens e totais da venda ----------
    // Fonte: sale_items (quantity/unit_price/total_price + produto p/ NCM/CFOP)
    // e sales.total (vNF). Itens de serviço não exigem NCM/CFOP.
    let vNF = 0
    try {
      vNF = Number(sale.get('total')) || 0
    } catch (_) {}
    if (!(vNF > 0)) {
      pend(
        'total.ICMSTot.vNF',
        'Dados da venda',
        'Valor total da venda (vNF) ausente ou menor/igual a zero — revise os itens da venda.',
      )
    }
    try {
      const itens = $app.findRecordsByFilter('sale_items', 'sale_id = {:s}', 'created', 500, 0, {
        s: saleId,
      })
      if (itens.length === 0) {
        pend(
          'det',
          'Dados da venda',
          'Venda sem itens — impossível montar os <det> do leiaute 4.00.',
        )
      }
      for (let i = 0; i < itens.length; i++) {
        const it = itens[i]
        const etiqueta = 'itens[' + i + ']'
        const kind = txt(it.get('item_kind')).trim()
        const qCom = Number(it.get('quantity')) || 0
        const vUn = Number(it.get('unit_price')) || 0
        const vProd = Number(it.get('total_price')) || 0
        const prodId = txt(it.get('product_id'))
        let prod = null
        try {
          prod = prodId ? $app.findRecordById('products', prodId) : null
        } catch (_) {
          prod = null
        }
        const nomeItem = prod ? txt(prod.get('name')).trim() : etiqueta
        if (!(qCom > 0)) {
          pend(
            etiqueta + '.qCom',
            'Dados da venda',
            'Item "' + nomeItem + '" com quantidade ausente ou zero — revise a venda.',
          )
        }
        if (!(vUn > 0)) {
          pend(
            etiqueta + '.vUnCom',
            'Dados da venda',
            'Item "' + nomeItem + '" com valor unitário ausente ou zero — revise a venda.',
          )
        }
        if (!(vProd > 0)) {
          pend(
            etiqueta + '.vProd',
            'Dados da venda',
            'Item "' + nomeItem + '" com valor total ausente ou zero — revise a venda.',
          )
        }
        if (kind !== 'servico') {
          const ncm = prod ? onlyDigits(prod.get('ncm')) : ''
          const cfop = prod ? onlyDigits(prod.get('nfe_cfop')) : ''
          if (!/^\d{8}$/.test(ncm)) {
            pend(
              etiqueta + '.NCM',
              'Cadastro do produto',
              'Item "' + nomeItem + '" sem NCM com 8 dígitos — complete o cadastro do produto.',
            )
          }
          if (!/^\d{4}$/.test(cfop)) {
            pend(
              etiqueta + '.CFOP',
              'Cadastro do produto',
              'Item "' + nomeItem + '" sem CFOP com 4 dígitos — complete o cadastro do produto.',
            )
          }
        }
      }
    } catch (errItens) {
      pend('det', 'Dados da venda', 'Falha ao ler os itens da venda: ' + String(errItens))
    }

    // Passo 5 — veredito do lint: só segue para a chave/XML sem pendência.
    ok = pendencias.length === 0
    if (!ok) {
      motivo = 'Revisão pré-transmissão encontrou ' + pendencias.length + ' pendência(s).'
    }

    // ---------- EVIDENCIAS das cascatas (nfe_diag) ----------
    diagGrava('EVIDENCIA cMunFG', {
      bruto: txt(company.get('ibge_code') || company.get('city_code')),
      cidade: cidadeEmit,
      uf: uf,
      emitido: cMunEmit,
      fonte: fonteEmit || 'não resolvido',
      brasilapi_status: brasilStatus,
      ibge_api_status: ibgeStatus,
    })
    diagGrava('EVIDENCIA xBairro emit', {
      bruto: txt(company.get('neighborhood')),
      endereco_legado: txt(company.get('endereco')),
      emitido: xBairroEmit,
      fonte: fonteBairroEmit || 'não montado',
    })
    diagGrava('EVIDENCIA cMun dest', {
      bruto_retrato: (() => {
        try {
          const rr = existing ? existing.get('dest_data') : null
          return typeof rr === 'object' && rr ? txt(rr.city_code) : ''
        } catch (_) {
          return ''
        }
      })(),
      bruto_retrato_cidade: (() => {
        try {
          const rr3 = existing ? existing.get('dest_data') : null
          return typeof rr3 === 'object' && rr3 ? txt(rr3.city) : ''
        } catch (_) {
          return ''
        }
      })(),
      bruto_retrato_uf: (() => {
        try {
          const rr4 = existing ? existing.get('dest_data') : null
          return typeof rr4 === 'object' && rr4 ? txt(rr4.state) : ''
        } catch (_) {
          return ''
        }
      })(),
      customer_id_usado: customer ? txt(customer.id) : '',
      customer_city: customer ? txt(customer.get('city')) : '',
      customer_state: customer ? txt(customer.get('state')) : '',
      customer_ibge_code: customer ? txt(customer.get('ibge_code')) : '',
      cidade: cidadeDest,
      uf: ufDest,
      emitido: cMunDest,
      fonte: fonteDest || 'não resolvido',
    })
    diagGrava('EVIDENCIA xBairro', {
      bruto_retrato: (() => {
        try {
          const rr2 = existing ? existing.get('dest_data') : null
          return typeof rr2 === 'object' && rr2 ? txt(rr2.district || rr2.neighborhood) : ''
        } catch (_) {
          return ''
        }
      })(),
      customer_neighborhood: customer ? txt(customer.get('neighborhood')) : '',
      emitido: xBairroDest,
      fonte: fonteBairro || 'não montado',
    })
    // Passo 5 — EVIDENCIA do resultado do lint (zero violações ou a lista).
    diagGrava('EVIDENCIA lint 4.00', {
      status: pendencias.length === 0 ? 'limpo' : 'pendente',
      total_pendencias: pendencias.length,
      pendencias: pendencias.map(function (p) {
        return p.campo + ' [' + p.onde + ']: ' + p.mensagem
      }),
    })

    if (ok) {
      // Chave (44): cUF(2) AAMM(4) CNPJ(14) mod(2) serie(3) nNF(9) tpEmis(1) cNF(8) cDV(1).
      // Padding fixo só aqui, na chave.
      const base =
        cUF + aa + mm + cnpj + '55' + series.padStart(3, '0') + nNF.padStart(9, '0') + '1' + cNF
      if (base.length !== 43) {
        ok = false
        motivo = 'Chave de acesso sem 43 dígitos antes do cDV.'
      } else {
        // cDV: módulo 11, pesos 2..9 da direita para a esquerda.
        let weight = 2
        let sum = 0
        for (let i = base.length - 1; i >= 0; i--) {
          sum += Number(base.charAt(i)) * weight
          weight = weight === 9 ? 2 : weight + 1
        }
        const dv = 11 - (sum % 11)
        cDV = dv > 9 ? 0 : dv
        chave = base + String(cDV)
        if (!/^\d{44}$/.test(chave)) {
          ok = false
          motivo = 'Chave de acesso não tem 44 dígitos numéricos.'
          chave = ''
        }
      }
    }

    let xml = ''
    if (ok) {
      const dhEmi = iso.slice(0, 19) + '-00:00'
      xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<NFe xmlns="http://www.portalfiscal.inf.br/nfe">\n' +
        '  <infNFe Id="NFe' +
        chave +
        '" versao="4.00">\n' +
        '    <ide>\n' +
        '      <cUF>' +
        cUF +
        '</cUF>\n' +
        '      <cNF>' +
        cNF +
        '</cNF>\n' +
        '      <natOp>' +
        esc(txt(sale.get('natureza_operacao')) || 'VENDA DE MERCADORIA') +
        '</natOp>\n' +
        '      <mod>55</mod>\n' +
        '      <serie>' +
        series +
        '</serie>\n' +
        '      <nNF>' +
        nNF +
        '</nNF>\n' +
        '      <dhEmi>' +
        esc(dhEmi) +
        '</dhEmi>\n' +
        '      <tpNF>1</tpNF>\n' +
        '      <idDest>1</idDest>\n' +
        '      <cMunFG>' +
        cMunEmit +
        '</cMunFG>\n' +
        '      <tpImp>1</tpImp>\n' +
        '      <tpEmis>1</tpEmis>\n' +
        '      <cDV>' +
        cDV +
        '</cDV>\n' +
        '      <tpAmb>2</tpAmb>\n' +
        '      <finNFe>1</finNFe>\n' +
        '      <indFinal>1</indFinal>\n' +
        '      <indPres>1</indPres>\n' +
        '      <procEmi>0</procEmi>\n' +
        '      <verProc>Adomnis ERP</verProc>\n' +
        '    </ide>\n' +
        '    <emit>\n' +
        '      <CNPJ>' +
        cnpj +
        '</CNPJ>\n' +
        '      <xNome>' +
        esc(company.get('name')) +
        '</xNome>\n' +
        '      <enderEmit>\n' +
        '        <xLgr>' +
        esc(company.get('endereco')) +
        '</xLgr>\n' +
        '        <nro>' +
        esc(company.get('address_number') || 'S/N') +
        '</nro>\n' +
        '        <xBairro>' +
        esc(xBairroEmit) +
        '</xBairro>\n' +
        '        <cMun>' +
        cMunEmit +
        '</cMun>\n' +
        '        <xMun>' +
        esc(company.get('city')) +
        '</xMun>\n' +
        '        <UF>' +
        uf +
        '</UF>\n' +
        '        <CEP>' +
        cepEmit +
        '</CEP>\n' +
        '      </enderEmit>\n' +
        '      <IE>' +
        onlyDigits(emitter ? emitter.get('ie') : '') +
        '</IE>\n' +
        '      <CRT>' +
        (onlyDigits(emitter ? emitter.get('crt') : '') || '1') +
        '</CRT>\n' +
        '    </emit>\n' +
        '    <dest>\n' +
        destIdLine +
        '\n' +
        '      <xNome>' +
        esc(nomeDest) +
        '</xNome>\n' +
        '      <enderDest>\n' +
        '        <xLgr>' +
        esc(logrDest) +
        '</xLgr>\n' +
        '        <nro>' +
        esc(nroDest) +
        '</nro>\n' +
        '        <xCpl>' +
        esc(cplDest) +
        '</xCpl>\n' +
        '        <xBairro>' +
        esc(xBairroDest) +
        '</xBairro>\n' +
        '        <cMun>' +
        cMunDest +
        '</cMun>\n' +
        '        <xMun>' +
        esc(cidadeDest) +
        '</xMun>\n' +
        '        <UF>' +
        esc(ufDest) +
        '</UF>\n' +
        '        <CEP>' +
        esc(cepDest) +
        '</CEP>\n' +
        '        <indIEDest>' +
        indIeDest +
        '</indIEDest>\n' +
        (emailDest ? '        <email>' + esc(emailDest) + '</email>\n' : '') +
        '      </enderDest>\n' +
        '    </dest>\n' +
        '  </infNFe>\n' +
        '</NFe>\n'
    }

    // ---------- EVIDENCIA (envelope 4.00) no nfe_diag ----------

    const evidencia = {
      sale_id: saleId,
      serie_bruta: txt(serieBruta),
      serie_emitida: ok ? series : '',
      nnf_bruto: txt(nNFBruto),
      nnf_emitido: ok ? nNF : '',
      cMunFG: cMunEmit,
      cMun_dest: cMunDest,
      xBairro_dest: xBairroDest,
      cDV: ok ? cDV : null,
      idLength: ok ? ('NFe' + chave).length - 3 : null,
      chaveLength: ok ? chave.length : null,
      xml_inicio: ok ? xml.slice(0, 120) : '',
      transmitido: false,
      assinado: false,
      motivo: motivo,
      // Passo 5 — lista do lint embutida na EVIDENCIA (zero violações = []).
      lint: pendencias.map(function (p) {
        return p.campo + ' [' + p.onde + ']: ' + p.mensagem
      }),
    }

    try {
      const diagCol = $app.findCollectionByNameOrId('nfe_diag')
      const diag = new Record(diagCol)
      diag.set('company', companyId)
      diag.set('test', 'EVIDENCIA envelope 4.00')
      diag.set('status', pendencias.length > 0 ? 'pendente' : ok ? 'montado' : 'erro')
      diag.set('verdict', ok ? 'ok' : 'erro')
      diag.set('exit', ok ? chave : motivo)
      diag.set('detail', JSON.stringify(evidencia))
      $app.save(diag)
    } catch (err) {
      console.error('[nfe v2] falha ao gravar EVIDENCIA no nfe_diag: ' + String(err))
    }

    // Passo 5 — CHECKLIST: com QUALQUER pendência, NÃO transmite e responde a
    // lista completa nomeada (HTTP 400 + pendencias[], formato que o modal
    // Emitir NFe já consome como checklist de revisão).
    if (pendencias.length > 0) {
      console.warn(
        '[nfe v2] revisão pré-transmissão: ' +
          pendencias.length +
          ' pendência(s) — nada transmitido',
      )
      return e.json(400, {
        ok: false,
        status: 'pendente',
        motivo:
          'Revisão pré-transmissão: ' + pendencias.length + ' pendência(s). Nada foi transmitido.',
        pendencias: pendencias,
      })
    }

    if (!ok) {
      console.warn('[nfe v2] envelope não montado: ' + motivo)
      return e.json(200, { ok: false, status: 'erro', motivo: motivo })
    }

    console.log(
      '[nfe v2] envelope 4.00 montado: chave=' +
        chave +
        ' (' +
        chave.length +
        ' dígitos) cDV=' +
        cDV,
    )

    return e.json(200, {
      ok: true,
      status: 'montado',
      motivo: 'Envelope 4.00 montado. Transmissão à SEFAZ e assinatura ainda não implementadas.',
      chave: chave,
      numero: nNF,
      serie: series,
      cDV: cDV,
    })
  } catch (errFatal) {
    // 0.0.370 — nunca responder 500: falha não tratada vira JSON estruturado.
    console.error('[nfe v2] erro não tratado na transmissão: ' + String(errFatal))
    try {
      const diagColF = $app.findCollectionByNameOrId('nfe_diag')
      const diagF = new Record(diagColF)
      diagF.set('company', companyId)
      diagF.set('test', 'ERRO fatal (catch geral)')
      diagF.set('status', 'erro')
      diagF.set('verdict', 'erro')
      diagF.set('exit', String(errFatal))
      diagF.set('detail', JSON.stringify({ sale_id: saleId, erro: String(errFatal) }))
      $app.save(diagF)
    } catch (_) {}
    return e.json(200, {
      ok: false,
      status: 'erro',
      motivo: 'Erro interno na transmissão da NFe: ' + String(errFatal),
    })
  }
})
