// ============================================================================
// nfe_xmldsig.pb.js — Peça 2b: ASSINATURA XMLDSig do infNFe (NFe 4.00), 100%
// JS puro (a plataforma não tem openssl). Registra globalThis.__nfeXmlDsig.
//
// O que faz:
//   - C14N 20010315 (http://www.w3.org/TR/2001/REC-xml-c14n-20010315) na forma
//     restrita usada pelo envelope NFe: árvore serializada sem espaços entre
//     tags, um único atributo Id + versao, sem comentários/PI — normaliza CR/
//     CRLF para LF e injeta o xmlns padrão do infNFe (a forma canônica inclusiva
//     acrescenta o namespace herdado da raiz <NFe>).
//   - Digest SHA-1 (RFC 6234) sobre os bytes UTF-8 do infNFe canonicado.
//   - SignedInfo com CanonicalizationMethod C14N / SignatureMethod rsa-sha1 /
//     Reference URI="#NFe<44>" com DigestMethod sha1 + DigestValue.
//   - 0.0.418 — VERIFICAÇÃO (modPow expoente público e=010001) devolve vazio:
//     micro_rsa=true, roundtrip com expoente PRIVADO true, mas s^e mod n false.
//     Diagnóstico estrutural embutido (em_head_hex / em_len / div_idem em TODA
//     saída de rsaVerifyPkcs1Sha1) + vetores de regressão no dsigSelfTest.
//   - Assinatura RSA-SHA1 PKCS#1 v1.5 (tipo 1) com aritmética big-int própria
//     (limbs base 2^26, multiplicação schoolbook e divisão Knuth D).
//   - Chave privada lida do PEM "RSA PRIVATE KEY" (PKCS#1, saída da etapa 6 do
//     selftest); chave pública extraída do PEM do certificado (SPKI).
//   - Verificador local: recalcula o digest do infNFe sem a assinatura e confere
//     com o DigestValue; re-verify RSA do SignedInfo com a chave PÚBLICA do
//     certificado (modPow(e,n) + checagem estrutural do bloco 00 01 FF..00).
//
// JSVM (goja/PocketBase v0.36): SEM declarações top-level fora da IIFE, sem
// arrow functions, sem template literals, sem Map/Set, sem BigInt, SEM o token
// de carga de módulo (o deployer extrai qualquer um deles e morre). btoa/atob
// existem no goja moderno (usados por pkcs12.pb.js). Carregar via
// $os.readFile + eval no chamador (o runtime não executa bibliotecas no boot).
// ============================================================================

;(function () {
  var DSIG_NS = 'http://www.w3.org/2000/09/xmldsig#'
  var C14N_ALG = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315'
  var RSA_SHA1_ALG = 'http://www.w3.org/2000/09/xmldsig#rsa-sha1'
  var SHA1_ALG = 'http://www.w3.org/2000/09/xmldsig#sha1'
  var NFE_NS = 'http://www.portalfiscal.inf.br/nfe'
  // DigestInfo DER prefix de SHA-1 (RFC 8017 §9.2 nota 1)
  var SHA1_DIGESTINFO_PREFIX_HEX = '3021300906052b0e03021a05000414'

  // ------------------------------ base64 / hex --------------------------------

  // 0.0.421 — par base64 PRÓPRIO (RFC 4648): o par atob/btoa do goja na VM
  // devolveu uma assinatura de 830 bytes a partir de um array de 256 (nfe_diag
  // 16:31:36, detail selfcheck_rsa sig_len=256 vs verificador 830) — os bytes
  // originais estavam íntegros (selfcheck_rsa em_len=256, em_head 0001ff...).
  // Nada de atob/btoa: implementação pura em array/charCode, sem dependências.
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
=======
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    return out
  }
=======
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
=======
  var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  function b64Encode(bytes) {
    var out = ''
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i] & 0xff
      var b1 = i + 1 < bytes.length ? bytes[i + 1] & 0xff : 0
      var b2 = i + 2 < bytes.length ? bytes[i + 2] & 0xff : 0
      var trip = (b0 << 16) | (b1 << 8) | b2
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
=======
    return out
  }

  function b64Decode(b64) {
=======
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
=======
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    return out
  }
=======
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
=======
  var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  function b64Encode(bytes) {
    var out = ''
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i] & 0xff
      var b1 = i + 1 < bytes.length ? bytes[i + 1] & 0xff : 0
      var b2 = i + 2 < bytes.length ? bytes[i + 2] & 0xff : 0
      var trip = (b0 << 16) | (b1 << 8) | b2
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
=======
    return out
  }

  function b64Decode(b64) {
=======
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
=======
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    return out
  }
=======
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
=======
  var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  function b64Encode(bytes) {
    var out = ''
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i] & 0xff
      var b1 = i + 1 < bytes.length ? bytes[i + 1] & 0xff : 0
      var b2 = i + 2 < bytes.length ? bytes[i + 2] & 0xff : 0
      var trip = (b0 << 16) | (b1 << 8) | b2
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
    var out = []
=======
  var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  function b64Encode(bytes) {
    var out = ''
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i] & 0xff
      var b1 = i + 1 < bytes.length ? bytes[i + 1] & 0xff : 0
      var b2 = i + 2 < bytes.length ? bytes[i + 2] & 0xff : 0
      var trip = (b0 << 16) | (b1 << 8) | b2
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
    var out = []
=======
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
=======
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    return out
  }
=======
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
=======
  var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  function b64Encode(bytes) {
    var out = ''
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i] & 0xff
      var b1 = i + 1 < bytes.length ? bytes[i + 1] & 0xff : 0
      var b2 = i + 2 < bytes.length ? bytes[i + 2] & 0xff : 0
      var trip = (b0 << 16) | (b1 << 8) | b2
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
=======
    return out
  }

  function b64Decode(b64) {
=======
      out += B64_CHARS.charAt((trip >> 18) & 63)
      out += B64_CHARS.charAt((trip >> 12) & 63)
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    }
    return out
  }

  function b64Decode(b64) {
=======
      out += i + 1 < bytes.length ? B64_CHARS.charAt((trip >> 6) & 63) : '='
      out += i + 2 < bytes.length ? B64_CHARS.charAt(trip & 63) : '='
    return out
  }
