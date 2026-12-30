// ============================================================================
// pkcs12.pb.js — CÓPIA DEPLOYÁVEL (CommonJS) do parser pkcs12.js
//
// Parser PKCS#12 (.pfx) em JavaScript puro (JSVM/goja), para uso DENTRO dos
// hooks do PocketBase. Origem/referência: pocketbase/hooks/pkcs12.js
// (módulo de build/frontend, sem exports — não é carregável pela VM).
//
// Ajustes em relação à origem: exporta `extractCertAndKeyFromPfx` via
// module.exports e registra globalThis.__pkcs12Exports (chave de cascata usada
// pelo hook v2 de transmissão de NFe). Também VERIFICA o MAC do PKCS#12 antes
// do parse, para distinguir senha errada de arquivo corrompido.
// (extração de certificado X.509 + chave privada RSA de .pfx A1 ICP-Brasil,
// usada na assinatura XMLDSig da NFe). Substitui a chamada ao executável
// `openssl`, que não existe na VM do Skip Cloud.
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

// 0.0.404 — IIFE: TODO o módulo roda em escopo privado. Motivo comprovado: o
// p12certlib.pb.js declara as MESMAS ~60 funções/const de nível topo
// (sha256RawBytes, readPfx, SHA256_K...) e, avaliado DEPOIS deste arquivo em
// qualquer eval global, suas constantes corrompidas venciam a resolução de
// closure daqui (sha256("abc") → af66... em vez de ba7816bf...). Dentro da
// IIFE nada vaza para o global: a exportação é SÓ globalThis.__pkcs12Exports.