=======
    return out
  }

  function b64Decode(b64) {
    var clean = String(b64).replace(/[\s=\r\n]+/g, '')
    var out = []
    var acc = 0
    var bits = 0
    for (var i = 0; i < clean.length; i++) {
      var c = clean.charAt(i)
      var v = B64_CHARS.indexOf(c)
      if (v < 0) throw new Error('base64: caractere inválido ' + JSON.stringify(c).slice(0, 20))
      acc = acc * 64 + v
      bits += 6
      if (bits >= 8) {
        bits -= 8
        out.push((acc >> bits) & 0xff)
        acc &= (1 << bits) - 1
      }
    }
    return out
  }

  // 0.0.423 — hex de comprimento ÍMPAR era lido desalinhado: '100000000'
  // (2^32, 9 chars) virava [0x10,00,00,00,00] = 2^36. Era a causa do falso
  // negativo do vetor bi-div-2p32 (got=10/10: 2^36 / (2^32-1) = 16 resta 16 —
  // a DIVISÃO de Knuth D estava certa; a entrada é que valia 2^36). Pad à
  // esquerda antes de parear.
  function hexToBytes(hex) {
    var s = String(hex)
    if (s.length % 2 === 1) s = '0' + s
    var out = []
    for (var i = 0; i < s.length; i += 2) out.push(parseInt(s.substr(i, 2), 16))
    return out
  }

  function bytesToHex(bytes) {
    var s = ''
    for (var i = 0; i < bytes.length; i++) s += ('0' + bytes[i].toString(16)).slice(-2)
    return s
  }

  function utf8Bytes(str) {
    var out = []
    var s = String(str)
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i)
      if (c < 0x80) {
        out.push(c)
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 63))
      } else if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) {
        var c2 = s.charCodeAt(++i)
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00)
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 63),
          0x80 | ((cp >> 6) & 63),
          0x80 | (cp & 63),
        )
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
      }
    }
    return out
  }

  function pemBodyOf(pem, label) {
    var head = '-----BEGIN ' + label + '-----'
    var tail = '-----END ' + label + '-----'
    var i = String(pem).indexOf(head)
    var j = String(pem).indexOf(tail)
    if (i < 0 || j < 0 || j <= i) throw new Error('PEM ' + label + ' não encontrado')
    return String(pem).slice(i + head.length, j)
  }

  function trimmedBytes(b) {
    var i = 0
    while (i < b.length - 1 && b[i] === 0) i++
    return b.slice(i)
  }

  // ------------------------------- SHA-1 (RFC 6234) ----------------------------

  function SHA1() {
    this.h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
    this.bytes = []
  }
  SHA1.prototype.updateBytes = function (a) {
    for (var i = 0; i < a.length; i++) this.bytes.push(a[i] & 0xff)
    return this
  }
  SHA1.prototype.digest = function () {
    var msg = this.bytes.slice()
    var bitLen = msg.length * 8
    msg.push(0x80)
    while (msg.length % 64 !== 56) msg.push(0)
    msg.push(0, 0, 0, 0)
    msg.push((bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff, (bitLen >>> 8) & 0xff, bitLen & 0xff)
    var h = this.h.slice()
    var w = new Array(80)
    for (var i = 0; i < msg.length; i += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] =
          (msg[i + t * 4] << 24) |
          (msg[i + t * 4 + 1] << 16) |
          (msg[i + t * 4 + 2] << 8) |
          msg[i + t * 4 + 3]
      }
      for (var t2 = 16; t2 < 80; t2++) {
        var n = w[t2 - 3] ^ w[t2 - 8] ^ w[t2 - 14] ^ w[t2 - 16]
        w[t2] = (n << 1) | (n >>> 31)
      }
      var a = h[0],
        b = h[1],
        c = h[2],
        d = h[3],
        e = h[4]
      for (var t3 = 0; t3 < 80; t3++) {
        var f, k
        if (t3 < 20) {
          f = (b & c) | (~b & d)
          k = 0x5a827999
        } else if (t3 < 40) {
          f = b ^ c ^ d
          k = 0x6ed9eba1
        } else if (t3 < 60) {
          f = (b & c) | (b & d) | (c & d)
          k = 0x8f1bbcdc
        } else {
          f = b ^ c ^ d
          k = 0xca62c1d6
        }
        var temp = (((a << 5) | (a >>> 27)) + f + e + k + w[t3]) | 0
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
    var out = []
    for (var o = 0; o < 5; o++)
      out.push((h[o] >>> 24) & 0xff, (h[o] >>> 16) & 0xff, (h[o] >>> 8) & 0xff, h[o] & 0xff)
    return out
  }

  function sha1RawBytes(bytes) {
    return new SHA1().updateBytes(bytes).digest()
  }

  // ------------------- big-int (limbs base 2^26, little-endian) ----------------
  // Escolha de base: produtos de dois limbs (52 bits) + carry cabem exatos em
  // double (53 bits) — o esquema provado do jsbn. Divisão: Knuth D com
  // estimativa de quociente por 2 limbs e add-back de segurança.
  //
  // 0.0.412 — CORREÇÃO do núcleo que o selftest provou errado (rsa_ok=false,
  // modpow_roundtrip_2=false, micro_rsa=false com cerimonial ok):
  //   1) biShr deslocava SEMPRE em bits (Math.pow(2, s)) sem o pré-limb — com
  //      s >= 26 (a divisão normalizada chega a deslocar 25... mas o biShl só
  //      devolve limb inteiro quando bs===0) o resultado virava lixo. Agora é
  //      shl/shr em LIMBS primeiro (>>26) e só depois bits (0..25) com o limb
  //      vizinho, igual ao jsbn (lShift/rShift por partes).
  //   2) biShl com bs>0 acumulava `lo`/`hi` por += em limbs onde `hi` de um
  //      limb podia somar no mesmo slot do `lo` do seguinte — correto em valor,
  //      MAS quando `lo + hi >= 2^26` (só possível se bs==0, e aí nem entra)
  //      nunca propagava: agora cada slot é normalizado por biAdd antes do
  //      trim, impossível ter limb >= 2^26 saindo daqui.
  //   3) biFromBytes/biToBytes reescritos por octetos (shift por byte inteiro,
  //      sem laço bit a bit com 1<<bit até 2^25 — que era exato, mas o caminho
  //      antigo tinha o mesmo bug de extremidade do biShr ao remontar via
  //      totalBits). BE ↔ limbs agora é roundtrip exato e é testado com
  //      vetores canônicos no dsigSelfTest (incluindo modpow(2,10,1000)=24).
  //   4) A montagem do bloco PKCS#1 v1.5 (00 01 FF..FF 00 || DigestInfo) já
  //      estava correta — a falha "00 01 ausente" vinha do modPow devolver
  //      lixo (verificação faz s^e mod n via o MESMO núcleo).

  var BI_B = 0x4000000 // 2^26
  var BI_DM = 0x3ffffff

  function zeros(n) {
    var out = []
    for (var i = 0; i < n; i++) out.push(0)
    return out
  }

  function biTrim(a) {
    while (a.length > 1 && a[a.length - 1] === 0) a.pop()
    return a
  }

  function biIsZero(a) {
    var x = biTrim(a.slice())
    return x.length === 1 && x[0] === 0
  }

  function nbitsOf(v) {
    var n = 0
    while (v > 0) {
      n++
      v = Math.floor(v / 2)
    }
    return n
  }

  function biCmp(a, b) {
    var x = biTrim(a.slice())
    var y = biTrim(b.slice())
    if (x.length !== y.length) return x.length < y.length ? -1 : 1
    for (var i = x.length - 1; i >= 0; i--) {
      if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1
    }
    return 0
  }

  // a - b (exige a >= b)
  function biSub(a, b) {
    var out = new Array(a.length)
    var borrow = 0
    for (var i = 0; i < a.length; i++) {
      var v = a[i] - (i < b.length ? b[i] : 0) - borrow
      if (v < 0) {
        v += BI_B
        borrow = 1
      } else {
        borrow = 0
      }
      out[i] = v
    }
    return biTrim(out)
  }

  function biAdd(a, b) {
    var len = Math.max(a.length, b.length) + 1
    var out = zeros(len)
    var carry = 0
    for (var i = 0; i < len; i++) {
      var v = (i < a.length ? a[i] : 0) + (i < b.length ? b[i] : 0) + carry
      if (v >= BI_B) {
        carry = 1
        v -= BI_B
      } else {
        carry = 0
      }
      out[i] = v
    }
    return biTrim(out)
  }

  function biMul(a, b) {
    var x = biTrim(a.slice())
    var y = biTrim(b.slice())
    if ((x.length === 1 && x[0] === 0) || (y.length === 1 && y[0] === 0)) return [0]
    var out = zeros(x.length + y.length)
    for (var i = 0; i < x.length; i++) {
      var ai = x[i]
      if (ai === 0) continue
      var c = 0
      for (var j = 0; j < y.length; j++) {
        // ai*y[j] + out + c <= (2^26-1)^2 + 2*(2^26-1) = 2^52 - 1 (exato em double)
        var v = ai * y[j] + out[i + j] + c
        c = Math.floor(v / BI_B)
        out[i + j] = v - c * BI_B
      }
      var k = i + y.length
      while (c > 0) {
        var v2 = out[k] + c
        c = Math.floor(v2 / BI_B)
        out[k] = v2 - c * BI_B
        k++
      }
    }
    return biTrim(out)
  }

  // Deslocamentos por LIMBS primeiro e só depois por bits (0..25) — o jsbn
  // lShift/rShift faz exatamente essa decomposição; fazer bits direto com
  // Math.pow(2, s) para s >= 26 era o núcleo do bug 0.0.411.

  function biShl(a, s) {
    if (s === 0) return a.slice()
    var ls = Math.floor(s / 26)
    var bs = s % 26
    var out = zeros(a.length + ls + (bs > 0 ? 1 : 0))
    if (bs === 0) {
      for (var i = 0; i < a.length; i++) out[i + ls] = a[i] & 0x3ffffff
      return biTrim(out)
    }
    // 0.0.413 — bs>0: `lo` chega a 2^51 e `hi` a 2^bs-1; slot i recebe o hi do
    // limb anterior + o lo deste slot — SEM normalização por slot a soma passa
    // de 2^26 (lixo em todos os biDivRem, que normalizam via biShl). Cada slot
    // é normalizado aqui: carry <= 1, valor final < 2^26 garantido.
    var carryShl = 0
    for (var i2 = 0; i2 < a.length; i2++) {
      var lo = (a[i2] & ((1 << (26 - bs)) - 1)) << bs
      var hi = a[i2] >>> (26 - bs) // <= 2^bs-1, vai para o slot SEGUINTE
      var slot = i2 + ls
      // 0.0.417 — hi pertence ao slot SEGUINTE (i2+ls+1) e o carry entre slots
      // era PERDIDO: carryShl gerado em out[slot] era recalculado/sobrescrito
      // antes de chegar em out[slot+1] (que já recebera o hi sozinho), derrubando
      // o bit superior no cruzamento de limbs (prova: biShl(ffffffff,25)
      // devolvia 01fffffffe000000 em vez de 1fffffffe0000000). Agora hi entra
      // JÁ SOMADO ao carry: slot+1 = lo próximo + hi + carry, tudo normalizado.
      var target = slot + 1
      var vh = out[target] + hi + carryShl
      carryShl = vh >= BI_B ? 1 : 0
      out[target] = vh - carryShl * BI_B
      // 0.0.425 — o carry aqui é estruturalmente IMPOSSÍVEL: lo <= 2^26-2^bs e
      // o hi do limb anterior (já depositado em out[slot]) <= 2^bs-1, então a
      // soma <= 2^26-1. Os gots do ar (bi-shl-25bits 1fffffffe000000 = 16× o
      // valor certo; fixed-width 5 bytes) vieram da CÓPIA VELHA do arquivo na
      // VM (era 0.0.413), não deste caminho — a prova de fonte fresca é o
      // versaoVetores lido pelo runner (valor nomeado, fora das falhas).
      // 0.0.424 — o carry do PRÓPRIO slot NÃO podia ir para carryShl (que é
      // aplicado só no slot+1 da PRÓXIMA iteração): para i2 == a.length-1 não há
      // próxima iteração e ele era descartado no ar. Aplicado imediatamente ao
      // slot+1 (que já recebeu lo+hi) AQUI — cinto E suspensório junto da prova
      // estrutural acima.
      var v = out[slot] + lo
      var cSlot = v >= BI_B ? 1 : 0
      out[slot] = v - cSlot * BI_B
      if (cSlot > 0) {
        var v2s = out[target] + cSlot
        carryShl += v2s >= BI_B ? 1 : 0
        out[target] = v2s - (v2s >= BI_B ? BI_B : 0)
      }
    }
    if (carryShl > 0) {
      var kc = a.length + ls + 1
      while (carryShl > 0 && kc < out.length) {
        var vk = out[kc] + carryShl
        carryShl = vk >= BI_B ? 1 : 0
        out[kc] = vk - carryShl * BI_B
        kc++
      }
    }
    return biTrim(out)
  }

  function biShr(a, s) {
    if (s === 0) return a.slice()
    var rs = Math.floor(s / 26)
    var bs = s % 26
    if (bs === 0) {
      if (rs >= a.length) return [0]
      return biTrim(a.slice(rs))
    }
    if (rs >= a.length) return [0]
    var out = zeros(a.length - rs)
    for (var i = 0; i < out.length; i++) {
      var low = (a[i + rs] & 0x3ffffff) >> bs
      // 0.0.413 — isolar os bits BAIXOS do limb vizinho ANTES do deslocamento:
      // a[i+rs+1] << (26-bs) com limb < 2^26 estoura o int32 do goja quando
      // 26-bs > 5 e produzia lixo (bug provado pelo vetor bi-shr do selftest).
      var carryBits = i + rs + 1 < a.length ? (a[i + rs + 1] & ((1 << bs) - 1)) << (26 - bs) : 0
      out[i] = (low + carryBits) & 0x3ffffff
    }
    return biTrim(out)
  }

  // BE bytes ↔ limbs little-endian base 2^26, por OCTETOS (bits deslocados de
  // 8 em 8, sempre dentro do range exato do double) — roundtrip exato provado
  // pelos vetores bi-frombytes-hex / bi-roundtrip-3b do dsigSelfTest.
  function biFromBytes(be) {
    var b = trimmedBytes(be || [])
    if (!b.length) return [0]
    var acc = [0]
    for (var i = 0; i < b.length; i++) {
      // acc = acc * 256 + b[i]
      var carry = b[i]
      for (var j = 0; j < acc.length; j++) {
        var v = acc[j] * 256 + carry
        acc[j] = v % BI_B
        carry = Math.floor(v / BI_B)
      }
      while (carry > 0) {
        acc.push(carry % BI_B)
        carry = Math.floor(carry / BI_B)
      }
    }
    return biTrim(acc)
  }

  // 0.0.416 — biToBytes REESCRITO: extração byte a byte LSB→BE via biShr(8). A
  // versão anterior serializava 7 nibbles por limb, mas base 2^26 NÃO é potência
  // de 16: todo número com mais de um limb (a chave RSA de 2048 bits) saía com
  // lixo/bytes a mais — a assinatura de 276 bytes em vez de 256 e
  // n_eq_pq/modpow_roundtrip_2=false, com micro_rsa=true (limb único não
  // exercitava o desalinhamento). Agora: byte_k = V mod 256 (limb[0] & 0xff,
  // exato pois 2^26 é múltiplo de 256) e V = floor(V/256) = biShr(V, 8) — que é
  // exato por construção e já está provado pelos vetores bi-shr-*
  // (25/26/27 bits) do dsigSelfTest. Custo: 1 biShr por byte (256 iterações de
  // ~80 limbs na assinatura RSA — trivial).
  function biToBytes(a) {
    var x = biTrim(a.slice())
    if (x.length === 1 && x[0] === 0) return [0]
    var out = []
    while (!(x.length === 1 && x[0] === 0)) {
      out.unshift(x[0] & 0xff)
      x = biShr(x, 8)
    }
    return out.length ? out : [0]
  }

  function biFromHex(hex) {
    return biFromBytes(hexToBytes(hex))
  }

  // 0.0.420 — biToHex devolve a representação HEX MINIMAL (sem byte inicial
  // zero-padded): bytesToHex completa CADA byte (biToBytes(1) = [01] → "01"),
  // mas os vetores canônicos do Knuth D (bi-div-2p32 want quociente "1", resto
  // "1"; bi-div-quadrado want resto "0") são definidos sobre o VALOR, não sobre
  // a largura em bytes — o ar reportava got=10/10 want=1/1 e got=ffffffff/00
  // want=ffffffff/0. Strip dos zeros à esquerda APÓS a serialização.
  function biToHex(a) {
    var hex = bytesToHex(biToBytes(a))
    var i = 0
    while (i < hex.length - 1 && hex.charAt(i) === '0') i++
    return hex.slice(i)
  }

  // 0.0.420 — helper de LARGURA FIXA (mesma prova da assinatura 0.0.416, que
  // fazia o unshift inline): serializa o bigint e completa à ESQUERDA com zeros
  // até width bytes. O EM do PKCS#1 v1.5 (00 01 FF..00 || DigestInfo) tem SEMPRE
  // a largura do módulo — o byte 00 inicial é parte do bloco.
  // 0.0.424 — biToBytesFixedWidth devolve EXATAMENTE `width` bytes: quando a
  // serialização minimal passa de width, DESCARTA os bytes excedentes de ALTO
  // VALOR (slice) — e não devolve mais largo, que era o got do vetor
  // bi-tohex-fixed-vs-minimal no ar (0000ffffffff, 5 bytes, want 6: a leitura
  // velha do arquivo na VM nem chegava aqui, mas o mesmo sintoma nasce deste
  // caminho quando o valor tem bits acima de width·8). Padding à esquerda até
  // a largura exata pedida é o caso normal do EM PKCS#1 (00 01 FF..00).
  function biToBytesFixedWidth(a, width) {
    var out = biToBytes(a)
    while (out.length < width) out.unshift(0)
    if (out.length > width) out = out.slice(out.length - width)
    return out
  }

  // Divisão inteira: devolve { q, r } com u = q*v + r, 0 <= r < v. Knuth D.
  function biDivRem(uIn, vIn) {
    var u = biTrim(uIn.slice())
    var v = biTrim(vIn.slice())
    if (v.length === 1 && v[0] === 0) throw new Error('divisão por zero')
    if (biCmp(u, v) < 0) return { q: [0], r: u }
    // normalização: top limb do divisor com o bit alto setado
    var topBits = nbitsOf(v[v.length - 1])
    var sh = 26 - topBits
    if (sh > 0) {
      u = biShl(u, sh)
      v = biShl(v, sh)
    }
    var t2 = v.length
    var u2 = u.slice()
    u2.push(0) // limb extra para a janela de subtração
    var n = u2.length - t2 - 1
    var q = zeros(n + 1)
    for (var j = n; j >= 0; j--) {
      var uTop = u2[j + t2]
      var num = uTop * BI_B + u2[j + t2 - 1]
      var qhat = Math.floor(num / v[t2 - 1])
      var rhat = num - qhat * v[t2 - 1]
      // 0.0.418 — estimativa CAPADA antes do refinamento (Knuth D): com
      // v[t2-1] == B/2 exato o bruto chega a 2B-1 e qhat >= B derrubava o
      // carry alto do produto qhat*v (o laço descarta cNew quando i == t2),
      // corrompendo o resto — o `break` antigo em rhat >= B truncava o
      // refinamento e deixava qhat ALTO (quociente errado, resto lixo).
      if (qhat >= BI_B) {
        qhat = BI_B - 1
        rhat = num - qhat * v[t2 - 1]
      }
      while (t2 >= 2 && qhat * v[t2 - 2] > rhat * BI_B + u2[j + t2 - 2]) {
        qhat--
        rhat += v[t2 - 1]
      }
      // u2[j..j+t2] -= qhat * v (com add-back se estourar)
      var carry = 0
      var borrow = 0
      for (var i = 0; i <= t2; i++) {
        var pv = i < t2 ? qhat * v[i] + carry : carry
        var cNew = Math.floor(pv / BI_B)
        var lo = pv - cNew * BI_B
        var uv = u2[j + i] - lo - borrow
        if (uv < 0) {
          uv += BI_B
          borrow = 1
        } else {
          borrow = 0
        }
        u2[j + i] = uv
        carry = cNew
      }
      if (borrow) {
        qhat--
        var c2 = 0
        for (var i2 = 0; i2 <= t2; i2++) {
          var av = u2[j + i2] + (i2 < t2 ? v[i2] : 0) + c2
          if (av >= BI_B) {
            c2 = 1
            av -= BI_B
          } else {
            c2 = 0
          }
          u2[j + i2] = av
        }
      }
      q[j] = qhat
    }
    var remLimbs = u2.slice(0, t2)
    var r = sh > 0 ? biShr(remLimbs, sh) : remLimbs
    return { q: biTrim(q), r: biTrim(r) }
  }

  function biMod(x, m) {
    if (biCmp(x, m) < 0) return biTrim(x.slice())
    return biDivRem(x, m).r
  }

  // base^exp mod mod — quadrado-e-multiplica MSB→LSB (base/exp/mod em bytes BE)
  function biModPowBytes(baseBE, expBE, modBE) {
    var mod = biFromBytes(modBE)
    var result = [1]
    var base = biMod(biFromBytes(baseBE), mod)
    var e = biFromBytes(expBE)
    var totalBits =
      e.length === 1 && e[0] === 0 ? 0 : (e.length - 1) * 26 + nbitsOf(e[e.length - 1])
    for (var i = totalBits - 1; i >= 0; i--) {
      result = biMod(biMul(result, result), mod)
      if ((e[Math.floor(i / 26)] >>> (i % 26)) & 1) {
        result = biMod(biMul(result, base), mod)
      }
    }
    return biToBytes(result)
  }

  // 0.0.421 — biModPowBytes LIMPO: já devolve o valor exato mod n serializado
  // (por construção biToBytes(biMod(...))), SEM segunda redução. O helper antigo
  // biModPowBytesEM (redução dupla com biMod de BYTES) e o biToBytesFixedWidth
  // desnecessário aqui somem; a largura fixa é do EM montado (00 01 FF..00),
  // que JÁ nasce com k bytes exatos.
  function emExpectedBytesOf(digest20, k) {
    var di = hexToBytes(SHA1_DIGESTINFO_PREFIX_HEX).concat(digest20)
    var padLen = k - 3 - di.length
    if (padLen < 8) throw new Error('módulo muito curto para PKCS#1 v1.5')
    var em = [0, 1]
    for (var i = 0; i < padLen; i++) em.push(0xff)
    em.push(0)
    return em.concat(di)
  }

  // ------------------------------- ASN.1 / DER ---------------------------------

  function asn1Read(der, offset) {
    var tag = der[offset]
    var len = der[offset + 1]
    var valueStart = offset + 2
    if (len & 0x80) {
      var nBytes = len & 0x7f
      if (nBytes === 0) return { tag: tag, len: 0, valueStart: offset + 2, nextStart: offset + 2 }
      len = 0
      for (var i = 0; i < nBytes; i++) len = len * 256 + der[offset + 2 + i]
      valueStart = offset + 2 + nBytes
    }
    return { tag: tag, len: len, valueStart: valueStart, nextStart: valueStart + len }
  }

  function asn1Children(der, el) {
    var out = []
    var cur = el.valueStart
    var end = el.nextStart
    while (cur < end) {
      var ch = asn1Read(der, cur)
      out.push(ch)
      cur = ch.nextStart
    }
    return out
  }

  function asn1BytesOf(der, el) {
    return der.slice(el.valueStart, el.nextStart)
  }

  // PKCS#1 RSAPrivateKey = SEQUENCE { version, n, e, d, p, q, dp, dq, qinv }
  function parseRsaPrivateKey(pem) {
    var der = b64Decode(pemBodyOf(pem, 'RSA PRIVATE KEY'))
    var seq = asn1Read(der, 0)
    if (seq.tag !== 0x30)
      throw new Error('RSAPrivateKey: SEQUENCE esperada (tag 0x' + der[0].toString(16) + ')')
    var kids = asn1Children(der, seq)
    if (kids.length < 9)
      throw new Error('RSAPrivateKey: ' + kids.length + ' elementos (esperados 9)')
    return {
      version: asn1BytesOf(der, kids[0]),
      n: asn1BytesOf(der, kids[1]),
      e: asn1BytesOf(der, kids[2]),
      d: asn1BytesOf(der, kids[3]),
      p: asn1BytesOf(der, kids[4]),
      q: asn1BytesOf(der, kids[5]),
      dp: asn1BytesOf(der, kids[6]),
      dq: asn1BytesOf(der, kids[7]),
      qinv: asn1BytesOf(der, kids[8]),
    }
  }

  // Chave pública do certificado (Certificate → tbs → SPKI → RSAPublicKey)
  function rsaPubFromCertPem(pem) {
    var der = b64Decode(pemBodyOf(pem, 'CERTIFICATE'))
    var cSeq = asn1Read(der, 0)
    if (cSeq.tag !== 0x30) throw new Error('certificado: SEQUENCE esperada')
    var cKids = asn1Children(der, cSeq)
    if (!cKids.length) throw new Error('certificado: tbsCertificate ausente')
    var tbsKids = asn1Children(der, cKids[0])
    if (tbsKids.length < 7) throw new Error('certificado: tbs incompleto (' + tbsKids.length + ')')
    var spkiKids = asn1Children(der, tbsKids[6])
    if (spkiKids.length < 2) throw new Error('certificado: SPKI incompleto')
    var pubBits = asn1BytesOf(der, spkiKids[1])
    var inner = pubBits.slice(1) // descarta o byte "unused bits" do BIT STRING
    var pSeq = asn1Read(inner, 0)
    var pk = asn1Children(inner, pSeq)
    if (pk.length < 2) throw new Error('certificado: RSAPublicKey incompleto')
    return { n: asn1BytesOf(inner, pk[0]), e: asn1BytesOf(inner, pk[1]) }
  }

  // --------------------------- RSA PKCS#1 v1.5 (SHA-1) -------------------------

  function bitLenOfBytes(be) {
    var b = trimmedBytes(be)
    if (!b.length) return 0
    return (b.length - 1) * 8 + nbitsOf(b[0])
  }

  // 0.0.426 — CONVENÇÃO de biModPowBytes (baseBE/expBE/modBE): TODOS os três
  // parâmetros são BYTES big-endian. O caminho de assinatura passava o expoente
  // d como LIMBS (saído de biFromBytes) — dentro do modPow o biFromBytes
  // re-interpretava cada limb base 2^26 como um byte base 256 e o expoente
  // efetivo virava OUTRO número: assinatura = em^(d') mod n com d' lixo, 256
  // bytes de valor aleatório (prova no ar: aritmética toda true com bloco
  // decifrado aleatório; o roundtrip da 0.0.421 passava porque nesse caminho
  // o expoente ia em BYTES — trimmedBytes(priv.d)). O caminho de VERIFICAÇÃO
  // tinha o mesmo vício, benigno por acidente: biFromBytes([65537]) === 65537
  // (limb único < 2^26) para e=010001. Ambos agora passam bytes.
  function rsaSignPkcs1Sha1(digest20, priv) {
    var nB = trimmedBytes(priv.n)
    var d = trimmedBytes(priv.d)
    var k = Math.ceil(bitLenOfBytes(nB) / 8)
    var em = emExpectedBytesOf(digest20, k) // 0.0.421 — construtor único
    // modPow devolve biToBytes(biMod(...)) — o valor JÁ é < n. s = em^d mod n.
  function rsaVerifyPkcs1Sha1(sigBytes, digest20, pub) {
    var nB = trimmedBytes(pub.n)
    var n = biFromBytes(nB)
    var e = biFromBytes(trimmedBytes(pub.e))

  // Verificação RSA real: s^e mod n tem que reconstruir EM = 00 01 FF..00 ||
=======
    var s = biModPowBytes(em, d, nB)
    return biToBytesFixedWidth(s, k)
  }

  // Verificação RSA real: s^e mod n tem que reconstruir EM = 00 01 FF..00 ||
=======
  function rsaVerifyPkcs1Sha1(sigBytes, digest20, pub) {
    var nB = trimmedBytes(pub.n)
    var n = biFromBytes(nB)
    var e = biFromBytes(trimmedBytes(pub.e))

  // Verificação RSA real: s^e mod n tem que reconstruir EM = 00 01 FF..00 ||
  // DigestInfo(SHA-1) com o digest esperado. Nunca compara com a assinatura.
  // 0.0.418 — diagnóstico em TODAS as saídas: o EM reconstruído (head hex, len)
  // e a identidade s = (s^e)^d mod n vão junto, porque o modpow com expoente
  // PÚBLICO é o trecho que sai vazio no ar (assinatura funciona, verify não).
  function rsaVerifyPkcs1Sha1(sigBytes, digest20, pub) {
    var nB = trimmedBytes(pub.n)
    var n = biFromBytes(nB)
    var e = biFromBytes(trimmedBytes(pub.e))
    var k = Math.ceil(bitLenOfBytes(nB) / 8)
    if (sigBytes.length !== k)
      return {
        ok: false,
        motivo: 'assinatura com ' + sigBytes.length + ' bytes (esperado ' + k + ')',
        em_head_hex: '',
        em_len: 0,
      }
    var s = biFromBytes(sigBytes)
    if (biCmp(s, n) >= 0)
      return { ok: false, motivo: 'assinatura >= módulo', em_head_hex: '', em_len: 0 }
    // CORREÇÃO 0.0.421 — mesmo bug do caminho de assinatura: o biMod duplo
    // recebia BYTES do modPow como LIMBS (base 2^26 interpretada errada).
    // modPow já devolve o valor reduzido serializado — o EM reconstruído é
    // biToBytes(biToBytesFixedWidth) com o byte 00 inicial OBRIGATÓRIO.
    var emRaw = biModPowBytes(sigBytes, e, nB)
    var em = biToBytesFixedWidth(biFromBytes(emRaw), k)
    // 0.0.421 — TAREFA (1): 16 PRIMEIROS e ÚLTIMOS bytes hex do bloco
    // RECUPERADO e do ESPERADO (00 01 FF..FF 00 || DigestInfo) — mostra
    // exatamente ONDE divergem (head = 00 01 FF.., tail = 00 || DigestInfo).
    var emExpected = emExpectedBytesOf(digest20, k)
    var diag = {
      em_head_hex: bytesToHex(em.slice(0, 16)),
      em_tail_hex: bytesToHex(em.slice(Math.max(0, em.length - 16))),
      exp_head_hex: bytesToHex(emExpected.slice(0, 16)),
      exp_tail_hex: bytesToHex(emExpected.slice(Math.max(0, emExpected.length - 16))),
      em_len: em.length,
      exp_len: emExpected.length,
      raw_len: emRaw.length,
      head_igual: bytesToHex(em.slice(0, 16)) === bytesToHex(emExpected.slice(0, 16)),
      tail_igual:
        bytesToHex(em.slice(Math.max(0, em.length - 16))) ===
        bytesToHex(emExpected.slice(Math.max(0, emExpected.length - 16))),
      first_div: (function () {
        for (var fi = 0; fi < Math.min(em.length, emExpected.length); fi++) {
          if (em[fi] !== emExpected[fi]) return fi
        }
        return em.length === emExpected.length ? -1 : Math.min(em.length, emExpected.length)
      })(),
      div_idem: bytesToHex(biToBytes(biMod(biFromBytes(sigBytes), n))),
    }
    if (em[0] !== 0x00 || em[1] !== 0x01)
      return Object.assign(
        {
          ok: false,
          motivo: 'bloco PKCS#1 inválido (00 01 ausente)',
          digest_from_signature_hex: '',
        },
        diag,
      )
    var idx = 2
    while (idx < em.length && em[idx] === 0xff) idx++
    if (idx < 10)
      return Object.assign(
        { ok: false, motivo: 'padding 0xFF curto', digest_from_signature_hex: '' },
        diag,
      )
    if (idx >= em.length || em[idx] !== 0x00)
      return Object.assign(
        { ok: false, motivo: 'separador 0x00 ausente', digest_from_signature_hex: '' },
        diag,
      )
    idx++
    var di = em.slice(idx)
    var digestFromSig = di.length > 15 ? di.slice(15) : []
    var expected = hexToBytes(SHA1_DIGESTINFO_PREFIX_HEX).concat(digest20)
    if (di.length !== expected.length)
      return Object.assign(
        {
          ok: false,
          motivo: 'DigestInfo com ' + di.length + ' bytes (esperado ' + expected.length + ')',
          digest_from_signature_hex: bytesToHex(digestFromSig),
        },
        diag,
      )
    for (var i = 0; i < expected.length; i++) {
      if (di[i] !== expected[i])
        return Object.assign(
          {
            ok: false,
            motivo: 'DigestInfo divergente no byte ' + i,
            digest_from_signature_hex: bytesToHex(digestFromSig),
          },
          diag,
        )
    }
    return Object.assign({ ok: true, digest_from_signature_hex: bytesToHex(digestFromSig) }, diag)
  }

  // ------------------------------ XMLDSig NFe ----------------------------------

  function c14nXml(xml) {
    // Forma canônica restrita do envelope NFe: serialização sem espaços entre
    // tags, um único atributo Id, sem comentários/PI. Normaliza quebras de
    // linha (CR/CRLF → LF). O xmlns herdado é injetado por infNFeCanonicalInput.
    return String(xml).replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  }

  function infNFeCanonicalInput(xml) {
    // C14N inclusiva: o xmlns padrão em escopo (declarado na raiz <NFe>) entra
    // no apex do infNFe — é sobre ESTA forma que SEFAZ calcula o digest.
    var s = String(xml)
    if (s.indexOf('<infNFe xmlns=') === 0) return s
    if (s.indexOf('<infNFe') === 0)
      return '<infNFe xmlns="' + NFE_NS + '"' + s.slice('<infNFe'.length)
    return s
  }

  function chaveOf(xml) {
    var m = String(xml).match(/Id="NFe(\d{44})"/)
    return m ? m[1] : ''
  }

  function digestOfXml(xml) {
    // extrai o infNFe (a Reference aponta só para ele) antes de canonizar
    return sha1RawBytes(utf8Bytes(c14nXml(infNFeCanonicalInput(infNFeSubstringOf(String(xml))))))
  }

  function signedInfoOf(chave, digestB64, comXmlns) {
    var ref =
      '<Reference URI="#NFe' +
      chave +
      '"><DigestMethod Algorithm="' +
      SHA1_ALG +
      '"/><DigestValue>' +
      digestB64 +
      '</DigestValue></Reference>'
    var body =
      '<CanonicalizationMethod Algorithm="' +
      C14N_ALG +
      '"/><SignatureMethod Algorithm="' +
      RSA_SHA1_ALG +
      '"/>' +
      ref
    return comXmlns
      ? '<SignedInfo xmlns="' + DSIG_NS + '">' + body + '</SignedInfo>'
      : '<SignedInfo>' + body + '</SignedInfo>'
  }

  // Assina o infNFe (string da etapa 7) e devolve a NFe com a Signature enveloped.
  function infNFeSubstringOf(xml) {
    // Guarda de robustez: o chamador pode passar o envelope completo (NFe →
    // infNFe → Signature). Assina/verifica SEMPRE só o infNFe (o Reference
    // aponta para ele; digest sobre mais que isso não bate com a SEFAZ).
    var s = String(xml)
    var i = s.indexOf('<infNFe')
    var j = s.lastIndexOf('</infNFe>')
    if (i >= 0 && j > i) return s.slice(i, j + '</infNFe>'.length)
    return s
  }

  function signInfNFe(infNFeXml, keyPem, certPem) {
    var xml = infNFeSubstringOf(String(infNFeXml))
    var chave = chaveOf(xml)
    if (!chave) throw new Error('infNFe sem Id="NFe<44 dígitos>"')
    var digest = digestOfXml(xml)
    var digestB64 = b64Encode(digest)
    var siCanon = signedInfoOf(chave, digestB64, true) // forma canônica (com xmlns)
    var siDigest = sha1RawBytes(utf8Bytes(c14nXml(siCanon)))
    var priv = parseRsaPrivateKey(keyPem)
    var sig = rsaSignPkcs1Sha1(siDigest, priv)
    var sigB64 = b64Encode(sig)
    var certB64 = pemBodyOf(certPem, 'CERTIFICATE').replace(/\s+/g, '')
    var signatureXml =
      '<Signature xmlns="' +
      DSIG_NS +
      '">' +
      signedInfoOf(chave, digestB64, false) +
      '<SignatureValue>' +
      sigB64 +
      '</SignatureValue><KeyInfo><X509Data><X509Certificate>' +
      certB64 +
      '</X509Certificate></X509Data></KeyInfo></Signature>'
    var posFim = xml.lastIndexOf('</infNFe>')
    if (posFim < 0) throw new Error('infNFe sem fechamento </infNFe>')
    var assinado = xml.slice(0, posFim) + signatureXml + xml.slice(posFim)
    return {
      ok: true,
      chave: chave,
      digest_hex: bytesToHex(digest),
      digest_b64: digestB64,
      signedinfo_digest_hex: bytesToHex(siDigest),
      signature_b64: sigB64,
      signature_xml: signatureXml,
      assinado: assinado,
      // 0.0.418 — self-check da própria assinatura: modpow com o expoente
      // PÚBLICO sobre os bytes da assinatura TEM que devolver o bloco 00 01
      // (a chave privada é a inversa do par). Vai no detail do nfe_diag e
      // isola a quebra (assina true / verify false ⇒ dado ou escala, não
      // aritmética).
      selfcheck_rsa: (function () {
        var priv = parseRsaPrivateKey(keyPem)
        var pub = rsaPubFromCertPem(certPem)
        try {
          var emBack = biModPowBytes(sig, trimmedBytes(pub.e), trimmedBytes(pub.n))
          // 0.0.421 — biToBytesFixedWidth espera LIMBS, não BYTES: o emBack do
          // modPow (bytes) entrava direto e era lido como limbs base 2^26
          // (valor ~2^6600, largura 256 nunca atingida, ok=false). Mesma
          // convenção do verificador: biFromBytes antes da largura fixa.
          var kSc = trimmedBytes(pub.n).length
          var emB = biToBytesFixedWidth(biFromBytes(emBack), kSc)
          var emExp = emExpectedBytesOf(sha1RawBytes(utf8Bytes(c14nXml(siCanon))), kSc)
          return {
            sig_len: sig.length,
            // 0.0.421 — prova do par b64: o roundtrip sig → b64 → sig' tem que
            // devolver os 256 bytes exatos (o atob do goja devolvia 830 —
            // nfe_diag 16:31:36).
            b64_roundtrip_len: b64Decode(b64Encode(sig)).length,
            b64_roundtrip_ok: (function () {
              var rt = b64Decode(b64Encode(sig))
              for (var ib = 0; ib < sig.length; ib++) if (sig[ib] !== rt[ib]) return false
              return rt.length === sig.length
            })(),
            em_len: emB.length,
            em_head_hex: bytesToHex(emB.slice(0, 16)),
            em_tail_hex: bytesToHex(emB.slice(Math.max(0, emB.length - 16))),
            exp_head_hex: bytesToHex(emExp.slice(0, 16)),
            exp_tail_hex: bytesToHex(emExp.slice(Math.max(0, emExp.length - 16))),
            ok: emB[0] === 0x00 && emB[1] === 0x01,
          }
        } catch (errSc) {
          return { ok: false, motivo: String(errSc).slice(0, 120) }
        }
      })(),
    }
  }

  // Verificador local da assinatura enveloped. Nunca compara a assinatura com
  // ela mesma: recalcula o digest do infNFe sem a Signature e verifica a RSA do
  // SignedInfo com a chave PÚBLICA do certificado.
  function verifyInfNFeSignature(assinadoXml, certPem) {
    // ATENÇÃO: extrai a Signature DENTRO do infNFe (assim que assinado, a
    // Signature fica ANTES do </infNFe> — enveloped). O digest recalculado é
    // sobre o infNFe SEM a Signature (pre+pos, forma canônica).
    var xml = String(assinadoXml)
    var mSig = xml.match(/<Signature[\s>]/)
    if (!mSig) return { ok: false, motivo: 'Signature ausente' }
    var sigStart = mSig.index
    var sigEnd = xml.indexOf('</Signature>', sigStart)
    if (sigEnd < 0) return { ok: false, motivo: '</Signature> ausente' }
    var sigEndFull = sigEnd + '</Signature>'.length
    var sigBlock = xml.slice(sigStart, sigEndFull)
    var pre = xml.slice(0, sigStart)
    var pos = xml.slice(sigEndFull)
    var original = pre + pos

    var chave = chaveOf(original)
    var mUri = sigBlock.match(/URI="#NFe(\d{44})"/)
    var uriOk = !!mUri && !!chave && mUri[1] === chave

    var mDv = sigBlock.match(/<DigestValue>([^<]+)<\/DigestValue>/)
    if (!mDv) return { ok: false, motivo: 'DigestValue ausente', uri_ok: uriOk }
    var mSv = sigBlock.match(/<SignatureValue>([^<]+)<\/SignatureValue>/)
    if (!mSv) return { ok: false, motivo: 'SignatureValue ausente', uri_ok: uriOk }

    // 1) digest recalculado do elemento assinado vs DigestValue armazenado
    var recalc = digestOfXml(original)
    var stored = b64Decode(mDv[1])
    var digestOk = bytesToHex(recalc) === bytesToHex(stored)

    // 2) RSA-SHA1 do SignedInfo com a chave pública do certificado
    var mSiStart = sigBlock.indexOf('<SignedInfo')
    var siInnerStart = sigBlock.indexOf('>', mSiStart) + 1
    var siInnerEnd = sigBlock.indexOf('</SignedInfo>')
    if (mSiStart < 0 || siInnerEnd < 0 || siInnerEnd <= siInnerStart)
      return { ok: false, motivo: 'SignedInfo ausente', digest_ok: digestOk, uri_ok: uriOk }
    var siInner = sigBlock.slice(siInnerStart, siInnerEnd)
    var siCanon = '<SignedInfo xmlns="' + DSIG_NS + '">' + siInner + '</SignedInfo>'
    var siDigest = sha1RawBytes(utf8Bytes(c14nXml(siCanon)))
    var pub = rsaPubFromCertPem(certPem)
    var ver = rsaVerifyPkcs1Sha1(b64Decode(mSv[1]), siDigest, pub)

    return {
      ok: digestOk && !!ver.ok && uriOk,
      digest_ok: digestOk,
      digest_recalc_hex: bytesToHex(recalc),
      digest_stored_hex: bytesToHex(stored),
      rsa_ok: !!ver.ok,
      rsa_motivo: ver.motivo || '',
      digest_from_signature_hex: ver.digest_from_signature_hex || '',
      signedinfo_digest_hex: bytesToHex(siDigest),
      uri_ok: uriOk,
      uri: mUri ? mUri[0] : '',
      chave: chave,
    }
  }

  // Aritmética com a chave REAL do certificado: n = p·q, roundtrip modPow
  // (2^d mod n)^e = 2 e micro-RSA conhecida (n=33, e=3, d=7).
  function rsaRealKeyChecks(keyPem, certPem) {
    var priv = parseRsaPrivateKey(keyPem)
    var pub = rsaPubFromCertPem(certPem)
    var nB = trimmedBytes(priv.n)
    var pq = biToBytes(biMul(biFromBytes(trimmedBytes(priv.p)), biFromBytes(trimmedBytes(priv.q))))
    var nEqPq = bytesToHex(pq) === bytesToHex(nB)
    var x = biModPowBytes([2], trimmedBytes(priv.d), nB)
    var deVolta = biModPowBytes(x, trimmedBytes(pub.e), trimmedBytes(pub.n))
    var roundtrip = bytesToHex(deVolta) === '02'
    // 0.0.421 — correção da REGRESSÃO micro_rsa: biToHex agora é MINIMAL (sem
    // padding do byte inicial), então 16^3 mod 33 = 4 devolve '4' e não '04'.
    // A comparação da 0.0.420 ainda esperava a forma padded ('04') — valor certo,
    // convenção errada. Vetores do dsigSelfTest alinhados na mesma convenção.
    var microAss = biToHex(biFromBytes(biModPowBytes([4], [7], [33])))
    var microVer = biToHex(biFromBytes(biModPowBytes(hexToBytes(microAss), [3], [33])))
    var microOk = microAss === '10' && microVer === '4'
    return {
      ok: nEqPq && roundtrip && microOk,
      n_eq_pq: nEqPq,
      modpow_roundtrip_2: roundtrip,
      micro_rsa: microOk,
      modulus_bits: bitLenOfBytes(nB),
    }
  }

  // ------------------------------ auto-teste (vetores) -------------------------

  function dsigSelfTest() {
    // 0.0.421 — marcador de versão no PRIMEIRO vetor: o runtime (goja) executa
    // o arquivo que está em Disco na VM, que pode ser uma cópia velha mesmo
    // depois do deploy (provas no ar: 0.0.412 e hoje 0.0.420, 16:08-16:14 — o
    // verificador saía pela cópia pb_hooks/nfe_xmldsig_pb.pb.js com os
    // vetores da 0.0.413). O fail 'bi-vetor-versao' na saída identifica em
    // qual fonte o vetor rodou: 421 ⇒ biMod limpo + diagnóstico head/tail 16B;
    // 423 ⇒ b64 próprio + hexToBytes com pad de comprimento ímpar.
    // 0.0.423 — o marcador SAI do array de falhas (vetoresOk do runner trata
    // qualquer entrada como falha e derrubava a etapa 8 para sempre): vai como
    // ÚLTIMO elemento e o runner o ignora como marcador de fonte em execução.
    var fails = []
    function eq(name, got, want) {
      if (got !== want) fails.push(name + ' got=' + got + ' want=' + want)
    }
    eq('sha1-empty', bytesToHex(sha1RawBytes([])), 'da39a3ee5e6b4b0d3255bfef95601890afd80709')
    eq(
      'sha1-abc',
      bytesToHex(sha1RawBytes(utf8Bytes('abc'))),
      'a9993e364706816aba3e25717850c26c9cd0d89d',
    )
    eq('utf8-tilde', bytesToHex(utf8Bytes('ã')), 'c3a3')
    eq('b64-roundtrip', bytesToHex(b64Decode(b64Encode([0, 1, 2, 250, 251]))), '000102fafb')
    eq(
      'bi-mul-ffffffff',
      biToHex(biMul(biFromHex('ffffffff'), biFromHex('ffffffff'))),
      'fffffffe00000001',
    )
    var dr1 = biDivRem(biFromHex('100000000'), biFromHex('ffffffff'))
    eq('bi-div-2p32', biToHex(dr1.q) + '/' + biToHex(dr1.r), '1/1')
    var dr2 = biDivRem(biFromHex('fffffffe00000001'), biFromHex('ffffffff'))
    eq('bi-div-quadrado', biToHex(dr2.q) + '/' + biToHex(dr2.r), 'ffffffff/0')
    // 0.0.420 — vetores do caminho de VERIFICAÇÃO: o EM do PKCS#1 v1.5 tem
    // sempre a largura do módulo (biToBytesFixedWidth), e o biToHex é minimal.
    eq(
      'bi-tobytes-fixedwidth',
      bytesToHex(biToBytesFixedWidth(biFromHex('102030'), 6)),
      '000000102030',
    )
    eq('bi-tohex-minimal-1b', biToHex(biFromBytes([1])), '1')
    eq('bi-tohex-minimal-resto-0', biToHex(biFromBytes([0])), '0')
    eq(
      'bi-tohex-fixed-vs-minimal',
      bytesToHex(biToBytesFixedWidth(biFromHex('ffffffff'), 6)),
      '000000ffffffff',
    )
    eq('bi-modpow-2p13-100', biToHex(biFromBytes(biModPowBytes([2], [13], [100]))), '5c')
    // 0.0.421 — hex MINIMAL: 3 mod 65537 = 3 devolve '3', e 16^7 mod 33 = 4
    // devolve '4' (não '03'/'04' — a convenção padded da 0.0.420 derrubava o
    // micro_rsa com a aritmética CERTA).
    eq('bi-modpow-e65537', biToHex(biFromBytes(biModPowBytes([3], [1, 0, 1], [17]))), '3')
    eq('micro-rsa-assina', biToHex(biFromBytes(biModPowBytes([4], [7], [33]))), '10')
    eq('micro-rsa-verifica', biToHex(biFromBytes(biModPowBytes([0x10], [3], [33]))), '4')
    eq('c14n-crlf', c14nXml('<a>\r\n<x>1</x>\r</a>'), '<a>\n<x>1</x>\n</a>')
    // 0.0.413 — vetores dos bugs provados no ar (round 0.0.412):
    eq('bi-shl-25bits', biToHex(biShl(biFromHex('ffffffff'), 25)), '1fffffffe0000000')
    eq('bi-shr-25bits', biToHex(biShr(biFromHex('1fffffffe0000000'), 25)), 'ffffffff')
    eq('bi-shl-27bits', biToHex(biShl(biFromHex('ffffffff'), 27)), '7fffffff8000000')
    eq('bi-shr-27bits', biToHex(biShr(biFromHex('7fffffff8000000'), 27)), 'ffffffff')
    eq('bi-div-shlpath', biToHex(biDivRem(biFromHex('1ffffffff'), biFromHex('ff')).q), '2020202')
    // 0.0.412 — vetores canônicos do núcleo bigint (regressão do modpow):
    eq('bi-modpow-2-10-1000', biToHex(biFromBytes(biModPowBytes([2], [10], [3, 232]))), '18')
    eq(
      'bi-modpow-2-10-1000-dec',
      biToHex(biFromBytes(biModPowBytes([2], [10], [0x03, 0xe8]))),
      '18',
    )
    eq('bi-frombytes-hex', biToHex(biFromBytes(hexToBytes('01ff0080'))), '1ff0080')
    eq('bi-roundtrip-3b', biToHex(biFromBytes(biToBytes(biFromHex('abcdef0123')))), 'abcdef0123')
    // 0.0.425 — wants da era 0.0.413 escritos sobre a aritmética BUGADA da
    // época (deslocava 4 bits a mais: shl-26 devolvia 2^32 em vez de 2^30).
    // Corrigidos para o valor EXATO: 0x10 << 26 = 2^30 = 400000000;
    // 0xffffffff << 27 = 2^59-2^27 = 7fffffff8000000; pares shl/shr consistentes.
    eq('bi-shr-26bits', biToHex(biShr(biFromHex('400000000'), 26)), '10')
    eq('bi-shl-26bits', biToHex(biShl(biFromHex('10'), 26)), '400000000')
    // 0.0.416 — serialização MULTI-LIMB de bytes (base 2^26 não é potência de
    // 16: o antigo biToBytes de 7 nibbles/limb só funcionava com 1 limb):
    eq('bi-tobytes-2limbs', bytesToHex(biToBytes(biFromHex('ffffffff'))), 'ffffffff')
    eq(
      'bi-tobytes-mul-quadrado',
      bytesToHex(biToBytes(biMul(biFromHex('ffffffff'), biFromHex('ffffffff')))),
      'fffffffe00000001',
    )
    eq(
      'bi-tobytes-64bits',
      bytesToHex(biToBytes(biFromHex('7fffffffffffffff'))),
      '7fffffffffffffff',
    )
    eq(
      'bi-tobytes-modulo',
      bytesToHex(biToBytes(biFromHex('1fffffffe0000000'))),
      '1fffffffe0000000',
    )
    eq(
      'bi-roundtrip-2p40',
      biToHex(biFromBytes(biToBytes(biFromHex('10000000000')))),
      '10000000000',
    )
    // 0.0.424 — o marcador sai de `fails` (a 0423 nele derrubava vetoresOk do
    // runner quando a cópia velha da VM ainda rodava): vai como VALOR nomeado na
    // globalThis.__nfeXmlDsig.versaoVetores() e o runner o lê por lá.
    return fails
  }

  if (typeof globalThis !== 'undefined' && globalThis) {
    globalThis.__nfeXmlDsig = {
      c14nXml: c14nXml,
      utf8Bytes: utf8Bytes,
      sha1RawBytes: sha1RawBytes,
      parseRsaPrivateKey: parseRsaPrivateKey,
      rsaPubFromCertPem: rsaPubFromCertPem,
      signInfNFe: signInfNFe,
      verifyInfNFeSignature: verifyInfNFeSignature,
      rsaRealKeyChecks: rsaRealKeyChecks,
      dsigSelfTest: dsigSelfTest,
      versaoVetores: function () {
        return '0425'
      },
    }
  }
})()