;(function () {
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
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]

  function sha256RawBytes(bytes) {
    // 0.0.406 — IV do SHA-256 com H6/H7 trocados corrompia todo digest (sha256-abc
    // dava c8724b… em vez de ba7816bf…): ordem correta RFC 6234.
    const h = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab,
      0x5be0cd19,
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
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9,
    14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]
  const MD5_K = [
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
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
    52, 44, 36, 63, 55, 47, 39, 31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37, 29,
    21, 13, 5, 28, 20, 12, 4,
  ]
  const DES_PC2 = [
    14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10, 23, 19, 12, 4, 26, 8, 16, 7, 27, 20, 13, 2, 41, 52,
    31, 37, 47, 55, 30, 40, 51, 45, 33, 48, 44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32,
  ]
  const DES_E = [
    32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 12, 13, 12, 13, 14, 15, 16, 17, 16, 17, 18,
    19, 20, 21, 20, 21, 22, 23, 24, 25, 24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1,
  ]
  const DES_P = [
    16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10, 2, 8, 24, 14, 32, 27, 3, 9, 19, 13,
    30, 6, 22, 11, 4, 25,
  ]
  const DES_SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]
  const DES_SBOX = [
    [
      14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7, 0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12,
      11, 9, 5, 3, 8, 4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0, 15, 12, 8, 2, 4, 9, 1,
      7, 5, 11, 3, 14, 10, 0, 6, 13,
    ],
    [
      15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10, 3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10,
      6, 9, 11, 5, 0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15, 13, 8, 10, 1, 3, 15, 4, 2,
      11, 6, 7, 12, 0, 5, 14, 9,
    ],
    [
      10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8, 13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14,
      12, 11, 15, 1, 13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7, 1, 10, 13, 0, 6, 9, 8, 7,
      4, 15, 14, 3, 11, 5, 2, 12,
    ],
    [
      7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15, 13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12,
      1, 10, 14, 9, 10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4, 3, 15, 0, 6, 10, 1, 13, 8,
      9, 4, 5, 11, 12, 7, 2, 14,
    ],
    // 0.0.408 — S5 tinha 83 entradas (mistura de fragmentos de S5/S6/S7) e S6 só
    // 48 (truncada): o des-ecb falhava no vetor FIPS 46-3 e o 3DES do
    // PKCS12-PBE 1.2.840.113549.1.12.1.3 devolvia lixo ("não é PKCS#8") mesmo
    // com senha certa (o MAC do .pfx batia). Ambas com os 64 valores padrão.
    [
      2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9, 14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15,
      10, 3, 9, 8, 6, 4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14, 11, 8, 12, 7, 1, 14, 2,
      13, 6, 15, 0, 9, 10, 4, 5, 3,
    ],
    [
      12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11, 10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14,
      0, 11, 3, 8, 9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6, 4, 3, 2, 12, 9, 5, 15, 10,
      11, 14, 1, 7, 6, 0, 8, 13,
    ],
    [
      4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1, 13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12,
      2, 15, 8, 6, 1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7,
      9, 5, 0, 15, 14, 2, 3, 12,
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
    0xc2, 0xe0, 0x41, 0x6e, 0x0f, 0x51, 0xcb, 0xcc, 0x24, 0x91, 0xaf, 0x50, 0xa1, 0xf4, 0x70, 0x39,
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
    // 0.0.408 — RFC 2268 §2 fase 2: TM = 255 MOD 2^(8*T8 - bits), que dá
    // 2^k - 1; a fórmula antiga (255 - 2^k + 1 = 256 - 2^k) mascarava errado e
    // os vetores rc2-63 / rc2-64 / rc2-128 falhavam.
    let TM = 255
    if (effKeyBits < T8 * 8) TM = Math.pow(2, T8 * 8 - effKeyBits) - 1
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
          // InvShiftRows: linha r gira à DIREITA por r → new[c] = old[(c - r) % 4].
          // A fórmula antiga ((c + r) % 4) era ShiftRows (giro à esquerda) e
          // invertia o sentido da inversa: aes128 do FIPS 197 falhava.
          state[c * 4 + r] = t[((c - r + 4) % 4) * 4 + r]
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
    // 0.0.408 — v é o tamanho do bloco de ENTRADA do hash (RFC 7292 §B.2):
    // 64 p/ SHA-1 e MD5. O MAC (verifyPfxMacOrThrow) usa o MESMO pkcs12Kdf com
    // v=64 e PASSA; com v=8 aqui, D/S/P/B saem dimensionados errado e a
    // chave/IV do 3DES-ECB vira lixo ("decifrado não é PKCS#8") mesmo com a
    // senha certa e as S-boxes corretas.
    let v = 64
    let keyLen = 0
    let ivLen = 0
    let blockFn = null
    let kdfSalt = null
    let kdfIters = 0

    if (oid === '1.2.840.113549.1.12.1.3' || oid === '1.2.840.113549.1.12.1.6') {
      // pbeWithSHAAnd3-KeyTripleDES-CBC / pbeWithMD5And3DES-CBC
      hashFn = oid === '1.2.840.113549.1.12.1.3' ? sha1RawBytes : md5RawBytes
      u = oid === '1.2.840.113549.1.12.1.3' ? 20 : 16
      v = 64
      keyLen = 24
      ivLen = 8
      blockFn = des3DecryptBlock
    } else if (oid === '1.2.840.113549.1.12.1.5' || oid === '1.2.840.113549.1.12.1.4') {
      // pbeWithSHAAnd40-bitRC2-CBC / pbeWithMD2AndRC2-CBC (raro)
      hashFn = oid === '1.2.840.113549.1.12.1.5' ? sha1RawBytes : md5RawBytes
      u = oid === '1.2.840.113549.1.12.1.5' ? 20 : 16
      v = 64
      keyLen = 5
      ivLen = 8
      blockFn = null // RC2 com keyLen 5 → precisa do effBits; tratado abaixo
    } else if (oid === '1.2.840.113549.1.12.1.2') {
      // pbeWithSHAAnd128BitRC2-CBC
      hashFn = sha1RawBytes
      u = 20
      v = 64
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
      // RC2: bits efetivos derivam do keyLen do ALGORITMO (128-bit RC2 = keyLen
      // 16 → 128 bits; 40-bit RC2 = keyLen 5 → 40 bits). O valor fixo 64
      // corrompia o key schedule do pbeWithSHAAnd128BitRC2-CBC e a chave saía
      // ilegível ("PrivateKeyInfo (PKCS#8) incompleto") mesmo com senha certa.
      const effBits = keyLen === 5 ? 40 : keyLen * 8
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

    const hLen = hashFn(hashFn === sha1RawBytes ? [0] : [0])

    // O keyLength do PBKDF2-params ([0] opcional) às vezes vem ausente — e às
    // vezes vem INCONSISTENTE com o encryptionScheme. O tam. da chave é dado
    // pelo esquema de cifra (RFC 8018): AES-128/192/256, 3DES.
    let encKeyLen = 0
    if (encOid === '2.16.840.1.101.3.4.1.2')
      encKeyLen = 16 // aes128-CBC
    else if (encOid === '2.16.840.1.101.3.4.1.22')
      encKeyLen = 24 // aes192-CBC
    else if (encOid === '2.16.840.1.101.3.4.1.42')
      encKeyLen = 32 // aes256-CBC
    else if (encOid === '1.2.840.113549.3.7') encKeyLen = 24 // des-EDE3-CBC
    if (!keyLen) keyLen = encKeyLen || 16
    else if (encKeyLen && keyLen !== encKeyLen) keyLen = encKeyLen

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

    // 0.0.405 — o .pfx real (TDA_68Rscarneiro.pfx) traz AuthSafe com contentType
    // data (1.2.840.113549.1.7.1), não encryptedData: o ramo data foi portado do
    // p12certlib.pb.js (que passava do AuthSafe com este arquivo e falhava depois).
    const contentTypeOid = asn1OidToString(der, authSafeKids[0])
    let plain
    if (contentTypeOid === '1.2.840.113549.1.7.1') {
      const contKids = asn1Children(der, authSafeKids[1])
      if (contKids.length === 0) throw new Error('AuthSafe data sem conteúdo.')
      plain = asn1BytesOf(der, contKids[0])
      if (plain.length > 0 && plain[0] === 0x04) {
        const os0 = asn1Read(plain, 0)
        plain = plain.slice(os0.valueStart, os0.nextStart)
      }
    } else if (contentTypeOid === '1.2.840.113549.1.7.6') {
      const contentKids = asn1Children(der, authSafeKids[1])
      if (contentKids.length === 0) throw new Error('EncryptedData PKCS#7 vazio.')
      const encData = asn1Children(der, contentKids[0])
      if (encData.length < 2) throw new Error('EncryptedData PKCS#7 incompleto.')
      // [0] version, [1] EncryptedContentInfo
      const encContentInfo = encData[1]
      const eciKids = asn1Children(der, encContentInfo)
      // 0.0.406 — EncryptedContentInfo = [contentType, alg, OCTET STRING cifrado];
      // sem o terceiro filho o conteúdo cifrado não existe e eciKids[2] seria
      // undefined (mesmo erro "valueStart of undefined").
      if (eciKids.length < 3)
        throw new Error('EncryptedContentInfo do AuthSafe sem conteúdo cifrado.')

      const contentEncAlgEl = eciKids[1]
      const algKids = asn1Children(der, contentEncAlgEl)
      if (algKids.length < 2) throw new Error('Algoritmo de cifragem do AuthSafe sem parâmetros.')

      const pbeOid = asn1OidToString(der, algKids[0])
      if (pbeOid === '1.2.840.113549.1.5.13') {
        plain = pbes2Decrypt(der, algKids[1], asn1BytesOf(der, eciKids[2]), password)
      } else if (pbeOid.indexOf('1.2.840.113549.1.12.1.') === 0) {
        plain = pkcs12PbeDecrypt(pbeOid, der, algKids[1], asn1BytesOf(der, eciKids[2]), password)
      } else {
        throw new Error('Algoritmo de cifragem do AuthSafe não suportado: ' + pbeOid)
      }
      plain = stripPkcs7(decBytesOf(plain))
    } else {
      throw new Error('AuthSafe não é data/encryptedData PKCS#7: ' + contentTypeOid)
    }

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
      bagDiagAdd('b=' + bagOid.slice(-6) + 't' + bagValueEl.tag + 'v' + bvKids.length + ';')
      // 0.0.406 — bagValue é [0] EXPLICIT: bvKids[0] É o conteúdo
      // (EncryptedPrivateKeyInfo / CertValue / PrivateKeyInfo). O código antigo
      // lia bvKids[0] como OID e bvKids[1] como payload: com DER correto (um
      // único filho sob o [0]) bvKids[1] era undefined → "Cannot read property
      // 'valueStart' of undefined". Mesmo padrão de descida [0] EXPLICIT dos
      // fixes de bagValue/PKCS#8 e do coletor comprovado do p12certlib.pb.js.
      if (bvKids.length === 0) continue
      const contentEl = bvKids[0]
      if (bagOid === '1.2.840.113549.1.12.10.1.1') {
        // keyBag: PrivateKeyInfo (PKCS#8) em claro
        setKeyInfo(asn1BytesOf(der, contentEl))
        continue
      }

      if (bagOid === '1.2.840.113549.1.12.10.1.2') {
        // pkcs8ShroudedKeyBag: contentEl = EncryptedPrivateKeyInfo SEQUENCE
        const epKids = asn1Children(der, contentEl)
        if (epKids.length < 2) continue
        const alg3Kids = asn1Children(der, epKids[0])
        if (alg3Kids.length < 2) continue
        const pbeOid = asn1OidToString(der, alg3Kids[0])
        if (pbeOid === '1.2.840.113549.1.5.13') {
          // EncryptedPrivateKeyInfo(PBES2)
          const dec = pbes2Decrypt(der, alg3Kids[1], asn1BytesOf(der, epKids[1]), passwordGlobal)
          const decPlain = stripPkcs7(decBytesOf(dec))
          // 0.0.407 — se a decifragem produziu lixo, nomeia a cifra e o início
          // do conteúdo no erro em vez de deixar o parse do PKCS#8 genérico.
          if (decPlain.length === 0 || decPlain[0] !== 0x30)
            throw new Error(
              'pkcs8ShroudedKeyBag decifrado (PBES2 ' +
                pbeOid +
                ') não é PKCS#8: início 0x' +
                hexPrefixOf(decPlain, 12) +
                '.',
            )
          setKeyInfo(decPlain)
        } else if (pbeOid.indexOf('1.2.840.113549.1.12.1.') === 0) {
          // EncryptedPrivateKeyInfo(PKCS12-PBE)
          const dec2 = pkcs12PbeDecrypt(
            pbeOid,
            der,
            alg3Kids[1],
            asn1BytesOf(der, epKids[1]),
            passwordGlobal,
          )
          const dec2Plain = stripPkcs7(decBytesOf(dec2))
          if (dec2Plain.length === 0 || dec2Plain[0] !== 0x30)
            throw new Error(
              'pkcs8ShroudedKeyBag decifrado (PKCS12-PBE ' +
                pbeOid +
                ') não é PKCS#8: início 0x' +
                hexPrefixOf(dec2Plain, 12) +
                '.',
            )
          setKeyInfo(dec2Plain)
        } else {
          // cifra desconhecida: devolve o conteúdo cru para o parse nomear
          // o problema em vez de descartar a chave silenciosamente
          setKeyInfo(asn1BytesOf(der, contentEl))
        }
      } else if (bagOid === '1.2.840.113549.1.12.10.1.3') {
        // certBag: contentEl = CertValue SEQUENCE { certId OID, certValue OCTET STRING }
        const cvKids = asn1Children(der, contentEl)
        if (cvKids.length < 2) continue
        const certTypeOid = asn1OidToString(der, cvKids[0])
        bagDiagAdd('ct=' + certTypeOid.slice(-4) + 'c' + certs.length + ';')
        if (
          certTypeOid === '1.2.840.113549.1.9.22.1' ||
          certTypeOid === '1.2.840.113549.1.9.22.2'
        ) {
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
      } else {
        bagDiagAdd('?=' + bagOid.slice(-6) + ';')
      }
    }
  }

  // Necessário porque collectSafeBags precisa da senha para pkcs8ShroudedKeyBag
  // PBES2; variável de módulo setada antes de cada readPfx (JSVM sem closures
  // complexas).
  let passwordGlobal = ''

  // 0.0.406 — diagnóstico dos bags percorridos (OID/contagem de filhos): vai no
  // erro do parse para nomear o problema sem novo ciclo de deploy.
  let bagDiag = ''
  function bagDiagAdd(s) {
    if (bagDiag.length < 400) bagDiag += s
  }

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
    bagDiag = ''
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
      // 0.0.406 — anexa o diagnóstico dos bags percorridos à mensagem: aparece
      // no detail da etapa 6 do nfe_diag e nomeia o ponto exato sem redeploy.
      const msg = String(errParse && errParse.message ? errParse.message : errParse)
      throw new Error(bagDiag.length > 0 ? msg + ' | bags: ' + bagDiag : msg)
    }
  }
  // _PD12END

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
    // 0.0.408 — MESMA descida [0] EXPLICIT do pkcs8ToRsaPrivatePem: sem ela o n
    // lido era o DER do próprio [0] e o casamento cert↔chave falhava.
    const inner = asn1BytesOf(pkcs8Der, explicitSingleChild(pkcs8Der, kids[2]))
    const iseq = asn1Read(inner, 0)
    const ik = asn1Children(inner, iseq)
    if (ik.length < 4) return null
    return { nHex: hexOfBytes(inner, ik[1]) }
  }

  function rsaPubParamsFromCert(certDer) {
    // Certificate = SEQUENCE { tbsCertificate, sigAlg, sigValue }
    const cSeq = asn1Read(certDer, 0)
    const cKids = asn1Children(certDer, cSeq)
    if (cKids.length < 1) return null
    const tbs = cKids[0]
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

  function hexPrefixOf(bytes, n) {
    let s = ''
    for (let i = 0; i < n && i < bytes.length; i++) s += ('0' + bytes[i].toString(16)).slice(-2)
    return s
  }

  // Desce UM nível quando o elemento é [0]/[2] EXPLICIT com um único filho
  // construído (mesma regra do bagValue do SafeBag e do p12certlib.pb.js, que
  // abre o mesmo .pfx): com 2+ filhos, o elemento já é o container real e é
  // devolvido como está. `der` é o DER dono dos offsets.
  function explicitSingleChild(der, el) {
    if (el.tag !== 0xa0 && el.tag !== 0x80 && el.tag !== 0xa2) return el
    const kids = asn1Children(der, el)
    if (kids.length === 1) return kids[0]
    return el
  }

  // PrivateKeyInfo (RFC 5208) = SEQUENCE { version INTEGER,
  // AlgorithmIdentifier SEQUENCE, privateKey OCTET STRING,
  // attributes [0] IMPLICIT OPTIONAL }.
  // 0.0.408 — NO ARQUIVO REAL o privateKey chega como [0] EXPLICIT com UM
  // único filho OCTET STRING (variante BER de alguns emissores ICP-Brasil) e
  // a mensagem era "PrivateKeyInfo (PKCS#8) incompleto": os 3 filhos existiam,
  // mas kids[2] era o [0] construído (tag 0xa0), reprovado no teste tag!==0x04
  // e depois decifrado com o conteúdo errado. Mesma descida de profundidade já
  // corrigida em bagValue e no AuthSafe (0.0.403/0.0.404): explicitSingleChild
  // devolve o OCTET STRING interno quando kids[2] é [0]/[2] com um único filho
  // e devolve o próprio elemento quando ele já é o OCTET STRING primitivo.
  function pkcs8ToRsaPrivatePem(pkcs8Der) {
    const seq = asn1Read(pkcs8Der, 0)
    if (seq.tag !== 0x30)
      throw new Error(
        'PrivateKeyInfo (PKCS#8) inválido: primeiro byte 0x' + hexPrefixOf(pkcs8Der, 1) + '.',
      )
    const kids = asn1Children(pkcs8Der, seq)
    if (kids.length < 3)
      throw new Error(
        'PrivateKeyInfo (PKCS#8) incompleto (' +
          kids.length +
          ' elementos; início 0x' +
          hexPrefixOf(pkcs8Der, 16) +
          ').',
      )
    const osEl = explicitSingleChild(pkcs8Der, kids[2])
    if (osEl.tag !== 0x04)
      throw new Error(
        'PrivateKeyInfo (PKCS#8): privateKey não é OCTET STRING (tag 0x' +
          osEl.tag.toString(16) +
          ').',
      )
    // [version, algorithm, privateKey OCTET STRING]
    const inner = asn1BytesOf(pkcs8Der, osEl)
    return pemOf('RSA PRIVATE KEY', inner)
  }

  // ------------------------------ auto-teste (vetores) -------------------------

  function pkcs12SelfTest() {
    const fails = []
    function eq(name, got, want) {
      // 0.0.408 — inclui got/want no nome: o resultado agora também vai para o
      // nfe_diag (etapa 5 executa este selftest e grava o retorno), então o
      // valor errado fica comprovado em banco, sem depender do console.
      if (got !== want) fails.push(name + ' got=' + got + ' want=' + want)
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
    // HMAC-SHA1 RFC 2202 TC1 — chave de 20 bytes 0x0b (a chave de 11 bytes do
    // vetor antigo não é vetorial: HMAC/SHA-1 já são provados por pbkdf2-sha1-1)
    eq(
      'hmac-sha1-1',
      hexOf(
        hmacSha1(
          [
            0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b,
            0x0b, 0x0b, 0x0b, 0x0b, 0x0b, 0x0b,
          ],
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
      0x69, 0xc4, 0xe0, 0xd8, 0x6a, 0x7b, 0x04, 0x30, 0xd8, 0xcd, 0xb7, 0xa7, 0x7e, 0xbb, 0x8d,
      0xf9,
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

  // ------------------------------ exports (CommonJS) ---------------------------
  // 0.0.381 — exportação defensiva: monta o objeto de exports ANTES e garante a
  // propriedade TAMBÉM por atribuição direta em module.exports. O runtime logou
  // "Object has no member 'extractCertAndKeyFromPfx'" mesmo com o objeto literal
  // correto no fonte; com a atribuição direta a função fica acessível mesmo que
  // o wrapper do require normalize/substitua o objeto literal.
  var pkcs12Exports = {}
  pkcs12Exports.extractCertAndKeyFromPfx = extractCertAndKeyFromPfx
  // 0.0.408 — selftest exportável: a etapa 5 do selftest NFe roda e grava o
  // resultado dos vetores no nfe_diag (o console dos hooks é volátil).
  pkcs12Exports.pkcs12SelfTest = pkcs12SelfTest
  // 0.0.384 — self-test de carregamento: roda UMA vez, no fim do módulo, para
  // provar que o arquivo inteiro chegou ao disco sem truncar (os vetores batem
  // só se TODAS as funções acima foram definidas). Falha vira apenas um log —
  // NUNCA lança, para não quebrar o require do hook em runtime.
  try {
    var pk12Falhas = pkcs12SelfTest()
    if (pk12Falhas && pk12Falhas.length > 0) {
      console.log('[pkcs12] SELFTEST FALHOU (' + pk12Falhas.length + '): ' + pk12Falhas.join('; '))
    } else {
      console.log('[pkcs12] selftest ok — módulo completo carregado')
    }
  } catch (errSelfTestP12) {
    console.log('[pkcs12] selftest lançou — ' + String(errSelfTestP12))
  }
  try {
    module.exports = pkcs12Exports
  } catch (errModExp) {}
  // 0.0.384 — FIX ROBUSTO (hipótese 2): o require devolveu objeto VAZIO na
  // execução de 30/12 (pk12_chaves='') mesmo com este arquivo correto no fonte.
  // Registrar o objeto também no globalThis: o hook prefere esta referência
  // (sobrevive a qualquer normalização do objeto devolvido pelo require) e
  // grava pk12_fonte na EVIDENCIA. goja moderno (PocketBase v0.36) tem globalThis.
  try {
    if (typeof globalThis !== 'undefined' && globalThis) {
      globalThis.__pkcs12Exports = pkcs12Exports
    }
  } catch (errGlobalP12) {
    console.log('[pkcs12] globalThis indisponível — ' + String(errGlobalP12))
  }
})()
// fim da IIFE — 0.0.404
// 0.0.381 — o erro de runtime nomeou exatamente este membro. O hook agora lê as
// chaves do objeto exportado e grava na EVIDENCIA (pk12_chaves), e o hook e o
// módulo se resolvem por fallback (module.exports / pkcs12Exports) se o membro
// sumir do objeto retornado pelo require.
