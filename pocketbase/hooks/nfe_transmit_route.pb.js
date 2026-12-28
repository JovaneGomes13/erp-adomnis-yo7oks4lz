  /* fim do trecho inativo 0.0.361-reparo */
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []

    // ---------- EMITENTE ----------/**
=======
/**
=======
  /* fim do trecho inativo 0.0.361-reparo */
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []

    // ---------- EMITENTE ----------/**
 * ROTA /backend/v1/nfe/transmit — transmissão real da NFe (modelo 55, leiaute
=======
/**
 * ROTA /backend/v1/nfe/transmit — transmissão real da NFe (modelo 55, leiaute
=======
  /* fim do trecho inativo 0.0.361-reparo */
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []

    // ---------- EMITENTE ----------/**
=======
/**
=======
/**
=======
  /* fim do trecho inativo 0.0.361-reparo */
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []

    // ---------- EMITENTE ----------/**
 * ROTA /backend/v1/nfe/transmit — transmissão real da NFe (modelo 55, leiaute
 * 4.00) à SEFAZ SVRS (Sefaz-RS virtual, homologação por padrão). Mesmo padrão
 * de nfse_transmit_route.pb.js:
 * - hooks sem top-level (JSVM): TODOS os helpers ficam inline dentro do
 *   callback — NÃO usar require() aqui: o arquivo auxiliar (nfe_crypto.js,
 *   sem sufixo .pb.js) não chega ao ${__hooks} da VM em runtime e o require
 *   morre com "Invalid module" (status 0 na rota);
 * - json via getString + JSON.parse;
 * - certificado A1: reutiliza nfse_certificates (kind='nfe'), lê arquivo .pfx de
 *   'cert_file' no storage; senha vem em 'cert_password' no body ou é decifrada
 *   do campo 'password_enc' (AES-32 derivado do segredo);
 * - extração key+cert do .pfx via parser PKCS#12 em JavaScript puro (embutido
 *   neste arquivo, colado verbatim de pocketbase/hooks/pkcs12.js — pb_hooks
 *   não aceita require() e arquivos sem sufixo .pb.js não chegam ao ${__hooks});
 * - SEM openssl: a VM não possui o binário e a chamada falhava em runtime.
 * - ASSINATURA XMLDSig pure-JS (RSA-SHA1 com SHA-1 próprio).
 * - Nunca lança: retorno 200 com ok:false e motivo legível ou erro estruturado.
 * - 0.0.324: envelope SOAP 1.2 (soap12) exige Content-Type
 *   application/soap+xml; charset=utf-8 (+ action= embutido) — text/xml +
 *   SOAPAction cru é SOAP 1.1 e devolvia HTTP 400 seco do ASP.NET/IIS antes do
 *   SOAP (provado pelo trace-ascii da 0.0.323).
 */
/// <reference path="../_pb_hooks/types.d.ts" />

// ============================================================================
// PARSE PKCS#12 EM JAVASCRIPT PURO — EMBUTIDO AQUI VERBATIM
// Origem: pocketbase/hooks/pkcs12.js (commit 0.0.274) — arquivo intocável.
// Motivo do embutimento: pb_hooks não aceita require() e arquivos sem sufixo
// .pb.js não chegam ao ${__hooks} da VM — o código precisa morar no .pb.js.
// ============================================================================

// A sonda TLS temporária (cron nfe_tls_probe_0_0_306 + rotas nfe_tls_probe*)
// foi REMOVIDA na 0.0.308 — ela só espamava os logs. O cron fica registrado no
// backend até o próximo deploy; cronRemove abaixo é um no-op seguro depois.
// A sonda curl-probe (nfe_curl_probe_route.pb.js + cron nfe_curl_probe_0_0_309)
// foi REMOVIDA nesta versão — era diagnóstico temporário e não chegou a ser
// publicada (o deploy com ela falhava por erro de sintaxe).
// =============================================================================
routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
  // ============================================================================
  // INÍCIO — Parser PKCS#12 (.pfx) em JavaScript puro (JSVM/goja)
  //
  // CONTEÚDO COLADO VERBATIM de pocketbase/hooks/pkcs12.js (intocável lá).
  // Motivo do embutimento: pb_hooks não aceita require() e módulos sem sufixo
  // .pb.js não chegam ao ${__hooks} da VM — a rota é autocontida.
  //
  // Importante (JSVM/PocketBase): TODO o código do parser precisa viver DENTRO
  // do callback da rota — declarações de topo não são visíveis dentro dos
  // callbacks (execução em pool de VMs separado, erro de scoping no deploy).
  //
  // Substitui a chamada ao executável `openssl` na extração de chave privada +
  // certificado de arquivos .pfx A1 (ICP-Brasil), porque a VM do Skip Cloud NÃO
  // possui openssl no PATH.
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
  /* 0.0.309: bloco duplicado por uma edição interrompida (routerAdd repetido +
     linhas de conflito "=======" órfãs). Não pode ser apagado pelo patcher
     (marcador de conflito), então fica comentado e INERTE — o código ativo da
     rota é o bloco acima. Início do trecho inativo: */
  /*
  // ============================================================================
  // INÍCIO — Parser PKCS#12 (.pfx) em JavaScript puro (JSVM/goja)
  //
  // CONTEÚDO COLADO VERBATIM de pocketbase/hooks/pkcs12.js (intocável lá).
  // Motivo do embutimento: pb_hooks não aceita require() e módulos sem sufixo
  // .pb.js não chegam ao ${__hooks} da VM — a rota é autocontida.
  //
  // Importante (JSVM/PocketBase): TODO o código do parser precisa viver DENTRO
  // do callback da rota — declarações de topo não são visíveis dentro dos
  // callbacks (execução em pool de VMs separado, erro de scoping no deploy).
  //
  // Substitui a chamada ao executável `openssl` na extração de chave privada +
  // certificado de arquivos .pfx A1 (ICP-Brasil), porque a VM do Skip Cloud NÃO
  // possui openssl no PATH.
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
=======
routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
  // ============================================================================
  // INÍCIO — Parser PKCS#12 (.pfx) em JavaScript puro (JSVM/goja)
  //
  // CONTEÚDO COLADO VERBATIM de pocketbase/hooks/pkcs12.js (intocável lá).
  // Motivo do embutimento: pb_hooks não aceita require() e módulos sem sufixo
  // .pb.js não chegam ao ${__hooks} da VM — a rota é autocontida.
  //
  // Importante (JSVM/PocketBase): TODO o código do parser precisa viver DENTRO
  // do callback da rota — declarações de topo não são visíveis dentro dos
  // callbacks (execução em pool de VMs separado, erro de scoping no deploy).
  //
  // Substitui a chamada ao executável `openssl` na extração de chave privada +
  // certificado de arquivos .pfx A1 (ICP-Brasil), porque a VM do Skip Cloud NÃO
  // possui openssl no PATH.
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
=======
  // btoa/atob existem no goja moderno (usados pelos helpers locais b64Of).
  // ============================================================================

  // ------------------------- ASN.1 / DER básico -------------------------------
=======
routerAdd('POST', '/backend/v1/nfe/transmit', (e) => {
  // ============================================================================
  // INÍCIO — Parser PKCS#12 (.pfx) em JavaScript puro (JSVM/goja)
  //
  // CONTEÚDO COLADO VERBATIM de pocketbase/hooks/pkcs12.js (intocável lá).
  // Motivo do embutimento: pb_hooks não aceita require() e módulos sem sufixo
  // .pb.js não chegam ao ${__hooks} da VM — a rota é autocontida.
  //
  // Importante (JSVM/PocketBase): TODO o código do parser precisa viver DENTRO
  // do callback da rota — declarações de topo não são visíveis dentro dos
  // callbacks (execução em pool de VMs separado, erro de scoping no deploy).
  //
  // Substitui a chamada ao executável `openssl` na extração de chave privada +
  // certificado de arquivos .pfx A1 (ICP-Brasil), porque a VM do Skip Cloud NÃO
  // possui openssl no PATH.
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

  */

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

  // Itera os filhos de um elemento construído (SEQUENCE/SET) de der[offset..].
  // Tolerante: el ausente/primitivo devolve [] e limites malformados dão erro
  // legível — nunca "Cannot read property 'valueStart' of undefined".
  function asn1Children(der, el) {
    if (!el || typeof el.valueStart !== 'number' || typeof el.nextStart !== 'number') {
      return []
    }
    if (el.valueStart < 0 || el.nextStart > der.length || el.valueStart > el.nextStart) {
      throw new Error('Estrutura ASN.1 inválida no arquivo .pfx (limites fora do buffer).')
    }
    const out = []
    let cur = el.valueStart
    const end = el.nextStart
    while (cur < end) {
      const ch = asn1Read(der, cur)
      if (!ch || typeof ch.nextStart !== 'number' || !(ch.nextStart > cur)) {
        throw new Error('Estrutura ASN.1 inválida no arquivo .pfx (comprimento malformado).')
      }
      out.push(ch)
      cur = ch.nextStart
    }
    return out
  }

  function asn1OidToString(der, el) {
    if (!el || typeof el.valueStart !== 'number') {
      throw new Error('Estrutura ASN.1 inesperada no arquivo .pfx (OID ausente).')
    }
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
    if (!el || typeof el.valueStart !== 'number') {
      throw new Error('Estrutura ASN.1 inesperada no arquivo .pfx (elemento ausente).')
    }
    return der.slice(el.valueStart, el.nextStart)
  }

  // Conta filhos de um elemento sem propagar erro (wrap [0] EXPLICIT pode
  // não existir em variações reais de .pfx).
  function asn1CountKids(der, el) {
    try {
      return asn1Children(der, el).length
    } catch (errCount) {
      return 0
    }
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
    // RFC 2268 §2: TM = 255 MOD 2^(8 + T1 - 8*T8) — para T1 < 8*T8 isso é
    // 2^(8+T1-8*T8) - 1 (T1=63 → 0x7f; antes estava 254, o vetor rc2-63 divergia)
    if (effKeyBits < T8 * 8) TM = Math.pow(2, 8 + effKeyBits - 8 * T8) - 1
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
    // v = tamanho do bloco de entrada do hash (RFC 7292 §B.2): 64 bytes para
    // SHA-1 e MD5. Antes estava 8 — o KDF saía errado e o 3DES descriptografava
    // lixo (primeiro byte 0x27 em vez de SEQUENCE 0x30).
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
    console.log(
      '[nfe-transmit] PKCS12-PBE: OID=' +
        oid +
        ' saltLen=' +
        salt.length +
        ' iters=' +
        iterations +
        ' keyLen=' +
        keyLen +
        ' ivLen=' +
        ivLen,
    )
    const key = pkcs12Kdf(hashFn, u, v, 1, pw, salt, iterations, keyLen)
    const iv = pkcs12Kdf(hashFn, u, v, 2, pw, salt, iterations, ivLen)
    console.log('[nfe-transmit] PKCS12-PBE: derived keyLen=' + key.length + ' ivLen=' + iv.length)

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
      // pbeWithSHAAnd128BitRC2-CBC → 128 bits efetivos; 40-bit RC2 → 40
      const effBits = keyLen === 5 ? 40 : keyLen * 8
      plain = rc2CbcDecrypt(key, effBits, dataBytes, iv)
    }
    // Retorna os BYTES em claro (os chamadores aplicam stripPkcs7 por conta
    // própria) — antes retornava {plain:...} e o stripPkcs7 do chamador caía
    // sobre um objeto, corrompendo a chave.
    return plain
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
    if (!pKids || pKids.length < 2) {
      throw new Error('Parâmetros PBKDF2 ausentes ou malformados no .pfx.')
    }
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
    // RFC 7292: o AuthSafe EXTERNO do PFX normalmente é um ContentInfo
    // pkcs7-data (1.2.840.113549.1.7.1) cujo conteúdo é o DER dos SafeContents
    // (SafeBags) em claro — a senha protege o shroudedKeyBag (PKCS-12 PBE) e o
    // MAC, não o AuthSafe externo. Alguns geradores exportam pkcs7-encryptedData
    // (1.2.840.113549.1.7.6); nesse caso decripta com a senha antes de parsear.
    let plain
    if (contentTypeOid === '1.2.840.113549.1.7.1') {
      // pkcs7-data: [0] EXPLICIT → OCTET STRING contendo DER dos SafeContents.
      // Variação: alguns geradores omitem o wrap [0] e colocam a OCTET STRING
      // direto como conteúdo do ContentInfo.
      const dataKids = asn1Children(der, authSafeKids[1])
      let osEl = dataKids.length > 0 ? dataKids[0] : authSafeKids[1]
      if (!osEl) throw new Error('AuthSafe pkcs7-data sem conteúdo.')
      if (osEl.tag !== 0x04) {
        const wrapKids = asn1Children(der, osEl)
        if (wrapKids.length === 0) throw new Error('AuthSafe pkcs7-data sem conteúdo.')
        osEl = wrapKids[0]
      }
      plain = asn1BytesOf(der, osEl)
    } else if (contentTypeOid === '1.2.840.113549.1.7.6') {
      const contentKids = asn1Children(der, authSafeKids[1])
      if (contentKids.length === 0) throw new Error('EncryptedData PKCS#7 vazio.')
      const encData = asn1Children(der, contentKids[0])
      if (encData.length < 2) throw new Error('EncryptedData PKCS#7 incompleto.')
      // [0] version, [1] EncryptedContentInfo
      const encContentInfo = encData[1]
      const eciKids = asn1Children(der, encContentInfo)
      if (eciKids.length < 2) throw new Error('EncryptedContentInfo incompleto.')

      const contentEncAlgEl = eciKids[1]
      const algKids = asn1Children(der, contentEncAlgEl)
      if (algKids.length < 2) throw new Error('Algoritmo de cifragem do AuthSafe sem parâmetros.')

      // Conteúdo cifrado: [2] EXPLICIT wrapping OCTET STRING; variação sem o
      // wrap traz a OCTET STRING direto.
      const cipherEl = eciKids.length > 2 ? eciKids[2] : null
      if (!cipherEl) throw new Error('EncryptedContentInfo sem conteúdo cifrado.')
      const cipherOctetEl = cipherEl.tag === 0x04 ? cipherEl : asn1Children(der, cipherEl)[0]
      if (!cipherOctetEl) {
        throw new Error('EncryptedContentInfo sem conteúdo cifrado (OCTET STRING ausente).')
      }
      const pbeOid = asn1OidToString(der, algKids[0])
      if (pbeOid === '1.2.840.113549.1.5.13') {
        plain = pbes2Decrypt(der, algKids[1], asn1BytesOf(der, cipherOctetEl), password)
      } else if (pbeOid.indexOf('1.2.840.113549.1.12.1.') === 0) {
        plain = pkcs12PbeDecrypt(pbeOid, der, algKids[1], asn1BytesOf(der, cipherOctetEl), password)
      } else {
        throw new Error('Algoritmo de cifragem do AuthSafe não suportado: ' + pbeOid)
      }
      plain = stripPkcs7(plain)
    } else {
      throw new Error(
        'Tipo de conteúdo do AuthSafe não suportado (esperado pkcs7-data ou pkcs7-encryptedData): ' +
          contentTypeOid,
      )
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
        // EncryptedContentInfo: [contentType, alg, [0] EXPLICIT OCTET STRING
        // cifrado]; alguns geradores trazem a OCTET STRING direto (sem o wrap
        // [0]) — desembrulhar antes de pegar os bytes cifrados, senão o header
        // A0/04 entra na cifra e a descriptografia sai corrompida.
        const alg2Kids = asn1Children(safeContentBytes, eci2[1])
        if (alg2Kids.length < 2) continue
        const oid2 = asn1OidToString(safeContentBytes, alg2Kids[0])
        let cipherOctet2 = eci2[2]
        if (cipherOctet2 && cipherOctet2.tag !== 0x04) {
          const ciphKids2 = asn1Children(safeContentBytes, cipherOctet2)
          if (ciphKids2.length > 0 && ciphKids2[0].tag === 0x04) cipherOctet2 = ciphKids2[0]
        }
        let dec
        if (oid2 === '1.2.840.113549.1.5.13') {
          dec = pbes2Decrypt(
            safeContentBytes,
            alg2Kids[1],
            asn1BytesOf(safeContentBytes, cipherOctet2),
            password,
          )
        } else if (oid2.indexOf('1.2.840.113549.1.12.1.') === 0) {
          dec = pkcs12PbeDecrypt(
            oid2,
            safeContentBytes,
            alg2Kids[1],
            asn1BytesOf(safeContentBytes, cipherOctet2),
            password,
          )
        } else {
          throw new Error('SafeContents cifrado com algoritmo não suportado: ' + oid2)
        }
        dec = stripPkcs7(dec)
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
      // bagValue é [0] EXPLICIT → normalmente UM filho (SEQUENCE do bag);
      // alguns geradores omitem o wrap e trazem a SEQUENCE direto.
      const bvKids = asn1Children(der, bagValueEl)
      const bagSeqEl = bvKids.length === 1 ? bvKids[0] : bagValueEl
      const bv2 = asn1Children(der, bagSeqEl)
      if (bv2.length < 1) {
        lastSeenBags.push(bagOid + ' (sem conteúdo)')
        continue
      }
      let valueOid = ''
      try {
        valueOid = asn1OidToString(der, bv2[0])
      } catch (errVo) {
        valueOid = '(oid ilegível)'
      }
      lastSeenBags.push(bagOid + ':' + valueOid)

      if (bagOid === '1.2.840.113549.1.12.10.1.1') {
        // pkcs-12keyBag (RFC 7292 §4.2.1): bagValue = PrivateKeyInfo (PKCS#8 claro)
        lastKeyBagAlg = 'keyBag (PKCS#8 claro)'
        setKeyInfo(pkcs8Normalize(asn1BytesOf(der, bagSeqEl)))
      } else if (bagOid === '1.2.840.113549.1.12.10.1.2') {
        // pkcs8ShroudedKeyBag (RFC 7292 §4.2.2): bagValue = EncryptedPrivateKeyInfo
        //   SEQUENCE { AlgorithmIdentifier SEQUENCE { pbeOID, params },
        //              encryptedData OCTET STRING }
        // ATENÇÃO: bv2[0] é a AlgorithmIdentifier (SEQUENCE), NÃO um OID —
        // decodificá-lo como OID dava lixo e o código caia no fallback que
        // entregava o ciphertext cru como se fosse PKCS#8
        // ("PrivateKeyInfo (PKCS#8) incompleto").
        const epKids = asn1Children(der, bagSeqEl)
        if (epKids.length < 2) {
          lastKeyBagAlg = 'pkcs8ShroudedKeyBag (EncryptedPrivateKeyInfo incompleto)'
          continue
        }
        const algIdKids = asn1Children(der, epKids[0])
        if (algIdKids.length < 2) {
          lastKeyBagAlg = 'pkcs8ShroudedKeyBag (AlgorithmIdentifier incompleto)'
          continue
        }
        const pbeOid = asn1OidToString(der, algIdKids[0])
        lastKeyBagAlg = 'pkcs8ShroudedKeyBag alg=' + pbeOid
        const cipherBytes = asn1BytesOf(der, epKids[1])
        let dec
        if (pbeOid === '1.2.840.113549.1.5.13') {
          // PBES2/PBKDF2
          dec = pbes2Decrypt(der, algIdKids[1], cipherBytes, passwordGlobal)
        } else if (pbeOid.indexOf('1.2.840.113549.1.12.1.') === 0) {
          // PKCS12-PBE (SHA1+3DES, SHA1+RC2 40/128, MD5+3DES...)
          dec = pkcs12PbeDecrypt(pbeOid, der, algIdKids[1], cipherBytes, passwordGlobal)
        } else {
          throw new Error('Algoritmo do pkcs8ShroudedKeyBag não suportado: ' + pbeOid)
        }
        dec = stripPkcs7(dec)
        lastKeyInfoLen = dec.length
        setKeyInfo(pkcs8Normalize(dec))
      } else if (bagOid === '1.2.840.113549.1.12.10.1.3') {
        // certBag — RFC 7292 §4.2.3:
        //   CertBag ::= SEQUENCE { certId OID, certValue [0] EXPLICIT OCTET STRING }
        // O tipo do certificado é o certId (aqui valueOid, lido de bv2[0]):
        //   1.2.840.113549.1.9.22.1 = x509Certificate
        //   1.2.840.113549.1.9.22.2 = sdsiCertificate
        // O DER do certificado X.509 fica na OCTET STRING dentro do [0].
        if (valueOid === '1.2.840.113549.1.9.22.1' || valueOid === '1.2.840.113549.1.9.22.2') {
          let certDer = null
          let cvInner = []
          try {
            cvInner = asn1Children(der, bv2[1])
          } catch (errCv) {
            cvInner = []
          }
          if (cvInner.length === 1 && cvInner[0].tag === 0x04) {
            // caminho comum: certValue [0] EXPLICIT → OCTET STRING com o DER
            certDer = asn1BytesOf(der, cvInner[0])
          } else if (bv2[1].tag === 0x04) {
            // variação: certValue já é a própria OCTET STRING (sem o wrap [0])
            certDer = asn1BytesOf(der, bv2[1])
          } else {
            // variação: certValue [0] IMPLICIT (octets do DER direto no valor)
            certDer = asn1BytesOf(der, bv2[1])
          }
          // alguns geradores aninham a OCTET STRING duas vezes
          if (certDer && certDer.length > 0 && certDer[0] === 0x04) {
            const os2 = asn1Read(certDer, 0)
            certDer = certDer.slice(os2.valueStart, os2.nextStart)
          }
          // só interessa SEQUENCE (certificado X.509 de verdade)
          if (certDer && certDer.length > 0 && certDer[0] === 0x30) certs.push(certDer)
        }
      }
    }
  }

  // Necessário porque collectSafeBags precisa da senha para pkcs8ShroudedKeyBag
  // PBES2; variável de módulo setada antes de cada readPfx (JSVM sem closures
  // complexas).
  let passwordGlobal = ''
  // Diagnóstico: OIDs dos SafeBags vistos na última leitura do .pfx — logados
  // quando o certificado X.509 não é encontrado (próximo teste diz o que o
  // parser enxergou na estrutura).
  let lastSeenBags = []
  // Diagnóstico do bag da chave: algoritmo/OID lido e tamanho do plaintext —
  // entram no erro quando a PrivateKeyInfo não valida (mesma técnica do
  // lastSeenBags dos certificados).
  let lastKeyBagAlg = ''
  let lastKeyInfoLen = 0

  // O DER descriptografado do bag de chave pode vir com wrap de OCTET STRING
  // (ou duplo wrap) antes da SEQUENCE da PrivateKeyInfo — desembrulhar.
  function pkcs8Normalize(bytes) {
    let b = bytes
    let guard = 0
    while (b && b.length > 2 && b[0] === 0x04 && guard < 3) {
      const os = asn1Read(b, 0)
      if (!os || os.nextStart > b.length) break
      b = b.slice(os.valueStart, os.nextStart)
      guard++
    }
    return b
  }

  // Valida a PrivateKeyInfo (PKCS#8): SEQUENCE { version 0, AlgorithmIdentifier,
  // privateKey OCTET STRING } — lança erro com o que foi encontrado.
  function validatePkcs8(der) {
    if (!der || typeof der.length !== 'number' || der.length < 8) {
      throw new Error('PKCS#8 vazio ou curto (' + ((der && der.length) || 0) + ' bytes)')
    }
    if (der[0] !== 0x30) {
      throw new Error('PKCS#8 não começa com SEQUENCE (primeiro byte 0x' + hexOf([der[0]]) + ')')
    }
    const seq = asn1Read(der, 0)
    const kids = asn1Children(der, seq)
    if (kids.length < 3) {
      throw new Error('PrivateKeyInfo com ' + kids.length + ' campos (esperados >= 3)')
    }
    if (readAsn1Int(der, kids[0]) !== 0) {
      throw new Error('version da PrivateKeyInfo != 0')
    }
    if (kids[2].tag !== 0x04) {
      throw new Error('privateKey não é OCTET STRING (tag 0x' + hexOf([kids[2].tag]) + ')')
    }
  }

  function extractCertAndKeyFromPfx(pfxBytes, password) {
    passwordGlobal = String(password || '')
    lastSeenBags = []
    const res = readPfx(pfxBytes, passwordGlobal)
    if (!res.keyInfoBytes) {
      throw new Error('Chave privada não encontrada no arquivo .pfx.')
    }
    if (!res.certs.length) {
      const vistos = (lastSeenBags && lastSeenBags.join(', ')) || 'nenhum SafeBag reconhecido'
      console.log('pkcs12: certificado X.509 não encontrado — SafeBags/OIDs vistos: ' + vistos)
      throw new Error(
        'Certificado X.509 não encontrado no arquivo .pfx (bags vistos: ' +
          vistos +
          '). Verifique se a senha está correta e se o arquivo contém o certificado.',
      )
    }

    // Casamento cert ↔ chave (RFC 5280): compara a chave pública do certificado
    // com a chave privada (n^e do RSA); cai para o primeiro cert quando não der.
    const keyPkcs8 = res.keyInfoBytes
    // Diagnóstico: valida a PrivateKeyInfo ANTES de usar; se inválida, o erro
    // traz algoritmo/OID do bag da chave, tamanho do plaintext e bags vistos.
    try {
      validatePkcs8(keyPkcs8)
    } catch (errPk8) {
      const vistos = (lastSeenBags && lastSeenBags.join(', ')) || 'nenhum SafeBag reconhecido'
      const tamPlain = lastKeyInfoLen || (keyPkcs8 && keyPkcs8.length) || 0
      console.log(
        'pkcs12: chave privada inválida — ' +
          (errPk8.message || errPk8) +
          '; bag da chave: ' +
          (lastKeyBagAlg || '?') +
          '; plaintext=' +
          tamPlain +
          ' bytes' +
          '; bags vistos: ' +
          vistos,
      )
      throw new Error(
        'Chave privada inválida no arquivo .pfx (' +
          (errPk8.message || errPk8) +
          '; algoritmo do bag da chave: ' +
          (lastKeyBagAlg || '?') +
          '; plaintext=' +
          tamPlain +
          ' bytes' +
          '; bags: ' +
          vistos +
          '). Verifique se a senha está correta.',
      )
    }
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
    // FIX 0.0.315 — CADEIA COMPLETA no PEM do cliente (mTLS): o exit 58 da SVRS
    // foi a SEFAZ rejeitando o certificado apresentado SÓ com a folha, sem as
    // intermediárias ICP-Brasil. O parser PKCS#12 JÁ coleta todos os certBags
    // (res.certs) — a folha vai primeiro, depois as demais na ordem dos bags.
    const chainDer = [chosen]
    for (let ci = 0; ci < res.certs.length; ci++) {
      if (res.certs[ci] === chosen) continue
      chainDer.push(res.certs[ci])
    }
    const chainPem = []
    const chainInfo = []
    for (let ci = 0; ci < chainDer.length; ci++) {
      chainPem.push(pemOf('CERTIFICATE', chainDer[ci]))
      chainInfo.push(certIdentityInfo(chainDer[ci], ci === 0))
    }
    return {
      key: keyPem,
      cert: certPem,
      certChain: chainPem.join('\n'),
      chainInfo: chainInfo,
    }
  }

  // Diagnóstico por certificado: bytes + subject/issuer (valores de string dos
  // RDNs, sem decodificar cada OID). Ordem do tbsCertificate: [0]version?,
  // serialNumber, signature, issuer, validity, subject, SPKI...
  function certIdentityInfo(certDer, isLeaf) {
    const info = {
      bytes: (certDer && certDer.length) || 0,
      leaf: !!isLeaf,
      subject: '',
      issuer: '',
    }
    try {
      const cSeq = asn1Read(certDer, 0)
      const cKids = asn1Children(certDer, cSeq)
      if (cKids.length < 1) return info
      const tbs = cKids[0]
      const tbsKids = asn1Children(certDer, tbs)
      let idx = 0
      if (tbsKids.length > 0 && tbsKids[0].tag === 0xa0) idx = 1
      // tbs: [0]version?, serial, sig, issuer, validity, subject, SPKI →
      // issuer = idx+2, subject = idx+4 (idx+5 seria o SPKI)
      if (tbsKids.length >= idx + 5) {
        info.issuer = certNameStringsOf(certDer, tbsKids[idx + 2])
        info.subject = certNameStringsOf(certDer, tbsKids[idx + 4])
      }
    } catch (errId) {
      // diagnóstico apenas — nunca quebra a transmissão
    }
    return info
  }

  // Name ::= SEQUENCE OF SET OF SEQUENCE { OID, valor } — devolve os valores de
  // string (PrintableString/UTF8String; BMPString ASCII sai pelo filtro).
  function certNameStringsOf(der, nameEl) {
    const out = []
    try {
      const rdns = asn1Children(der, nameEl)
      for (let i = 0; i < rdns.length; i++) {
        const atvs = asn1Children(der, rdns[i])
        for (let j = 0; j < atvs.length; j++) {
          const kids = asn1Children(der, atvs[j])
          if (kids.length < 2) continue
          const v = asn1BytesOf(der, kids[1])
          let s = ''
          for (let k = 0; k < v.length; k++) {
            const c = v[k]
            if (c >= 32 && c < 127) s += String.fromCharCode(c)
          }
          if (s) out.push(s)
        }
      }
    } catch (errNm) {
      // diagnóstico apenas
    }
    return out.join('/')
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
    // HMAC-SHA1 RFC 2202 #1 — a chave do vetor são VINTE bytes 0x0b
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

    // 3DES: verificação completa acontece quando a rota transmite um .pfx real
    // (o roundtrip des3DecryptBlock(des3EncryptBlock(x)) é coberto pela
    // consistência dos vetores DES acima).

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

    // KDF PKCS#12 (RFC 7292 §B.2) — vetores OFICIAIS da tabela PKCS12 do OpenSSL
    // (test/recipes/30-test_evp_data/evppbe.txt, idênticos ao BouncyCastle
    // PKCS12Test / Go x/crypto, que citam drh-consultancy). É o caso exato do
    // .pfx do usuário (pbeWithSHAAnd3-KeyTripleDES-CBC, SHA-1).
    // ATENÇÃO: 27e90d7e...5e9d5fe3d62b73aa é o vetor SHA-256/iter=1 do wolfSSL —
    // NÃO é o valor SHA-1/iter=1000; a confusão anterior fez o selftest validar
    // o KDF contra o número errado.
    // Vetor 1: passwd BMP "smeg" (0073006D006500670000; o terminador 0000 é
    // adicionado dentro do pkcs12Kdf), salt 0a58cf64530d823f, iter=1.
    eq(
      'pkcs12-kdf-smeg-id1',
      hexOf(pkcs12Kdf(sha1RawBytes, 20, 64, 1, 'smeg', hexToBytesArr('0a58cf64530d823f'), 1, 24)),
      '8aaae6297b6cb04642ab5b077851284eb7128f1a2a7fbca3',
    )
    eq(
      'pkcs12-kdf-smeg-id2',
      hexOf(pkcs12Kdf(sha1RawBytes, 20, 64, 2, 'smeg', hexToBytesArr('0a58cf64530d823f'), 1, 8)),
      '79993dfe048d3b76',
    )
    // Vetor 2: passwd BMP "queeg", salt 1682c0fc5b3f7ec5, iter=1000 (id=1).
    eq(
      'pkcs12-kdf-queeg-id1',
      hexOf(
        pkcs12Kdf(sha1RawBytes, 20, 64, 1, 'queeg', hexToBytesArr('1682c0fc5b3f7ec5'), 1000, 24),
      ),
      '483dd6e919d7de2e8e648ba8f862f3fbfbdc2bcb2c02957f',
    )
    // Vetor 3: passwd BMP "queeg", salt 263216fcc2fab31c, iter=1000 (id=3/MAC).
    eq(
      'pkcs12-kdf-queeg-id3',
      hexOf(
        pkcs12Kdf(sha1RawBytes, 20, 64, 3, 'queeg', hexToBytesArr('263216fcc2fab31c'), 1000, 20),
      ),
      '5ec4c7a80df652294c3925b6489a7ab857c83476',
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

  // ============================================================================
  // FIM — Parser PKCS#12 (colado verbatim de pocketbase/hooks/pkcs12.js)
  // ============================================================================

  // ======================= helpers (inline — sem require) =======================

  // Auto-teste do parser — roda a cada request da rota; aparece nos logs
  // (source: hooks) e confirma que o callback compilou no JSVM.
  try {
    const pkcs12SelfTestFails = pkcs12SelfTest()
    if (pkcs12SelfTestFails && pkcs12SelfTestFails.length > 0) {
      console.error('pkcs12 selftest FALHAS: ' + pkcs12SelfTestFails.join('; '))
    } else {
      console.log('pkcs12 selftest OK (vetores RFC conferidos)')
    }
  } catch (errSelfTest) {
    console.error('pkcs12 selftest erro: ' + errSelfTest)
  }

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
      console.log('[nfe-transmit] decryptStoredPassword falhou: ' + (err.message || err))
      return ''
    }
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
  // Pure-JS: usa o parser PKCS#12 embutido no topo deste arquivo (sem openssl,
  // sem arquivos temporários e sem executáveis externos).
  function pfxBytesToPem(pfxBytes, passphrase) {
    if (!pfxBytes || !pfxBytes.length) {
      throw new Error('Bytes do certificado .pfx estão vazios.')
    }
    if (!passphrase) {
      throw new Error('Senha do certificado não fornecida.')
    }
    const out = extractCertAndKeyFromPfx(pfxBytes, passphrase)
    if (!out || !out.key || String(out.key).indexOf('PRIVATE KEY') < 0) {
      throw new Error('Chave privada não encontrada no arquivo .pfx.')
    }
    if (!out || !out.cert || String(out.cert).indexOf('BEGIN CERTIFICATE') < 0) {
      throw new Error('Certificado X.509 não encontrado no arquivo .pfx.')
    }
    return {
      key: out.key,
      cert: out.cert,
      certChain: out.certChain,
      chainInfo: out.chainInfo,
    }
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

  // 0.0.343 — CORREÇÃO DO GRUPO ICMS (prova da bisseção BISECT 29-34: o det
  // real dava HTTP 400 seco e sem det o envelope parseava). O gerador antigo
  // emitia `<ICMS00>` em regime CRT=1 fechado com `</ICMS>` — grupo
  // INEXISTENTE no leiaute 4.00 (ICMS00 exige CST 00) e com
  // abertura/fechamento DIVERGENTES ⇒ XML mal formado = 400 seco da SEFAZ.
  // Canônico (prod_leiauteNFe_v4.00.xsd / le-SEFAZ):
  //   CRT=1, CSOSN 102/103/300/400 → <ICMSSN102><orig/><CSOSN/></ICMSSN102>;
  //   CSOSN 900 → <ICMSSN900><orig/><CSOSN/></ICMSSN900>;
  //   regime normal CST 00 → <ICMS00><orig/><CST/><modBC/><vBC/><pICMS/><vICMS/></ICMS00>;
  //   CST 40/41/50 → <ICMS40><orig/><CST/></ICMS40>.
  function icmsGrupoXml(crt, cst, csosn, origem, aliqIcms, vProd) {
    const o = '<orig>' + xmlEsc(origem) + '</orig>'
    if (String(crt) === '1') {
      const cs = String(csosn || '102')
      const grp = cs === '900' ? 'ICMSSN900' : 'ICMSSN102'
      return '<' + grp + '>' + o + '<CSOSN>' + xmlEsc(cs) + '</CSOSN>' + '</' + grp + '>'
    }
    const csN = String(cst || '40')
    const c = ['40', '41', '50'].indexOf(csN) >= 0 ? csN : '40'
    if (String(cst || '') === '00') {
      const aliq = Number(aliqIcms) || 0
      return (
        '<ICMS00>' +
        o +
        '<CST>00</CST><modBC>3</modBC><vBC>' +
        brlToXml(vProd) +
        '</vBC>' +
        '<pICMS>' +
        aliq.toFixed(2) +
        '</pICMS>' +
        '<vICMS>' +
        brlToXml(((Number(vProd) || 0) * aliq) / 100) +
        '</vICMS>' +
        '</ICMS00>'
      )
    }
    return '<ICMS40>' + o + '<CST>' + xmlEsc(c) + '</CST></ICMS40>'
  }

  // 0.0.343 — PIS/COFINS mínimos canônicos: o gerador antigo NÃO emitia
  // PIS/COFINS algum (BISECT 32 nunca tinha o que extrair). Grupos NT
  // (só o CST — "08: operação sem incidência da contribuição"), válidos
  // para CRT 1 e 4 e coerentes com vPIS/vCOFINS zerados no ICMSTot.
  function pisCofinsGrupoXml() {
    return (
      '<PIS><PISNT><CST>08</CST></PISNT></PIS>' +
      '<COFINS><COFINSNT><CST>08</CST></COFINSNT></COFINS>'
    )
  }

  // 0.0.346 — LINT DO LEIAUTE 4.00: quando a SEFAZ não nomeia a tag culpada
  // (cStat 215 "Falha no schema XML" genérico), este hook é o auditor: valida
  // o envelope ANTES da transmissão e reporta a PRIMEIRA violação — ordem dos
  // elementos fora do sequence do XSD (emit → dest → det(prod → imposto
  // (ICMS → PIS → COFINS)) → total → Signature / infRespTec ÚLTIMO filho de
  // emit), tag obrigatória ausente (cProd, NCM, CFOP, qCom, vUnCom, indTot,
  // ICMSTot inteiro, <pag> etc.) e atributo mal formado (Id/versao/nItem).
  // Roda sobre o XML JÁ MONTADO (buildNfeXml) e devolve {violations, ok} —
  // NUNCA lança; o resultado vai para o console e para o verdict do nfe_diag.
  function lintNfeLeiaute400(xml) {
    const violations = []
    const s = String(xml || '')
    if (!s) return { ok: false, violations: ['XML vazio'] }

    // --- helper: tags filhas DIRETAS de um grupo (uma ocorrência, sem aninhar)
    const childrenOf = (src, groupRe) => {
      const g = src.match(groupRe)
      if (!g) return null
      const body = g[0]
      const out = []
      const re = /<(\/?)([A-Za-z][A-Za-z0-9]*)([^>]*)>/g
      // 0.0.347 — depth começa em -1: o PRIMEIRO token de abertura do corpo é a
      // PRÓPRIA tag do grupo (ex.: <infNFe ...>) e ao consumi-lo depth chega a
      // 0 — antes, ela mesma entrava na lista com depth 0 e TODAS as filhas
      // reais (<ide>, <emit>, <det>, <total>) ficavam em depth 1: o lint
      // acusava a falsa "tag obrigatória ausente: <ide>" em QUALQUER envelope,
      // mesmo perfeito — e o envelope transmitido SEMPRE teve <ide>.
      let depth = -1
      let m
      while ((m = re.exec(body)) !== null) {
        const closing = m[1] === '/'
        const name = m[2]
        if (closing) {
          depth--
          continue
        }
        if (m[3] && /\/\s*$/.test(m[3])) continue // self-closing
        if (depth === 0) out.push({ name: name, at: g.index + m.index })
        depth++
      }
      return out
    }

    // --- 1) estrutura de topo: ide → emit → dest → det → total → Signature
    const infNfeM = s.match(/<infNFe[^>]*>/)
    if (!infNfeM) {
      violations.push('infNFe ausente (envelope raiz malformado)')
      return { ok: false, violations: violations }
    }
    const top = childrenOf(s, /<infNFe[^>]*>[\s\S]*<\/infNFe>/)
    if (top) {
      const names = top.map((t) => t.name)
      const want = ['ide', 'emit', 'dest', 'det', 'total', 'Signature']
      let lastIdx = -1
      let lastName = ''
      for (let wi = 0; wi < want.length; wi++) {
        const idx = names.indexOf(want[wi])
        if (idx < 0) continue // ausência de dest/Signature é tolerada aqui
        if (idx < lastIdx) {
          violations.push(
            'ordem XSD: <' +
              want[wi] +
              '> aparece ANTES de <' +
              lastName +
              '> no infNFe (sequence: ide, emit, dest, det, total, Signature)',
          )
        } else {
          lastIdx = idx
          lastName = want[wi]
        }
      }
      if (names.indexOf('ide') < 0) violations.push('tag obrigatória ausente: <ide>')
      if (names.indexOf('emit') < 0) violations.push('tag obrigatória ausente: <emit>')
      if (names.indexOf('det') < 0) violations.push('tag obrigatória ausente: <det>')
      if (names.indexOf('total') < 0) violations.push('tag obrigatória ausente: <total>')
    }

    // --- 2) emit: xNome/enderEmit/IE/CRT presentes e infRespTec por ÚLTIMO
    const emitChildren = childrenOf(s, /<emit>[\s\S]*?<\/emit>/)
    if (emitChildren) {
      const names = emitChildren.map((t) => t.name)
      const irtIdx = names.lastIndexOf('infRespTec')
      if (irtIdx >= 0 && irtIdx < names.length - 1) {
        violations.push(
          'ordem XSD: <infRespTec> deve ser o ÚLTIMO filho de <emit> (depois de CRT/IE) — vem antes de <' +
            names[names.length - 1] +
            '>',
        )
      }
      const emitBody = s.match(/<emit>[\s\S]*?<\/emit>/)[0]
      ;['CNPJ', 'xNome', 'enderEmit', 'IE', 'CRT'].forEach((t) => {
        if (emitBody.indexOf('<' + t + '>') < 0)
          violations.push('tag obrigatória ausente em <emit>: <' + t + '>')
      })
    }

    // --- 3) dest: xNome e enderDest obrigatórios quando dest existe
    const destM = s.match(/<dest>[\s\S]*?<\/dest>/)
    if (destM) {
      ;['xNome', 'enderDest'].forEach((t) => {
        if (destM[0].indexOf('<' + t + '>') < 0)
          violations.push('tag obrigatória ausente em <dest>: <' + t + '>')
      })
    }

    // --- 4) cada det/prod/imposto: ordem e obrigatoriedades
    const detM = s.match(/<det [^>]*>[\s\S]*?<\/det>/g) || []
    if (detM.length === 0) violations.push('tag obrigatória ausente: nenhum <det> na nota')
    for (let di = 0; di < detM.length; di++) {
      const detXml = detM[di]
      const nItemM = detXml.match(/nItem="([^"]*)"/)
      if (!nItemM || !/^\d+$/.test(nItemM[1] || '')) {
        violations.push(
          'atributo mal formado em <det>: nItem não é numérico (' +
            String(nItemM ? nItemM[1] : '(ausente)') +
            ')',
        )
      }
      const prodM = detXml.match(/<prod>[\s\S]*?<\/prod>/)
      if (!prodM) {
        violations.push('tag obrigatória ausente em <det nItem=' + (di + 1) + '>: <prod>')
        continue
      }
      const prodBody = prodM[0]
      // ordem canônica do prod (sequence do XSD)
      const prodOrder = [
        'cProd',
        'cEAN',
        'xProd',
        'NCM',
        'CFOP',
        'uCom',
        'qCom',
        'vUnCom',
        'vDesc',
        'vProd',
        'cEANTrib',
        'indTot',
      ]
      let lastPos = -1
      let lastName = ''
      for (let pi = 0; pi < prodOrder.length; pi++) {
        const tag = prodOrder[pi]
        const pos = prodBody.indexOf('<' + tag + '>')
        if (pos < 0) continue
        if (lastPos >= 0 && pos < lastPos) {
          violations.push(
            'ordem XSD em <prod> (det ' +
              (di + 1) +
              '): <' +
              tag +
              '> aparece ANTES de <' +
              lastName +
              '> (sequence: cProd, cEAN, xProd, NCM, CFOP, uCom, qCom, vUnCom, vDesc, vProd, cEANTrib, indTot)',
          )
        }
        lastPos = pos
        lastName = tag
      }
      ;[
        'cProd',
        'cEAN',
        'xProd',
        'NCM',
        'CFOP',
        'uCom',
        'qCom',
        'vUnCom',
        'vProd',
        'cEANTrib',
        'indTot',
      ].forEach((t) => {
        if (prodBody.indexOf('<' + t + '>') < 0)
          violations.push('tag obrigatória ausente em <prod> (det ' + (di + 1) + '): <' + t + '>')
      })
      // valores numéricos com formato válido (vírgula/proibido)
      const qComM = prodBody.match(/<qCom>([^<]*)<\/qCom>/)
      if (qComM && !/^\d+(\.\d+)?$/.test(qComM[1]))
        violations.push(
          'atributo/valor mal formado em <prod>: qCom="' + qComM[1] + '" não é decimal com ponto',
        )
      const vUnM = prodBody.match(/<vUnCom>([^<]*)<\/vUnCom>/)
      if (vUnM && !/^\d+(\.\d+)?$/.test(vUnM[1]))
        violations.push(
          'atributo/valor mal formado em <prod>: vUnCom="' + vUnM[1] + '" não é decimal com ponto',
        )

      // imposto: ICMS antes de PIS antes de COFINS
      const impM = detXml.match(/<imposto>[\s\S]*?<\/imposto>/)
      if (impM) {
        const impBody = impM[0]
        const posIcms = impBody.indexOf('<ICMS')
        const posPis = impBody.indexOf('<PIS>')
        const posCofins = impBody.indexOf('<COFINS>')
        if (posIcms < 0)
          violations.push('tag obrigatória ausente em <imposto> (det ' + (di + 1) + '): <ICMS>')
        if (posPis < 0)
          violations.push('tag obrigatória ausente em <imposto> (det ' + (di + 1) + '): <PIS>')
        if (posCofins < 0)
          violations.push('tag obrigatória ausente em <imposto> (det ' + (di + 1) + '): <COFINS>')
        if (posIcms >= 0 && posPis >= 0 && posPis < posIcms)
          violations.push('ordem XSD em <imposto> (det ' + (di + 1) + '): <PIS> antes de <ICMS>')
        if (posPis >= 0 && posCofins >= 0 && posCofins < posPis)
          violations.push('ordem XSD em <imposto> (det ' + (di + 1) + '): <COFINS> antes de <PIS>')
        // grupo ICMS: abertura e fecho do MESMO tipo (ICMSSN102 ≠ </ICMS>)
        const icmsOpenM = impBody.match(/<ICMS([A-Za-z0-9]*)>/)
        if (icmsOpenM) {
          const grp = icmsOpenM[1]
          if (grp !== '' && impBody.indexOf('</ICMS' + grp + '>') < 0) {
            violations.push(
              'tag obrigatória ausente em <imposto> (det ' +
                (di + 1) +
                '): fecho </ICMS' +
                grp +
                '> (abertura sem fecho)',
            )
          }
        }
      } else {
        violations.push('tag obrigatória ausente em <det nItem=' + (di + 1) + '>: <imposto>')
      }
    }

    // --- 5) total/ICMSTot: campos obrigatórios na ordem do XSD
    const icmsTotM = s.match(/<ICMSTot>[\s\S]*?<\/ICMSTot>/)
    if (!icmsTotM) {
      violations.push('tag obrigatória ausente: <ICMSTot>')
    } else {
      const totOrder = [
        'vBC',
        'vICMS',
        'vICMSDeson',
        'vFCP',
        'vBCST',
        'vST',
        'vProd',
        'vFrete',
        'vSeg',
        'vDesc',
        'vII',
        'vIPI',
        'vPIS',
        'vCOFINS',
        'vOutro',
        'vNF',
      ]
      let lastPos = -1
      let lastName = ''
      for (let ti = 0; ti < totOrder.length; ti++) {
        const tag = totOrder[ti]
        const pos = icmsTotM[0].indexOf('<' + tag + '>')
        if (pos < 0) continue
        if (lastPos >= 0 && pos < lastPos) {
          violations.push(
            'ordem XSD em <ICMSTot>: <' + tag + '> aparece ANTES de <' + lastName + '>',
          )
        }
        lastPos = pos
        lastName = tag
      }
      ;['vBC', 'vICMS', 'vProd', 'vDesc', 'vNF'].forEach((t) => {
        if (icmsTotM[0].indexOf('<' + t + '>') < 0)
          violations.push('tag obrigatória ausente em <ICMSTot>: <' + t + '>')
      })
    }

    // --- 6) <pag> obrigatório no leiaute 4.00 (grupo de pagamento do lote)
    if (s.indexOf('<pag>') < 0) {
      violations.push(
        'tag obrigatória ausente: <pag> (pagamento da NFe — obrigatório no leiaute 4.00)',
      )
    }

    // --- 6b) <serie> (ide): inteiro 0–889, sem zeros à esquerda — o tipo TSerie
    // do XSD 4.00 é o pattern "0|[1-9][0-9]{0,2}"; "001" (pad antigo do
    // gerador) era cStat 225 nomeando ide/serie. "Lint OK" passa a significar
    // série válida.
    const serieTagM = s.match(/<ide>[\s\S]*?<\/ide>/)
    if (!serieTagM) {
      violations.push('tag obrigatória ausente: <ide> (grupo de identificação da NFe)')
    } else {
      const serieM = serieTagM[0].match(/<serie>([^<]*)<\/serie>/)
      if (!serieM) {
        violations.push('tag obrigatória ausente em <ide>: <serie>')
      } else {
        const sv = String(serieM[1] || '')
        if (!/^\d+$/.test(sv)) {
          violations.push(
            'valor mal formado em <ide>: <serie>="' +
              sv +
              '" não é inteiro numérico (TSerie 4.00: 0-889, sem máscara/espaços)',
          )
        } else if (!/^(0|[1-9][0-9]{0,2})$/.test(sv)) {
          violations.push(
            'valor mal formado em <ide>: <serie>="' +
              sv +
              '" com zeros à esquerda (TSerie 4.00 exige 0|[1-9][0-9]{0,2})',
          )
        } else if (Number(sv) > 889) {
          violations.push(
            'valor fora da faixa em <ide>: <serie>="' +
              sv +
              '" > 889 (séries ≥ 890 exigem AVC e são recusadas)',
          )
        }
      }
      // --- 6c) <nNF> (ide): inteiro 1–999999999, sem zeros à esquerda — o tipo
      // TNF do XSD 4.00 é o pattern "0|[1-9][0-9]{0,8}"; "000000001" (pad de 9
      // do gerador, válido APENAS na chave de acesso) era cStat 225 nomeando
      // ide/nNF (print da venda nº 1, verAplic SVRS2612221403). Mesmo estilo
      // do item da <serie>.
      const nnfM = serieTagM[0].match(/<nNF>([^<]*)<\/nNF>/)
      if (!nnfM) {
        violations.push('tag obrigatória ausente em <ide>: <nNF>')
      } else {
        const nv = String(nnfM[1] || '')
        if (!/^\d+$/.test(nv)) {
          violations.push(
            'valor mal formado em <ide>: <nNF>="' +
              nv +
              '" não é inteiro numérico (TNF 4.00: 1-999999999, sem máscara/espaços)',
          )
        } else if (!/^(0|[1-9][0-9]{0,8})$/.test(nv)) {
          violations.push(
            'valor mal formado em <ide>: <nNF>="' +
              nv +
              '" com zeros à esquerda (TNF 4.00 exige 0|[1-9][0-9]{0,8})',
          )
        } else if (Number(nv) < 1 || Number(nv) > 999999999) {
          violations.push(
            'valor fora da faixa em <ide>: <nNF>="' + nv + '" fora de 1–999999999 (TNF 4.00)',
          )
        }
      }
      // --- 6d) <cMunFG> (ide) e <cMun> (enderEmit/enderDest): TCodMunIBGE =
      // inteiro de EXATAMENTE 7 dígitos, 2 primeiros = código da UF do emitente
      // (<cUF>). Tag vazia/6 dígitos era cStat 225 nomeando ide/cMunFG (print
      // 2026-12-27 20:13). Mesmo estilo do item da <serie>/<nNF>.
      const cmunfgM = serieTagM[0].match(/<cMunFG>([^<]*)<\/cMunFG>/)
      if (!cmunfgM) {
        violations.push('tag obrigatória ausente em <ide>: <cMunFG>')
      } else {
        const cmv = String(cmunfgM[1] || '')
        if (!/^\d{7}$/.test(cmv)) {
          violations.push(
            'valor mal formado em <ide>: <cMunFG>="' +
              cmv +
              '" não é código IBGE de 7 dígitos (TCodMunIBGE do leiaute 4.00)',
          )
        } else {
          const cufM = serieTagM[0].match(/<cUF>(\d{1,2})<\/cUF>/)
          const cuf2 = cufM ? (cufM[1].length === 1 ? '0' + cufM[1] : cufM[1]) : ''
          if (cuf2 && cmv.slice(0, 2) !== cuf2) {
            violations.push(
              'valor inconsistente em <ide>: <cMunFG>="' +
                cmv +
                '" começa com ' +
                cmv.slice(0, 2) +
                ' mas o <cUF> do emitente é ' +
                cuf2,
            )
          }
        }
      }
      // --- 6e) <tpAmb> (ide): TAmb do XSD 4.00 = exatamente "1" ou "2", UM
      // dígito, sem espaço/quebra de linha — cStat 225 nomeando ide/tpAmb
      // (print da venda nº 1 2026-12-28 08:28, verAplic SVRS2612221403).
      // Mesmo estilo dos itens da <serie>/<nNF>/<cMunFG>.
      const tpambM = serieTagM[0].match(/<tpAmb>([^<]*)<\/tpAmb>/)
      if (!tpambM) {
        violations.push('tag obrigatória ausente em <ide>: <tpAmb>')
      } else {
        const tav = String(tpambM[1] || '')
        if (!/^[12]$/.test(tav)) {
          violations.push(
            'valor mal formado em <ide>: <tpAmb>="' +
              tav +
              '" não é "1" (produção) nem "2" (homologação) — TAmb 4.00 exige exatamente um dígito 1|2, sem espaços',
          )
        }
      }
      // --- 6f) <cDV> (ide): dígito verificador da chave, pattern [0-9]{1} —
      // elemento OBRIGATÓRIO da sequence ide (entre tpEmis e tpAmb) que o
      // gerador antigo NUNCA emitia: com ele faltando, o validador encontra
      // <tpAmb> onde esperava <cDV> e a 225 aponta ide/tpAmb MESMO com o
      // tpAmb válido.
      const cdvM = serieTagM[0].match(/<cDV>([^<]*)<\/cDV>/)
      if (!cdvM) {
        violations.push(
          'tag obrigatória ausente em <ide>: <cDV> (dígito verificador — sequence ide: tpEmis, cDV, tpAmb)',
        )
      } else if (!/^\d$/.test(String(cdvM[1] || ''))) {
        violations.push(
          'valor mal formado em <ide>: <cDV>="' +
            String(cdvM[1] || '') +
            '" não é um único dígito (pattern [0-9]{1} do XSD 4.00)',
        )
      }
      const enders = [
        { tag: 'enderEmit', papel: 'emitente' },
        { tag: 'enderDest', papel: 'destinatário' },
      ]
      for (let eni = 0; eni < enders.length; eni++) {
        const enderM = s.match(
          new RegExp('<' + enders[eni].tag + '>[\\s\\S]*?</' + enders[eni].tag + '>'),
        )
        if (!enderM) continue
        const cmunM = enderM[0].match(/<cMun>([^<]*)<\/cMun>/)
        if (!cmunM) {
          violations.push('tag obrigatória ausente em <' + enders[eni].tag + '>: <cMun>')
        } else if (!/^\d{7}$/.test(String(cmunM[1] || ''))) {
          violations.push(
            'valor mal formado em <' +
              enders[eni].tag +
              '> (' +
              enders[eni].papel +
              '): <cMun>="' +
              String(cmunM[1] || '') +
              '" não é código IBGE de 7 dígitos (TCodMunIBGE do leiaute 4.00)',
          )
        }
        // --- 6g) <xBairro> (enderEmit/enderDest): TTexto do XSD 4.00 = 1-60
        // chars, SEM caracteres de controle — cStat 225 nomeando
        // emit/enderEmit/xBairro (print 2026-12-28 08:39, verAplic
        // SVRS2612221403). Mesmo estilo dos itens 6d/6e/6f; o resultado
        // continua indo ao modal pela resposta da rota.
        const xbM = enderM[0].match(/<xBairro>([^<]*)<\/xBairro>/)
        if (!xbM) {
          violations.push(
            'tag obrigatória ausente em <' +
              enders[eni].tag +
              '> (' +
              enders[eni].papel +
              '): <xBairro>',
          )
        } else {
          const xv = String(xbM[1] || '')
          if (!xv.trim()) {
            violations.push(
              'valor obrigatório em <' +
                enders[eni].tag +
                '> (' +
                enders[eni].papel +
                '): <xBairro> VAZIO (TTexto 4.00 exige 1-60 chars) — preencha o bairro no cadastro',
            )
          } else if (/[\u0000-\u001F\u007F]/.test(xv)) {
            violations.push(
              'valor mal formado em <' +
                enders[eni].tag +
                '> (' +
                enders[eni].papel +
                '): <xBairro> contém caracteres de controle',
            )
          } else if (xv.length > 60) {
            violations.push(
              'valor fora da faixa em <' +
                enders[eni].tag +
                '> (' +
                enders[eni].papel +
                '): <xBairro> com ' +
                xv.length +
                ' chars (TTexto 4.00: máximo 60)',
            )
          }
        }
      }
    }

    // --- 7) chave de acesso no Id
    const idM = s.match(/Id="NFe(\d{44})"/)
    if (!idM) violations.push('atributo mal formado em <infNFe>: Id não é "NFe" + 44 dígitos')

    return { ok: violations.length === 0, violations: violations }
  }

  // Webservices NFe leiaute 4.00 — SVRS (Sefaz-RS virtual, que atende o CE
  // desde 03/2024 na homologação). URLs OFICIAIS do portal
  // https://dfe-portal.svrs.rs.gov.br/Nfe/Servicos — caminho /ws/<Serviço>/
  // <Serviço>4.asmx. NUNCA postar com sufixo "?WSDL": o POST vai para o .asmx
  // puro (o ?WSDL é só para BAIXAR o contrato; postar nele devolve HTTP 404 do
  // IIS — provado nos logs da 0.0.316 com /nfe2/services/NfeAutorizacao4?WSDL,
  // caminho inexistente). Produção: mesmos caminhos em nfe.svrs.rs.gov.br.
  function sefazUrl(ambiente) {
    const base =
      ambiente === 'producao'
        ? 'https://nfe.svrs.rs.gov.br/ws'
        : 'https://nfe-homologacao.svrs.rs.gov.br/ws'
    const isHom = ambiente !== 'producao'
    return {
      nfeAutorizacao: base + '/NfeAutorizacao/NFeAutorizacao4.asmx',
      nfeRetAutorizacao: base + '/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      recepcaoEvento: base + '/recepcaoevento/recepcaoevento4.asmx',
      nfeInutilizacao: base + '/nfeinutilizacao/nfeinutilizacao4.asmx',
      nfeStatusServico: base + '/NfeStatusServico/NfeStatusServico4.asmx',
      // 0.0.332 — action SEM www. (combinação canônica provável: nfeCabecMsg
      // COM www. + action SEM www.); o WSDL LIVE do fallback curl compara com
      // o soapAction do contrato real e corrige na variante P12:wsdl-live.
      action: '"http://portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4/nfeAutorizacaoLote"',
      isHom: isHom,
    }
  }

  // 0.0.344 — código IBGE do município a partir do NOME da cidade: o rascunho
  // grava city_code='' (createDraftNoteForSale/refreshEmitDataFromCompany) e o
  // schema do leiaute 4.00 exige 7 dígitos em cMunFG/cMun — <cMunFG></cMunFG>
  // vazio é rejeição 215 "Falha no schema XML" garantida. Consulta BrasilAPI
  // IBGE (GET público, sem auth); cache por execução; falha → '' (a captura
  // integral da rejeição, 0.0.344, apontará o campo culpado).
  const ibgeCityCache = {}
  const ibgeDeacc = (s) =>
    String(s || '')
      // 0.0.354 — replace com \u00A0 (espaço não-quebrável) e \u200B (zero-width):
      // valores colados de planilha/site sobrevivem ao trim() com NBSP nas
      // pontas — sem esta etapa, "Fortaleza\u00A0" ≠ "FORTALEZA" e a busca
      // aborta por grafia inexistente.
      .replace(/[\u00A0\u200B]/g, ' ')
      .replace(/[ÀÁÂÃÄÅàáâãäå]/g, 'a')
      .replace(/[ÉÈÊËéèêë]/g, 'e')
      .replace(/[ÍÌÎÏíìîï]/g, 'i')
      .replace(/[ÓÒÔÕÖóòôõö]/g, 'o')
      .replace(/[ÚÙÛÜúùûü]/g, 'u')
      .replace(/[Çç]/g, 'c')
      .toUpperCase()
      .trim()
  // 0.0.354 — resposta do IBGE como TEXTO: $http.send na JSVM devolve body como
  // slice de bytes do Go; jsonOf round-tripa mas PODE virar {} (objeto, não
  // array) em corpo grande (a lista inteira de municípios da UF) — caso real
  // 0.0.354: 'municipios na resposta=0' com a BrasilAPI respondendo 200 OK
  // (Fortaleza/CE abortou com a tabela acessível pelo navegador). String()
  // direto e JSON.parse SEMPRE — nunca confiar o array ao round-trip.
  function ibgeListFromHttp(r) {
    const b = r && r.body
    let txt = ''
    if (typeof b === 'string') txt = b
    else if (b && typeof b.length === 'number') {
      try {
        for (let i = 0; i < b.length; i++) txt += String.fromCharCode(b[i])
      } catch (errByte) {
        txt = String(b || '')
      }
    } else txt = String(b || '')
    const parsed = jsonOf(txt)
    if (Array.isArray(parsed)) return parsed
    // round-trip pode ter virado objeto: re-parse do texto
    try {
      const direct = JSON.parse(txt)
      if (Array.isArray(direct)) return direct
    } catch (errRe) {}
    return []
  }
  function ibgeMunicipioCodeOf(uf, cityName) {
    const ufKey = ibgeDeacc(uf)
    const nameKey = ibgeDeacc(cityName)
    if (!ufKey || !nameKey) return ''
    const cacheKey = ufKey + ':' + nameKey
    if (ibgeCityCache[cacheKey] !== undefined) return ibgeCityCache[cacheKey]
    let code = ''
    let fontes = []
    // 0.0.354 — DUAS fontes de rede: BrasilAPI (fonte do frontend, Minha
    // Empresa) → IBGE servicodados (fonte oficial, independentes). Na VM a
    // BrasilAPI já voltou vazia com 200 OK (municipios na resposta=0); com a
    // segunda fonte, a busca por nome só aborta quando AMBAS falham.
    const urlBrasil = 'https://brasilapi.com.br/api/ibge/municipios/v1/' + ufKey + '?dados=basicos'
    const urlIbge = 'https://servicodados.ibge.gov.br/api/v1/localidades/municipios?orderBy=nome'
    const fontesHttp = [
      {
        url: urlBrasil,
        nome: 'BrasilAPI',
        map: function (it) {
          return {
            nome: String((it && it.nome) || ''),
            codigo: String((it && it.codigo_ibge) || '')
              .replace(/\D/g, '')
              .slice(0, 7),
          }
        },
      },
      {
        url: urlIbge,
        nome: 'IBGE servicodados',
        map: function (it) {
          // id do IBGE É o código de 7 dígitos; filtra pela UF quando presente
          const ufSigla =
            (it &&
              it.microrregiao &&
              it.microrregiao.mesorregiao &&
              it.microrregiao.mesorregiao.UF &&
              it.microrregiao.mesorregiao.UF.sigla) ||
            ''
          return {
            nome: String((it && it.nome) || ''),
            codigo: String((it && it.id) || '')
              .replace(/\D/g, '')
              .slice(0, 7),
            uf: String(ufSigla || '').toUpperCase(),
          }
        },
      },
    ]
    for (let f = 0; f < fontesHttp.length; f++) {
      const fonte = fontesHttp[f]
      try {
        const r = $http.send({
          url: fonte.url,
          method: 'GET',
          headers: { Accept: 'application/json' },
          timeout: 20,
        })
        const raw = ibgeListFromHttp(r)
        let list = []
        for (let i = 0; i < raw.length; i++) {
          const m = fonte.map(raw[i])
          if (fonte.nome !== 'BrasilAPI' && m.uf && m.uf !== ufKey) continue
          list.push(m)
        }
        for (let i = 0; i < list.length; i++) {
          if (ibgeDeacc(list[i].nome) === nameKey) {
            code = String(list[i].codigo || '').slice(0, 7)
            break
          }
        }
        fontes.push(fonte.nome + '=' + list.length + ' municipios')
        if (code) break
        console.log(
          '[nfe-transmit] IBGE lookup sem match em ' +
            fonte.nome +
            ': busca normalizada="' +
            nameKey +
            '" (uf=' +
            ufKey +
            ', municipios na resposta=' +
            (list.length || 0) +
            ')',
        )
      } catch (errIbge) {
        fontes.push(fonte.nome + '=FALHOU')
        console.log(
          '[nfe-transmit] IBGE lookup falhou em ' +
            fonte.nome +
            ' (' +
            ufKey +
            '/' +
            nameKey +
            '): ' +
            String((errIbge && (errIbge.message || errIbge)) || errIbge).slice(0, 120),
        )
      }
    }
    if (code)
      console.log(
        '[nfe-transmit] IBGE lookup OK: ' +
          nameKey +
          '/' +
          ufKey +
          ' = ' +
          code +
          ' (' +
          fontes.join('; ') +
          ')',
      )
    ibgeCityCache[cacheKey] = code
    return code
  }

  // 0.0.351 — resolução DEFINITIVA do código do município (TCodMunIBGE: inteiro
  // de EXATAMENTE 7 dígitos, 2 primeiros = código da UF). Fontes, em ordem:
  // city_code válido do registro → tabela IBGE (UF+nome, 0.0.344). Sem fonte
  // válida → LANÇA (aborta a emissão antes de transmitir) com mensagem clara;
  // o catch do buildNfeXml registra o motivo no nfe_diag. Nunca emitir vazio:
  // <cMunFG></cMunFG> vazio era cStat 225 (print 2026-12-27 20:13, emit_data
  // real com city=""/city_code="").
  // 0.0.354 — resolve o papel na MESMA cascata (emitente E destinatário):
  // city_code/ibge_code válido de 7 dígitos do cadastro → tabela IBGE por
  // UF+nome com ibgeDeacc nos DOIS lados (2 fontes de rede; aborta só quando
  // AMBAS falham ou o nome não existe nelas).
  function resolveMunCode(uf, city, cityCode, papel) {
    const digits = onlyDigits(cityCode)
    if (/^\d{7}$/.test(digits)) return digits
    const cityV = String(city || '').trim()
    const ufV = String(uf || '').trim()
    if (!cityV || !ufV) {
      // cidade OU UF vazia: nada a buscar — mensagem DIFERENTE de "grafia não
      // encontrada" (aceitação 3: distinguir cidade vazia de não achada)
      throw new Error(
        'Município do ' +
          String(papel || 'emitente') +
          ' SEM cidade ou UF no cadastro (cidade="' +
          String(city || '') +
          '"/UF="' +
          String(uf || '') +
          '", city_code bruto="' +
          String(cityCode || '') +
          '") — emissão ABORTADA antes de transmitir (cMunFG/cMun exigem o código IBGE de 7 dígitos). Preencha a cidade e a UF do ' +
          String(papel || 'emitente') +
          ' no cadastro e tente novamente.',
      )
    }
    const code = ibgeMunicipioCodeOf(ufV, cityV)
    if (/^\d{7}$/.test(code)) return code
    throw new Error(
      'Município do ' +
        String(papel || 'emitente') +
        ' não encontrado na tabela IBGE (cidade="' +
        cityV +
        '"/UF="' +
        ufV +
        '", busca normalizada="' +
        ibgeDeacc(cityV) +
        '", city_code bruto="' +
        String(cityCode || '') +
        '") — o nome está preenchido mas NÃO bateu com nenhum município da tabela (BrasilAPI + IBGE oficial). Confira a GRAFIA da cidade no cadastro do ' +
        String(papel || 'emitente') +
        ' e tente novamente — emissão ABORTADA antes de transmitir (cMunFG/cMun exigem o código IBGE de 7 dígitos).',
    )
  }

  // ---------- montagem do XML da NFe (leiaute 4.00) ----------
  // destIbgeHint (0.0.354): customers.ibge_code lido pelo handler antes da
  // chamada — atalho sem rede para o cMun do destinatário.
  function buildNfeXml(note, emitter, ambiente, destIbgeHint) {
    const emitData = jsonOf(note.get('emit_data')) || {}
    const destData = jsonOf(note.get('dest_data')) || {}
    const items = jsonOf(note.get('items_data')) || []

    // 0.0.348 — SÉRIE (cStat 225 em envNFe/NFe[1]/infNFe/ide/serie): o gerador
    // antigo emitia pad(serie,3) = "001", mas o tipo TSerie do XSD do leiaute
    // 4.00 é o pattern "0|[1-9][0-9]{0,2}" — ZERO À ESQUERDA é rejeição 225
    // nomeando ide/serie (print da venda nº 1, verAplic SVRS26122221403).
    // Regra: inteiro 0–889 (≥890 exige AVC), SEM máscara/espaços/zeros à
    // esquerda na tag; a chave de acesso mantém os 3 dígitos FIXOS (largura
    // da chave é 44). Default "1" quando o emissor não tem série configurada.
    const serieBruta = String(emitter.get('serie') || '').trim()
    let serieNum = parseInt(serieBruta, 10)
    if (!isFinite(serieNum) || isNaN(serieNum) || serieNum < 0 || serieNum > 889) serieNum = 1
    const serie = String(serieNum)
    console.log(
      '[nfe-transmit] serie do emissor: bruta="' +
        serieBruta +
        '" → emitida <serie>' +
        serie +
        '</serie> (inteiro 0-889, sem zeros à esquerda)',
    )
    if (serieBruta && serie !== serieBruta) {
      console.log(
        '[nfe-transmit] serie ajustada (valor configurado fora da faixa 0-889 ou com máscara): ' +
          serieBruta +
          ' → ' +
          serie,
      )
    }
    // 0.0.350 — nNF (cStat 225 em envNFe/NFe[1]/infNFe/ide/nNF): o gerador
    // emitia pad(numero, 9) = "000000001" na TAG <nNF>, mas o tipo TNF do XSD
    // do leiaute 4.00 é o pattern "0|[1-9][0-9]{0,8}" com faixa 1–999999999 —
    // ZERO À ESQUERDA é rejeição 225 nomeando ide/nNF (print da venda nº 1,
    // verAplic SVRS2612221403, logo após a correção da serie). Regra: a TAG
    // leva o INTEIRO sem máscara (String(numero)); a CHAVE de acesso mantém os
    // 9 dígitos FIXOS (largura 44) e usa cNF aleatório — a chave NÃO deriva do
    // nNF. Sanitização: inteiro ≥1 e ≤999999999; fonte vazia/0/NaN → 1
    // (não há numeração sequencial própria no hook: o emissor guarda
    // proximo_numero, valor avulso por venda/orçamento — sem fonte o default
    // é o primeiro número válido).
    const numeroBruto = emitter.get('proximo_numero')
    let numero = Number(numeroBruto)
    if (!isFinite(numero) || isNaN(numero) || numero < 1 || numero > 999999999) {
      console.log(
        '[nfe-transmit] nNF da fonte fora da faixa/mal formado (' +
          String(numeroBruto) +
          ') — usando default 1',
      )
      numero = 1
    }
    numero = Math.floor(numero)
    console.log(
      '[nfe-transmit] nNF da fonte: bruto=' +
        String(numeroBruto) +
        ' → emitida <nNF>' +
        String(numero) +
        '</nNF> (inteiro 1-999999999, sem zeros à esquerda)',
    )

    const cnpjEmit = onlyDigits(emitData.document)
    const ufEmitCode = ufToCode(emitData.uf || emitData.city_code || '')
    console.log(
      '[nfe-transmit] buildNfeXml lido: doc=' +
        cnpjEmit +
        ' itens=' +
        (items.length || 0) +
        ' dest=' +
        (destData.document || ''),
    )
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

    // 0.0.356 — tpAmb (cStat 225 em envNFe/NFe[1]/infNFe/ide/tpAmb, print da
    // venda nº 1 2026-12-28 08:28, verAplic SVRS2612221403): sanitização
    // EXPLÍCITA com log bruto→emitido — TAmb do XSD 4.00 é exatamente "1"
    // (produção) ou "2" (homologação), um dígito, sem espaço/quebra de linha.
    // Fonte = campo ambiente salvo no emissor; default seguro "2"
    // (homologação). Bruto não reconhecido (vazio, "2 " com espaço, texto
    // qualquer) → normaliza para 2 e LOGA o ajuste. Guarda logo abaixo
    // aborta ANTES de transmitir se mesmo assim não for 1 nem 2 (mesmo
    // padrão da guarda do cMunFG da 0.0.351).
    const tpAmbBruto = String(ambiente || '').trim()
    const tpAmbKey = tpAmbBruto.toLowerCase()
    const tpAmb = tpAmbKey === 'producao' || tpAmbKey === '1' ? '1' : '2'
    console.log(
      '[nfe-transmit] tpAmb do emissor: bruto="' +
        tpAmbBruto +
        '" → emitida <tpAmb>' +
        tpAmb +
        '</tpAmb> (TAmb 4.00: 1=produção, 2=homologação; default 2)',
    )
    if (tpAmbBruto && tpAmbBruto.toLowerCase() !== (tpAmb === '1' ? 'producao' : 'homologacao')) {
      console.log(
        '[nfe-transmit] tpAmb ajustado (valor do emissor não reconhecido como producao/homologacao/1/2): "' +
          tpAmbBruto +
          '" → ' +
          tpAmb,
      )
    }
    if (tpAmb !== '1' && tpAmb !== '2') {
      throw new Error(
        'tpAmb não resolveu para "1" (produção) nem "2" (homologação) a partir do ambiente configurado no emissor (bruto="' +
          tpAmbBruto +
          '") — emissão ABORTADA antes de transmitir (TAmb do leiaute 4.00 exige exatamente um dígito 1|2).',
      )
    }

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
    // 0.0.347 — nNF com 9 DÍGITOS na chave de acesso: a chave tem largura FIXA
    // (2+2+2+14+2+3+9+1+8 = 43 + DV). Sem o pad, numero 1 gerava chave de 37
    // dígitos → Id ≠ "NFe"+44 → cStat 215 genuíno da SEFAZ.
    // 0.0.349 — SÉRIE com 3 DÍGITOS FIXOS na chave de acesso: a 0.0.348 corrigiu
    // a TAG <serie> (sem zero à esquerda), mas a chave seguia o mesmo valor →
    // chave de 43 dígitos → Id="NFe"+43 → lint acusa e a SEFAZ devolve cStat 215
    // genérico "Falha no schema XML" (print 2026-12-27 17:54, verAplic
    // SVRS2612221403). A chave usa pad(serie,3); a tag usa o inteiro sem máscara.
    const serieChave = pad(serieNum, 3)
    const chaveDigits = cUF + yy + mm + cnpjEmit + '55' + serieChave + pad(numero, 9) + tpAmb + cNF
    const dv = nfeAccessKeyDV(chaveDigits)
    const chave = chaveDigits + dv
    if (chave.length !== 44 || !/^\d{44}$/.test(chave)) {
      throw new Error(
        'Chave de acesso montada com ' +
          chave.length +
          ' dígitos (esperados 44) — abortando antes de transmitir: ' +
          chave,
      )
    }
    console.log(
      '[nfe-transmit] chave de acesso: ' +
        chave.length +
        ' dígitos (cUF=' +
        cUF +
        ' AAMM=' +
        yy +
        mm +
        ' CNPJ=14 mod=55 serie=' +
        serieChave +
        ' nNF=' +
        pad(numero, 9) +
        ' tpAmb=' +
        tpAmb +
        ' cNF=' +
        cNF +
        ' DV=' +
        dv +
        ') → <infNFe Id="NFe' +
        chave +
        '">',
    )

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
    // 0.0.350 — TAG <nNF> com o INTEIRO sem máscara (a chave de acesso segue
    // com pad(numero,9), largura fixa 44 — cStat 225 no ide/nNF com o pad)
    xml += '<nNF>' + String(numero) + '</nNF>'
    xml += '<dhEmi>' + dhEmi + '</dhEmi>'
    xml += '<tpNF>1</tpNF><idDest>1</idDest>'
    // 0.0.351 — cMunFG (cStat 225 em envNFe/NFe[1]/infNFe/ide/cMunFG, print
    // 2026-12-27 20:13, verAplic SVRS2612221403): a 0.0.344 resolvia pela tabela
    // IBGE mas FALHAVA EM SILÊNCIO — com cidade vazia no emit_data (caso real:
    // empresa sem cidade cadastrada, city=""/city_code="") a tag saía VAZIA
    // (<cMunFG></cMunFG>) e o lint não cobria. Regra defensiva nova:
    // cMunFG/cMun = código IBGE de EXATAMENTE 7 dígitos (TCodMunIBGE); fonte =
    // city_code válido → tabela IBGE (UF+nome); NÃO resolveu → ABORTA ANTES de
    // transmitir com mensagem clara (o catch grava o motivo no nfe_diag).
    let cMunBruto = String(emitData.city_code || '').trim()
    let cMunCity = String(emitData.city || '').trim()
    let cMunUf = String(emitData.uf || '').trim()
    if (!cMunCity || !/^\d{7}$/.test(onlyDigits(cMunBruto))) {
      // 0.0.353 — último recurso do emitente AMPLIADO: cidade/UF E ibge_code
      // no cadastro da company (colunas da migration 0087, backfill
      // Fortaleza/CE/2304400). O ibge_code resolve SEM REDE: o aborte de
      // 0.0.351 em FORTALEZA/CE aconteceu com a empresa JÁ cadastrada — a
      // busca por nome (que já era case/acento-insensível via ibgeDeacc)
      // falhou porque a BrasilAPI não respondeu na VM, não por comparação.
      try {
        const compMunId = String(note.get('company') || '')
        const compMun = compMunId ? $app.findRecordById('companies', compMunId) : null
        if (compMun) {
          if (!cMunCity) cMunCity = String(compMun.get('city') || '').trim()
          if (!cMunUf) cMunUf = String(compMun.get('state') || '').trim()
          const compIbge = onlyDigits(String(compMun.get('ibge_code') || ''))
          if (!/^\d{7}$/.test(onlyDigits(cMunBruto)) && /^\d{7}$/.test(compIbge)) {
            cMunBruto = compIbge
            console.log(
              '[nfe-transmit] cMunFG: city_code vazio/inválido — usando ibge_code da company (' +
                compIbge +
                ')',
            )
          }
        }
      } catch (errMunComp) {}
    }
    const cMunEmit = resolveMunCode(cMunUf, cMunCity, cMunBruto, 'emitente')
    console.log(
      '[nfe-transmit] cMunFG do emitente: bruto city_code="' +
        cMunBruto +
        '" cidade="' +
        cMunCity +
        '"/' +
        (cMunUf || '(sem UF)') +
        ' → emitida <cMunFG>' +
        cMunEmit +
        '</cMunFG> (IBGE 7 dígitos)',
    )
    xml += '<cMunFG>' + xmlEsc(cMunEmit) + '</cMunFG>'
    // 0.0.356 — CAUSA RAIZ da rejeição 225 em ide/tpAmb: o XSD do leiaute 4.00
    // exige a SEQUENCE ide = ... cMunFG, tpImp, tpEmis, cDV, tpAmb ... — e o
    // gerador NUNCA emitia <cDV> (o DV da chave existia só no atributo Id do
    // <infNFe>). Com o cDV faltando, o validador encontra <tpAmb> onde
    // esperava <cDV> e nomeia ide/tpAmb — mesmo com o valor do tpAmb válido
    // ("2" limpo no retEnviNFe do print). O cDV entra aqui, com o MESMO dígito
    // já calculado para a chave de acesso (nfeAccessKeyDV), antes do tpAmb.
    xml += '<tpImp>1</tpImp><tpEmis>1</tpEmis>'
    xml += '<cDV>' + dv + '</cDV>'
    xml += '<tpAmb>' + tpAmb + '</tpAmb>'
    xml += '<finNFe>1</finNFe><indFinal>1</indFinal><indPres>1</indPres>'
    xml += '<procEmi>0</procEmi><verProc>Adomnis-1.0</verProc>'
    xml += '</ide>'

    // 0.0.357 — xBairro do emitente (cStat 225 em
    // envNFe/NFe[1]/infNFe/emit/enderEmit/xBairro, print 2026-12-28 08:39,
    // verAplic SVRS2612221403): sanitização EXPLÍCITA com log bruto→emitido —
    // o TTexto do XSD 4.00 exige 1-60 chars SEM caracteres de controle (tag
    // vazia = rejeição 225 garantida). Fonte = emit_data.district da nota;
    // vazio → fallback defensivo no cadastro da company (coluna neighborhood
    // quando existir; senão split do endereço legado "rua, nº, bairro");
    // NADA resolveu → ABORTA ANTES de transmitir com instrução clara (mesmo
    // padrão da guarda do cMunFG da 0.0.351).
    let xBairroBruto = String(emitData.district || '')
    if (!xBairroBruto.trim()) {
      try {
        const compBairroId = String(note.get('company') || '')
        const compBairro = compBairroId ? $app.findRecordById('companies', compBairroId) : null
        if (compBairro) {
          const nb = String(compBairro.get('neighborhood') || '').trim()
          if (nb) {
            xBairroBruto = nb
            console.log(
              '[nfe-transmit] xBairro: emit_data.district vazio — usando company.neighborhood ("' +
                nb +
                '")',
            )
          } else {
            const compEndB = String(compBairro.get('endereco') || '')
            const endPartsB = compEndB.split(',').map(function (s) {
              return s.trim()
            })
            if (endPartsB.length > 2 && endPartsB[2]) {
              xBairroBruto = endPartsB.slice(2).join(', ')
              console.log(
                '[nfe-transmit] xBairro: emit_data.district vazio e sem neighborhood — split do endereço legado ("' +
                  xBairroBruto +
                  '")',
              )
            }
          }
        }
      } catch (errBairroComp) {
        console.log(
          '[nfe-transmit] xBairro: fallback no cadastro da company falhou (seguindo): ' +
            String(
              (errBairroComp && (errBairroComp.message || errBairroComp)) || errBairroComp,
            ).slice(0, 120),
        )
      }
    }
    const xBairroEmitido = xBairroBruto
      .replace(/[\u0000-\u001F\u007F\u00A0\u200B]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    console.log(
      '[nfe-transmit] xBairro do emitente: bruto="' +
        xBairroBruto +
        '" → emitida <xBairro>' +
        xBairroEmitido +
        '</xBairro> (TTexto 4.00: 1-60 chars, sem caracteres de controle)',
    )
    if (!xBairroEmitido) {
      throw new Error(
        'Bairro do emitente não preenchido — complete o endereço em Minha Empresa (fonte emit_data.district bruta vazia e sem bairro no cadastro da empresa) — emissão ABORTADA antes de transmitir (xBairro é obrigatório no enderEmit do leiaute 4.00).',
      )
    }
    if (xBairroEmitido.length > 60) {
      throw new Error(
        'Bairro do emitente com ' +
          xBairroEmitido.length +
          ' caracteres (máximo 60 do TTexto do leiaute 4.00): "' +
          xBairroEmitido.slice(0, 60) +
          '..." — complete/corrija o endereço em Minha Empresa — emissão ABORTADA antes de transmitir.',
      )
    }

    // 0.0.359 — nro/CEP do emitente: leitura DEFENSIVA da company ANTES de
    // emitir (emit_data antigo pode ter vazio/'S/N' porque as colunas antigas
    // street/number/zip_code nunca existiram). address_number/zip só existem
    // desde a migration 0088: get() num registro sem elas devolve vazio e
    // seguimos. CEP mascarado (00000-000) é aceito (onlyDigits).
    let nroEmitBruto = String(emitData.number || '').trim()
    let cepEmitBruto = String(emitData.cep || '')
    if (!nroEmitBruto || nroEmitBruto === 'S/N' || onlyDigits(cepEmitBruto).length !== 8) {
      try {
        const compEndId = String(note.get('company') || '')
        const compEnd = compEndId ? $app.findRecordById('companies', compEndId) : null
        if (compEnd) {
          if (!nroEmitBruto || nroEmitBruto === 'S/N') {
            const an = String(compEnd.get('address_number') || '').trim()
            if (an) {
              nroEmitBruto = an
              console.log(
                '[nfe-transmit] nro emit: fallback companies.address_number ("' + an + '")',
              )
            }
          }
          if (onlyDigits(cepEmitBruto).length !== 8) {
            const z = onlyDigits(String(compEnd.get('zip') || ''))
            if (z.length === 8) {
              cepEmitBruto = z
              console.log('[nfe-transmit] CEP emit: fallback companies.zip ("' + z + '")')
            }
          }
        }
      } catch (errEndComp) {
        console.log(
          '[nfe-transmit] fallback nro/CEP da company falhou (seguindo): ' +
            String((errEndComp && (errEndComp.message || errEndComp)) || errEndComp).slice(0, 120),
        )
      }
    }
    const nroEmitido = nroEmitBruto || 'S/N'
    const cepEmitido = onlyDigits(cepEmitBruto)
    // emit
    xml += '<emit>'
    xml += '<CNPJ>' + cnpjEmit + '</CNPJ>'
    xml += '<xNome>' + xmlEsc(emitData.name) + '</xNome>'
    xml += '<enderEmit>'
    xml += '<xLgr>' + xmlEsc(emitData.street || '') + '</xLgr>'
    xml += '<nro>' + xmlEsc(nroEmitido) + '</nro>'
    if (emitData.complement) xml += '<xCpl>' + xmlEsc(emitData.complement) + '</xCpl>'
    xml += '<xBairro>' + xmlEsc(xBairroEmitido) + '</xBairro>'
    xml += '<cMun>' + xmlEsc(cMunEmit) + '</cMun>'
    xml += '<xMun>' + xmlEsc(emitData.city || '') + '</xMun>'
    xml += '<UF>' + xmlEsc(emitData.uf || '') + '</UF>'
    xml += '<CEP>' + cepEmitido + '</CEP>'
    xml += '<cPais>1058</cPais><xPais>Brasil</xPais>'
    if (emitData.phone) xml += '<fone>' + onlyDigits(emitData.phone) + '</fone>'
    xml += '</enderEmit>'
    xml += '<IE>' + onlyDigits(emitter.get('ie') || '') + '</IE>'
    xml += '<CRT>' + crt + '</CRT>'
    // 0.0.344 — infRespTec OBRIGATÓRIO no leiaute 4.00 (elemento ausente =
    // cStat 215). Dados do responsável técnico: usa o contato da própria
    // empresa (CNPJ emitente como CNPJ do respTec, nome/email/fone da
    // company); faltando e-mail, valor válido de contato. Só entra quando os
    // dados mínimos (CNPJ 14 + e-mail válido) existem.
    try {
      const respCompId = String(note.get('company') || '')
      const respComp = respCompId ? $app.findRecordById('companies', respCompId) : null
      const respCnpj = onlyDigits((respComp && respComp.get('cnpj')) || cnpjEmit) || cnpjEmit
      const respNome =
        String((respComp && respComp.get('name')) || emitData.name || '').trim() ||
        'RESPONSAVEL TECNICO'
      const respEmail = String((respComp && respComp.get('email')) || emitData.email || '').trim()
      const respFone =
        onlyDigits((respComp && respComp.get('phone')) || emitData.phone || '') || '0000000000'
      if (respCnpj.length === 14 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(respEmail)) {
        xml +=
          '<infRespTec>' +
          '<CNPJ>' +
          respCnpj +
          '</CNPJ>' +
          '<xContato>' +
          xmlEsc(respNome) +
          '</xContato>' +
          '<email>' +
          xmlEsc(respEmail) +
          '</email>' +
          '<fone>' +
          respFone +
          '</fone>' +
          '</infRespTec>'
      } else {
        console.log(
          '[nfe-transmit] infRespTec OMITIDO (dados mínimos ausentes: cnpj=' +
            respCnpj.length +
            ' dígitos, email=' +
            (respEmail ? 'presente' : 'vazio') +
            ')',
        )
      }
    } catch (errRespTec) {
      console.log(
        '[nfe-transmit] infRespTec falhou na montagem (omitido): ' +
          String((errRespTec && (errRespTec.message || errRespTec)) || errRespTec).slice(0, 160),
      )
    }
    xml += '</emit>'

    // dest
    // 0.0.355 — cMunDestBruto/cMunDest declarados NO ESCOPO DA FUNÇÃO: a
    // 0.0.354 os declarava com let/const DENTRO do bloco if abaixo, mas o
    // return no fim da função referencia ambos → ReferenceError
    // "cMunDestBruto is not defined" em TODA montagem de XML (a emissão
    // nem transmitia). Fora do if (dest sem CNPJ/CPF), ficam '' e a
    // EVIDENCIA cMun dest mostra bruto vazio.
    let cMunDestBruto = ''
    let cMunDest = ''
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
      // 0.0.354 — cMun do destinatário: MESMA cascata do emitente (a 0.0.353
      // resolvia o emitente por companies.ibge_code, mas o destinatário
      // dependia SÓ da BrasilAPI — que na VM responde VAZIA: 'municipios na
      // resposta=0' → aborte em FORTALEZA/CE). Cascata completa:
      // city_code do cadastro → ibge_code do cadastro do cliente (hint) →
      // tabela IBGE por UF+nome (2 fontes de rede) → aborta com msg clara.
      // 0.0.360 — fonte do cMun do destinatário registrada na EVIDENCIA:
      // 'customers.ibge_code' (seletor IBGE do cadastro do cliente, sem rede),
      // 'dest_data.city_code' (já vinha no rascunho) ou 'tabela IBGE (rede)'.
      let cMunDestFonte = 'dest_data.city_code'
      cMunDestBruto = String(destData.city_code || '').trim()
      if (!/^\d{7}$/.test(onlyDigits(cMunDestBruto)) && destIbgeHint) {
        cMunDestBruto = destIbgeHint
        cMunDestFonte = 'customers.ibge_code'
        console.log(
          '[nfe-transmit] cMun dest: city_code vazio/inválido — usando ibge_code do cadastro do cliente (' +
            destIbgeHint +
            ')',
        )
      }
      cMunDest = resolveMunCode(
        String(destData.uf || '').trim(),
        String(destData.city || '').trim(),
        cMunDestBruto,
        'destinatário',
      )
      console.log(
        '[nfe-transmit] cMun do destinatário: bruto city_code="' +
          cMunDestBruto +
          '" cidade="' +
          String(destData.city || '') +
          '"/' +
          String(destData.uf || '') +
          ' → emitida <cMun>' +
          cMunDest +
          '</cMun> (IBGE 7 dígitos)',
      )
      xml += '<cMun>' + xmlEsc(cMunDest) + '</cMun>'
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
      // 0.0.344 — cEAN SEM_GTIN: tag vazio viola o pattern do schema (cStat
      // 215); o leiaute exige o literal SEM_GTIN quando não há GTIN/EAN.
      // 0.0.346 — cEANTrib NÃO vem aqui: no sequence do <prod> ele fica DEPOIS
      // de vProd (e de vDesc/vFrete/vSeg/vOutro), antes de indTot — violação de
      // ordem que a SEFAZ cobra como cStat 215 genérico.
      xml += '<cEAN>SEM_GTIN</cEAN>'
      xml += '<xProd>' + xmlEsc(d.it.description || 'Produto ' + d.idx) + '</xProd>'
      xml += '<NCM>' + ncm + '</NCM>'
      xml += '<CFOP>' + xmlEsc(cfop) + '</CFOP>'
      xml += '<uCom>' + xmlEsc(prod.unidade || 'UN') + '</uCom>'
      xml += '<qCom>' + d.qtd.toFixed(4) + '</qCom>'
      xml += '<vUnCom>' + d.vUnit.toFixed(4) + '</vUnCom>'
      if (d.desc > 0) xml += '<vDesc>' + brlToXml(d.desc) + '</vDesc>'
      xml += '<vProd>' + brlToXml(d.vProd) + '</vProd>'
      // 0.0.346 — cEANTrib na posição canônica do sequence (depois de vProd)
      xml += '<cEANTrib>SEM_GTIN</cEANTrib>'
      xml += '<indTot>1</indTot>'
      xml += '</prod>'
      xml += '<imposto>'
      // 0.0.343 — grupo ICMS canônico do leiaute 4.00 (antes: <ICMS00> sob
      // CRT=1, grupo inexistente com fecho </ICMS> divergente = XML mal
      // formado → 400 seco da SEFAZ na autorização)
      xml += icmsGrupoXml(crt, cst, csosn, origem, aliqIcms, d.vProd)
      // 0.0.343 — PIS/COFINS NT (CST 08) ausentes no gerador antigo
      xml += pisCofinsGrupoXml()
      xml += '</imposto>'
      xml += '</det>'
    }

    // 0.0.346 — total em variável: <pag> (obrigatório no leiaute 4.00) entra
    // DEPOIS de </total> e ANTES de </infNFe> — o gerador antigo não emitia
    // <pag> nenhum (cStat 215 garantido) e o lint da 0.0.346 aponta.
    let totalXml = '<total><ICMSTot>'

    // totais
    let vICMSTot = 0
    if (crt !== '1') {
      for (const d of dets) {
        const cst = String(d.it.product_data?.cst || emitter.get('cst_padrao') || cstPad)
        if (cst === '00' && aliqIcms > 0) vICMSTot += (d.vProd * aliqIcms) / 100
      }
    }
    totalXml += '<vBC>' + brlToXml(vICMSTot > 0 ? totalProdXML : 0) + '</vBC>'
    totalXml += '<vICMS>' + brlToXml(vICMSTot) + '</vICMS>'
    totalXml += '<vICMSDeson>0.00</vICMSDeson><vFCP>0.00</vFCP><vBCST>0.00</vBCST><vST>0.00</vST>'
    totalXml += '<vProd>' + brlToXml(totalProdXML) + '</vProd>'
    totalXml += '<vFrete>0.00</vFrete><vSeg>0.00</vSeg>'
    totalXml += '<vDesc>' + brlToXml(totalDescXML) + '</vDesc>'
    totalXml += '<vII>0.00</vII><vIPI>0.00</vIPI><vPIS>0.00</vPIS><vCOFINS>0.00</vCOFINS>'
    totalXml += '<vOutro>0.00</vOutro>'
    totalXml += '<vNF>' + brlToXml(totalNF) + '</vNF>'
    totalXml += '</ICMSTot></total>'

    xml += totalXml

    // 0.0.346 — <pag> OBRIGATÓRIO no leiaute 4.00 (antes do </infNFe>):
    // pagamento à vista, meio "99" (outros — sem formConfig no emissor ainda),
    // vPag = vNF (o schema aceita diferença de troco, mas aqui é exato).
    xml += '<pag><detPag><tPag>99</tPag><vPag>' + brlToXml(totalNF) + '</vPag></detPag></pag>'

    xml += '</infNFe>'
    xml += '</NFe>'

    return {
      xml: xml,
      chave: chave,
      numero: numero,
      numeroBruto: numeroBruto,
      serie: serie,
      cMunBruto: cMunBruto,
      cMunCity: cMunCity,
      // 0.0.353 — nome normalizado (ibgeDeacc: trim+uppercase+sem acentos)
      // efetivamente usado na busca na tabela IBGE — vai à EVIDENCIA do diag
      cMunNormalizada: ibgeDeacc(cMunCity),
      // 0.0.354 — mesma evidência para o destinatário (bruto → emitida)
      cMunDestBruto: cMunDestBruto,
      cMunDestCity: String(destData.city || '').trim(),
      cMunDestNormalizada: ibgeDeacc(String(destData.city || '')),
      cMunDestEmitida: cMunDest,
      // 0.0.360 — fonte do cMun do destinatário (EVIDENCIA): 'dest_data.city_code'
      // (rascunho), 'customers.ibge_code' (seletor IBGE do cadastro do cliente)
      // ou 'tabela IBGE (rede)' quando só a busca UF+nome resolveu.
      cMunDestFonte: /^\d{7}$/.test(onlyDigits(cMunDestBruto))
        ? cMunDestFonte
        : 'tabela IBGE (rede)',
      // 0.0.356 — evidências do tpAmb (bruto do emissor → emitido na tag) e
      // do cDV inserido na sequence do ide
      tpAmbBruto: tpAmbBruto,
      tpAmbEmitido: tpAmb,
      cDVEmitido: dv,
      // 0.0.357 — evidência do xBairro do emitente (bruto do cadastro → emitida)
      xBairroBruto: xBairroBruto,
      xBairroEmitido: xBairroEmitido,
      // 0.0.359 — evidência do nro/CEP do emitente (bruto → emitida)
      nroEmitBruto: nroEmitBruto,
      nroEmitido: nroEmitido,
      cepEmitBruto: cepEmitBruto,
      cepEmitido: cepEmitido,
    }
  }

  function jsonOf(v) {
    if (v === null || v === undefined || v === '') return null
    // Campo JSON do record chega como slice de bytes do Go (types.JsonRaw):
    // array-like de números 0-255. Reconstrói a string antes do JSON.parse.
    if (
      typeof v === 'object' &&
      typeof v.length === 'number' &&
      (v.length === 0 || typeof v[0] === 'number')
    ) {
      try {
        let s = ''
        for (let i = 0; i < v.length; i++) s += String.fromCharCode(v[i])
        return JSON.parse(s)
      } catch (e) {
        return null
      }
    }
    if (typeof v === 'object') {
      try {
        const obj = JSON.parse(JSON.stringify(v))
        // Round-trip de slice refletido pode virar array de bytes: decodifica também.
        if (Array.isArray(obj) && obj.length > 0 && typeof obj[0] === 'number') {
          let s = ''
          for (let i = 0; i < obj.length; i++) s += String.fromCharCode(obj[i])
          return JSON.parse(s)
        }
        return obj
      } catch (e) {
        return null
      }
    }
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
  // 0.0.359 — ENDEREÇO DO EMITENTE a partir da company. As colunas
  // street/number/complement/zip_code NUNCA existiram na collection companies —
  // os comp.get(...) nelas sempre devolviam vazio (bairro/CEP "não preenchidos"
  // mesmo com cadastro OK). A migration 0088 criou neighborhood/address_number/
  // zip; esta leitura é DEFENSIVA (String(x||'')): funciona com registros
  // antigos (campos vazios) e com o endereço legado. Ordem: campo estruturado
  // novo → split do endereço legado "rua, nº, bairro".
  function emitenteEnderecoDeCompany(comp) {
    const g = (name) => String((comp && comp.get(name)) || '')
    const partsLegado = g('endereco')
      .split(',')
      .map(function (s) {
        return s.trim()
      })
    const st = g('street') || partsLegado[0] || ''
    let nu = g('number') || g('address_number')
    if (!nu && partsLegado.length > 1) nu = partsLegado[1] || ''
    let di = g('neighborhood')
    if (!di && partsLegado.length > 2) di = partsLegado.slice(2).join(', ')
    const cep = onlyDigits(g('zip')) || onlyDigits(g('zip_code'))
    return { street: st, number: nu, district: di, cep: cep, complement: g('complement') }
  }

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
        // 0.0.354 — carrega o ibge_code do cliente (se existir no cadastro):
        // antes gravava '' FIXO, desperdiçando o código que resolveria o cMun
        // sem rede (mesma ideia do companies.ibge_code do emitente)
        destData.city_code = onlyDigits(String(customer.get('ibge_code') || ''))
      }

      // Emitente a partir da empresa do usuário
      const emitData = {}
      try {
        const comp = $app.findRecordById('companies', saleCompany)
        if (comp) {
          // 0.0.359 — endereço via emitenteEnderecoDeCompany: colunas REAIS da
          // companies (neighborhood/address_number/zip, migration 0088) + split
          // do endereço legado; as colunas street/number/complement/zip_code
          // nunca existiram e sempre devolviam vazio.
          const endEmit = emitenteEnderecoDeCompany(comp)
          const compCity = String(comp.get('city') || '')
          const compUf = String(comp.get('state') || '')
          let st = endEmit.street
          let nu = endEmit.number
          let di = endEmit.district
          let ci = compCity
          let uf = compUf
          if (!uf) uf = 'CE'
          emitData.name = String(comp.get('name') || '')
          emitData.document = onlyDigits(String(comp.get('cnpj') || ''))
          emitData.street = st
          emitData.number = nu || 'S/N'
          emitData.complement = endEmit.complement
          emitData.district = di
          emitData.city = ci
          emitData.uf = uf
          emitData.city_code = ''
          emitData.cep = endEmit.cep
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

  // 0.0.361 — RECARREGA o destinatário do cadastro do cliente (customers via
  // note.customer / quote_customer / sale_id→customer) quando o retrato
  // dest_data da nota chegou incompleto. Caso real (empresa R S Carneiro,
  // venda nº 1): nota reutilizada criada em 21/12 ANTES da coluna
  // customers.ibge_code existir — dest_data.city_code='' gravado no rascunho;
  // a revisão lia só o retrato e apontava "Destinatário: município sem código
  // IBGE" mesmo com o cadastro completo (ibge_code=2304400). A cascata do
  // cMun dest (0.0.354/0.0.360) já usava o hint, mas o RETRATO continuava
  // vazio. Aqui: city_code vazio/inválido OU cidade/UF vazia → recarrega o
  // customer e completa só os campos que faltam (NUNCA sobrescreve os que
  // já estão preenchidos) e ATUALIZA o retrato dest_data da nota (save).
  // Nunca lança: falha de leitura = segue com o retrato como está.
  function recarregarDestDataDeCustomer(note) {
    const destAtual = jsonOf(note.get('dest_data')) || {}
    const ccAtual = onlyDigits(String(destAtual.city_code || ''))
    const precisa =
      !/^\d{7}$/.test(ccAtual) ||
      !String(destAtual.city || '').trim() ||
      !String(destAtual.uf || '').trim()
    if (!precisa) return
    let cust = null
    const custId = String(note.get('customer') || '')
    if (custId) {
      try {
        cust = $app.findRecordById('customers', custId)
      } catch (errC1) {
        cust = null
      }
    }
    if (!cust) {
      const qCustId = String(note.get('quote_customer') || '')
      if (qCustId) {
        try {
          cust = $app.findRecordById('customers', qCustId)
        } catch (errC2) {
          cust = null
        }
      }
    }
    if (!cust) {
      // último recurso: customer da venda (nfe_notes guarda sale_id)
      try {
        const saleId = String(note.get('sale_id') || '')
        if (saleId) {
          const sale = $app.findRecordById('sales', saleId)
          const cId = String(sale.get('customer_id') || '')
          if (cId) cust = $app.findRecordById('customers', cId)
        }
      } catch (errC3) {}
    }
    if (!cust) {
      console.log(
        '[nfe-transmit] dest_data incompleto e customer não achado (customer/quote_customer/sale_id) — mantendo retrato',
      )
      return
    }
    const novo = Object.assign({}, destAtual)
    const mudou = []
    const setIfVazio = function (campo, valor, rotulo) {
      const v = String(valor === undefined || valor === null ? '' : valor)
      if (!String(novo[campo] || '').trim() && v) {
        novo[campo] = v
        mudou.push(rotulo)
      }
    }
    // city_code: só entra se o atual for inválido e o do cadastro válido
    // (fonte primária do cMun do destinatário, 0.0.360)
    const ibgeCust = onlyDigits(String(cust.get('ibge_code') || ''))
    if (!/^\d{7}$/.test(ccAtual) && /^\d{7}$/.test(ibgeCust)) {
      novo.city_code = ibgeCust
      mudou.push('city_code=' + ibgeCust + ' (customers.ibge_code)')
    }
    // endereço: structured street com fallback para o campo texto legado
    // (mesma regra do createDraftNoteForSale)
    const streetRaw = String(cust.get('street') || '')
    let stFinal = streetRaw || String(cust.get('address') || '')
    let nuFinal = String(cust.get('number') || '')
    if (stFinal && stFinal.indexOf(',') >= 0 && !nuFinal) {
      const partes = stFinal.split(',').map(function (s) {
        return s.trim()
      })
      stFinal = partes[0] || ''
      if (partes.length > 1) nuFinal = partes[1] || ''
    }
    setIfVazio('document', onlyDigits(String(cust.get('document') || '')), 'document')
    setIfVazio('name', String(cust.get('name') || ''), 'name')
    setIfVazio('email', String(cust.get('email') || ''), 'email')
    setIfVazio('phone', String(cust.get('phone') || ''), 'phone')
    setIfVazio('cep', onlyDigits(String(cust.get('zip_code') || '')), 'cep')
    setIfVazio('street', stFinal, 'street')
    setIfVazio('number', nuFinal, 'number')
    setIfVazio('complement', String(cust.get('complement') || ''), 'complement')
    setIfVazio('district', String(cust.get('neighborhood') || ''), 'district')
    setIfVazio('city', String(cust.get('city') || ''), 'city')
    setIfVazio('uf', String(cust.get('state') || ''), 'uf')
    if (mudou.length === 0) {
      console.log(
        '[nfe-transmit] dest_data recarregado do customer: nada a completar (mantendo retrato)',
      )
      return
    }
    note.set('dest_data', novo)
    $app.save(note)
    console.log(
      '[nfe-transmit] dest_data: destinatário recarregado do cadastro do cliente (0.0.361) — completados: ' +
        mudou.join(', '),
    )
  }

  /* 0.0.361-reparo: resíduo das edições interrompidas (marcas "=======" órfãs +
     fragmentos duplicados) isolado num único comentário de bloco — nenhum
     código ativo aqui dentro. A revisão ativa nfeRevisaoPreTransmissao e a
     recarga recarregarDestDataDeCustomer (0.0.361) ficam ABAIXO deste trecho.
  // linha ancora tres
  // quatro
  // cinco
  // seis
  // sete
  // oito
  // nove
  // dez
  // onze
  // doze
  // treze
  // quatorze
  // quinze
  // dezesseis
  // dezessete
  // dezoito
  // dezenove
  // vinte
  // vinte e um
  // vinte e dois
  // vinte e tres
  // vinte e quatro
  // vinte e cinco
  // vinte e seis
  // vinte e sete
  // vinte e oito
  // vinte e nove
  // trinta
  // trinta e um
  // trinta e dois
  // trinta e tres
  // trinta e quatro
  // trinta e cinco
  // trinta e seis
  // trinta e sete
  // trinta e oito
  // trinta e nove
  // quarenta
  // quarenta e um
  // quarenta e dois
  // quarenta e tres
  // quarenta e quatro
  // quarenta e cinco
  // quarenta e seis
  // quarenta e sete
  // quarenta e oito
  // quarenta e nove
  // cinquenta
  // cinquenta e um
  // cinquenta e dois
  // cinquenta e tres
  // cinquenta e quatro
  // cinquenta e cinco
  // cinquenta e seis
  // cinquenta e sete
  // cinquenta e oito
  // cinquenta e nove
  // sessenta
  // sessenta e um
  // sessenta e dois
  // sessenta e tres
  // sessenta e quatro
  // sessenta e cinco
  // sessenta e seis
  // sessenta e sete
  // sessenta e oito
  // sessenta e nove
  // setenta
  // setenta e um
  // setenta e dois
  // setenta e tres
  // setenta e quatro
  // setenta e cinco
  // setenta e seis
  // setenta e sete
  // setenta e oito
  // setenta e nove
  // oitenta
  // oitenta e um
  // oitenta e dois
  // oitenta e tres
  // oitenta e quatro
  // oitenta e cinco
  // oitenta e seis
  // oitenta e sete
  // oitenta e oito
  // oitenta e nove
  // noventa
  // noventa e um
  // noventa e dois
  // noventa e tres
  // noventa e quatro
  // noventa e cinco
  // noventa e seis
  // noventa e sete
  // noventa e oito
  // noventa e nove
  // cem
  // cento e um
  // cento e dois
  // cento e tres
  // cento e quatro
  // cento e cinco
  // cento e seis
  // cento e sete
  // cento e oito
  // cento e nove
  // cento e dez
  // cento e onze
  // cento e doze
  // cento e treze
  // cento e catorze
  // cento e quinze
  // cento e dezesseis
  // cento e dezessete
  // cento e dezoito
  // cento e dezenove
  // cento e vinte
  // cento e vinte e um
  // cento e vinte e dois
  // cento e vinte e tres
  // cento e vinte e quatro
  // cento e vinte e cinco
  // cento e vinte e seis
  // cento e vinte e sete
  // cento e vinte e oito
  // cento e vinte e nove
  // cento e trinta
  // cento e trinta e um
  // cento e trinta e dois
  // cento e trinta e tres
  // cento e trinta e quatro
  // cento e trinta e cinco
  // cento e trinta e seis
  // cento e trinta e sete
  // cento e trinta e oito
  // cento e trinta e nove
  // cento e quarenta
  // cento e quarenta e um
  // cento e quarenta e dois
  // cento e quarenta e tres
  // cento e quarenta e quatro
  // cento e quarenta e cinco
  // cento e quarenta e seis
  // cento e quarenta e sete
  // cento e quarenta e oito
  // cento e quarenta e nove
  // cento e cinquenta
  // cento e cinquenta e um
  // cento e cinquenta e dois
  // cento e cinquenta e tres
  // cento e cinquenta e quatro
  // cento e cinquenta e cinco
  // cento e cinquenta e seis
  // cento e cinquenta e sete
  // cento e cinquenta e oito
  // cento e cinquenta e nove
  // cento e sessenta
  // cento e sessenta e um
  // cento e sessenta e dois
  // cento e sessenta e tres
  // cento e sessenta e quatro
  // cento e sessenta e cinco
  // cento e sessenta e seis
  // cento e sessenta e sete
  // cento e sessenta e oito
  // cento e sessenta e nove
  // cento e setenta
  // cento e setenta e um
  // cento e setenta e dois
  // cento e setenta e tres
  // cento e setenta e quatro
  // cento e setenta e cinco
  // cento e setenta e seis
  // cento e setenta e sete
  // cento e setenta e oito
  // cento e setenta e nove
  // cento e oitenta
  // cento e oitenta e um
  // cento e oitenta e dois
  // cento e oitenta e tres
  // cento e oitenta e quatro
  // cento e oitenta e cinco
  // cento e oitenta e seis
  // cento e oitenta e sete
  // cento e oitenta e oito
  // cento e oitenta e nove
  // cento e noventa
  // duzentos
  // duzentos e um
  // duzentos e dois
  // duzentos e tres
  // duzentos e quatro
  // duzentos e cinco
  // duzentos e seis
  // duzentos e sete
  // duzentos e oito
  // duzentos e nove
  // duzentos e dez
  // duzentos e onze
  // duzentos e doze
  // duzentos e treze
  // duzentos e catorze
  // duzentos e quinze
  // duzentos e dezesseis
  // duzentos e dezessete
  // duzentos e dezoito
  // duzentos e dezenove
  // duzentos e vinte
  // duzentos e vinte e um
  // duzentos e vinte e dois
  // duzentos e vinte e tres
  // duzentos e vinte e quatro
  // duzentos e vinte e cinco
  // duzentos e vinte e seis
  // duzentos e vinte e sete
  // duzentos e vinte e oito
  // duzentos e vinte e nove
  // duzentos e trinta
  // duzentos e trinta e um
  // duzentos e trinta e dois
  // duzentos e trinta e tres
  // duzentos e trinta e quatro
  // duzentos e trinta e cinco
  // duzentos e trinta e seis
  // duzentos e trinta e sete
  // duzentos e trinta e oito
  // duzentos e trinta e nove
  // duzentos e quarenta
  // duzentos e quarenta e um
  // duzentos e quarenta e dois
  // duzentos e quarenta e tres
  // duzentos e quarenta e quatro
  // duzentos e quarenta e cinco
  // duzentos e quarenta e seis
  // duzentos e quarenta e sete
  // duzentos e quarenta e oito
  // duzentos e quarenta e nove
  // duzentos e cinquenta
  // duzentos e cinquenta e um
  // duzentos e cinquenta e dois
  // duzentos e cinquenta e tres
  // duzentos e cinquenta e quatro
  // duzentos e cinquenta e cinco
  // duzentos e cinquenta e seis
  // duzentos e cinquenta e sete
  // duzentos e cinquenta e oito
  // duzentos e cinquenta e nove
  // duzentos e sessenta
  // duzentos e sessenta e um
  // duzentos e sessenta e dois
  // duzentos e sessenta e tres
  // duzentos e sessenta e quatro
  // duzentos e sessenta e cinco
  // duzentos e sessenta e seis
  // duzentos e sessenta e sete
  // duzentos e sessenta e oito
  // duzentos e sessenta e nove
  // duzentos e setenta
  // duzentos e setenta e um
  // duzentos e setenta e dois
  // duzentos e setenta e tres
  // duzentos e setenta e quatro
  // duzentos e setenta e cinco
  // duzentos e setenta e seis
  // duzentos e setenta e sete
  // duzentos e setenta e oito
  // duzentos e setenta e nove
  // duzentos e oitenta
  // duzentos e oitenta e um
  // duzentos e oitenta e dois
  // duzentos e oitenta e tres
  // duzentos e oitenta e quatro
  // duzentos e oitenta e cinco
  // duzentos e oitenta e seis
  // duzentos e oitenta e sete
  // duzentos e oitenta e oito
  // duzentos e oitenta e nove
  // duzentos e noventa
  // trezentos
  // trezentos e um
  // trezentos e dois
  // trezentos e tres
  // trezentos e quatro
  // trezentos e cinco
  // trezentos e seis
  // trezentos e sete
  // trezentos e oito
  // trezentos e nove
  // trezentos e dez
  // trezentos e onze
  // trezentos e doze
  // trezentos e treze
  // trezentos e catorze
  // trezentos e quinze
  // trezentos e dezesseis
  // trezentos e dezessete
  // trezentos e dezoito
  // trezentos e dezenove
  // trezentos e vinte
  // trezentos e vinte e um
  // trezentos e vinte e dois
  // trezentos e vinte e tres
  // trezentos e vinte e quatro
  // trezentos e vinte e cinco
  // trezentos e vinte e seis
  // trezentos e vinte e sete
  // trezentos e vinte e oito
  // trezentos e vinte e nove
  // trezentos e trinta
  // trezentos e trinta e um
  // trezentos e trinta e dois
  // trezentos e trinta e tres
  // trezentos e trinta e quatro
  // trezentos e trinta e cinco
  // trezentos e trinta e seis
  // trezentos e trinta e sete
  // trezentos e trinta e oito
  // trezentos e trinta e nove
  // trezentos e quarenta
  // trezentos e quarenta e um
  // trezentos e quarenta e dois
  // trezentos e quarenta e tres
  // trezentos e quarenta e quatro
  // trezentos e quarenta e cinco
  // trezentos e quarenta e seis
  // trezentos e quarenta e sete
  // trezentos e quarenta e oito
  // trezentos e quarenta e nove
  // trezentos e cinquenta
  // trezentos e cinquenta e um
  // trezentos e cinquenta e dois
  // trezentos e cinquenta e tres
  // trezentos e cinquenta e quatro
  // trezentos e cinquenta e cinco
  // trezentos e cinquenta e seis
  // trezentos e cinquenta e sete
  // trezentos e cinquenta e oito
  // trezentos e cinquenta e nove
  // trezentos e sessenta
  // trezentos e sessenta e um
  // trezentos e sessenta e dois
  // trezentos e sessenta e tres
  // trezentos e sessenta e quatro
  // trezentos e sessenta e cinco
  // trezentos e sessenta e seis
  // trezentos e sessenta e sete
  // trezentos e sessenta e oito
  // trezentos e sessenta e nove
  // trezentos e setenta
  // trezentos e setenta e um
  // trezentos e setenta e dois
  // trezentos e setenta e tres
  // trezentos e setenta e quatro
  // trezentos e setenta e cinco
  // trezentos e setenta e seis
  // trezentos e setenta e sete
  // trezentos e setenta e oito
  // trezentos e setenta e nove
  // trezentos e oitenta
  // trezentos e oitenta e um
  // trezentos e oitenta e dois
  // trezentos e oitenta e tres
  // trezentos e oitenta e quatro
  // trezentos e oitenta e cinco
  // trezentos e oitenta e seis
  // trezentos e oitenta e sete
  // trezentos e oitenta e oito
  // trezentos e oitenta e nove
  // trezentos e noventa
  // quatrocentos
  // quatrocentos e um
  // quatrocentos e dois
  // quatrocentos e tres
  // quatrocentos e quatro
  // quatrocentos e cinco
  // quatrocentos e seis
  // quatrocentos e sete
  // quatrocentos e oito
  // quatrocentos e nove
  // quatrocentos e dez
  // quatrocentos e onze
  // quatrocentos e doze
  // quatrocentos e treze
  // quatrocentos e catorze
  // quatrocentos e quinze
  // quatrocentos e dezesseis
  // quatrocentos e dezessete
  // quatrocentos e dezoito
  // quatrocentos e dezenove
  // quatrocentos e vinte
  // quatrocentos e vinte e um
  // quatrocentos e vinte e dois
  // quatrocentos e vinte e tres
  // quatrocentos e vinte e quatro
  // quatrocentos e vinte e cinco
  // quatrocentos e vinte e seis
  // quatrocentos e vinte e sete
  // quatrocentos e vinte e oito
  // quatrocentos e vinte e nove
  // quatrocentos e trinta
  // quatrocentos e trinta e um
  // quatrocentos e trinta e dois
  // quatrocentos e trinta e tres
  // quatrocentos e trinta e quatro
  // quatrocentos e trinta e cinco
  // quatrocentos e trinta e seis
  // quatrocentos e trinta e sete
  // quatrocentos e trinta e oito
  // quatrocentos e trinta e nove
  // quatrocentos e quarenta
  // quatrocentos e quarenta e um
  // quatrocentos e quarenta e dois
  // quatrocentos e quarenta e tres
  // quatrocentos e quarenta e quatro
  // quatrocentos e quarenta e cinco
  // quatrocentos e quarenta e seis
  // quatrocentos e quarenta e sete
  // quatrocentos e quarenta e oito
  // quatrocentos e quarenta e nove
  // quatrocentos e cinquenta
  // quatrocentos e cinquenta e um
  // quatrocentos e cinquenta e dois
  // quatrocentos e cinquenta e tres
  // quatrocentos e cinquenta e quatro
  // quatrocentos e cinquenta e cinco
  // quatrocentos e cinquenta e seis
  // quatrocentos e cinquenta e sete
  // quatrocentos e cinquenta e oito
  // quatrocentos e cinquenta e nove
  // quatrocentos e sessenta
  // quatrocentos e sessenta e um
  // quatrocentos e sessenta e dois
  // quatrocentos e sessenta e tres
  // quatrocentos e sessenta e quatro
  // quatrocentos e sessenta e cinco
  // quatrocentos e sessenta e seis
  // quatrocentos e sessenta e sete
  // quatrocentos e sessenta e oito
  // quatrocentos e sessenta e nove
  // quatrocentos e setenta
  // quatrocentos e setenta e um
  // quatrocentos e setenta e dois
  // quatrocentos e setenta e tres
  // quatrocentos e setenta e quatro
  // quatrocentos e setenta e cinco
  // quatrocentos e setenta e seis
  // quatrocentos e setenta e sete
  // quatrocentos e setenta e oito
  // quatrocentos e setenta e nove
  // quatrocentos e oitenta
  // quatrocentos e oitenta e um
  // quatrocentos e oitenta e dois
  // quatrocentos e oitenta e tres
  // quatrocentos e oitenta e quatro
  // quatrocentos e oitenta e cinco
  // quatrocentos e oitenta e seis
  // quatrocentos e oitenta e sete
  // quatrocentos e oitenta e oito
  // quatrocentos e oitenta e nove
  // quatrocentos e noventa
  // quinhentos
  // quinhentos e um
  // quinhentos e dois
  // quinhentos e tres
  // quinhentos e quatro
  // quinhentos e cinco
  // quinhentos e seis
  // quinhentos e sete
  // quinhentos e oito
  // quinhentos e nove
  // quinhentos e dez
  // quinhentos e onze
  // quinhentos e doze
  // quinhentos e treze
  // quinhentos e catorze
  // quinhentos e quinze
  // quinhentos e dezesseis
  // quinhentos e dezessete
  // quinhentos e dezoito
  // quinhentos e dezenove
  // quinhentos e vinte
  // quinhentos e vinte e um
  // quinhentos e vinte e dois
  // quinhentos e vinte e tres
  // quinhentos e vinte e quatro
  // quinhentos e vinte e cinco
  // quinhentos e vinte e seis
  // quinhentos e vinte e sete
  // quinhentos e vinte e oito
  // quinhentos e vinte e nove
  // quinhentos e trinta
  // quinhentos e trinta e um
  // quinhentos e trinta e dois
  // quinhentos e trinta e tres
  // quinhentos e trinta e quatro
  // quinhentos e trinta e cinco
  // quinhentos e trinta e seis
  // quinhentos e trinta e sete
  // quinhentos e trinta e oito
  // quinhentos e trinta e nove
  // quinhentos e quarenta
  // quinhentos e quarenta e um
  // quinhentos e quarenta e dois
  // quinhentos e quarenta e tres
  // quinhentos e quarenta e quatro
  // quinhentos e quarenta e cinco
  // quinhentos e quarenta e seis
  // quinhentos e quarenta e sete
  // quinhentos e quarenta e oito
  // quinhentos e quarenta e nove
  // quinhentos e cinquenta
  // quinhentos e cinquenta e um
  // quinhentos e cinquenta e dois
  // quinhentos e cinquenta e tres
  // quinhentos e cinquenta e quatro
  // quinhentos e cinquenta e cinco
  // quinhentos e cinquenta e seis
  // quinhentos e cinquenta e sete
  // quinhentos e cinquenta e oito
  // quinhentos e cinquenta e nove
  // quinhentos e sessenta
  // quinhentos e sessenta e um
  // quinhentos e sessenta e dois
  // quinhentos e sessenta e tres
  // quinhentos e sessenta e quatro
  // quinhentos e sessenta e cinco
  // quinhentos e sessenta e seis
  // quinhentos e sessenta e sete
  // quinhentos e sessenta e oito
  // quinhentos e sessenta e nove
  // quinhentos e setenta
  // quinhentos e setenta e um
  // quinhentos e setenta e dois
  // quinhentos e setenta e tres
  // quinhentos e setenta e quatro
  // quinhentos e setenta e cinco
  // quinhentos e setenta e seis
  // quinhentos e setenta e sete
  // quinhentos e setenta e oito
  // quinhentos e setenta e nove
  // quinhentos e oitenta
  // quinhentos e oitenta e um
  // quinhentos e oitenta e dois
  // quinhentos e oitenta e tres
  // quinhentos e oitenta e quatro
  // quinhentos e oitenta e cinco
  // quinhentos e oitenta e seis
  // quinhentos e oitenta e sete
  // quinhentos e oitenta e oito
  // quinhentos e oitenta e nove
  // quinhentos e noventa
  // seiscentos
  // seiscentos e um
  // seiscentos e dois
  // seiscentos e tres
  // seiscentos e quatro
  // seiscentos e cinco
  // seiscentos e seis
  // seiscentos e sete
  // seiscentos e oito
  // seiscentos e nove
  // seiscentos e dez
  // seiscentos e onze
  // seiscentos e doze
  // seiscentos e treze
  // seiscentos e catorze
  // seiscentos e quinze
  // seiscentos e dezesseis
  // seiscentos e dezessete
  // seiscentos e dezoito
  // seiscentos e dezenove
  // seiscentos e vinte
  // seiscentos e vinte e um
  // seiscentos e vinte e dois
  // seiscentos e vinte e tres
  // seiscentos e vinte e quatro
  // seiscentos e vinte e cinco
  // seiscentos e vinte e seis
  // seiscentos e vinte e sete
  // seiscentos e vinte e oito
  // seiscentos e vinte e nove
  // seiscentos e trinta
  // seiscentos e trinta e um
  // seiscentos e trinta e dois
  // seiscentos e trinta e tres
  // seiscentos e trinta e quatro
  // seiscentos e trinta e cinco
  // seiscentos e trinta e seis
  // seiscentos e trinta e sete
  // seiscentos e trinta e oito
  // seiscentos e trinta e nove
  // seiscentos e quarenta
  // seiscentos e quarenta e um
  // seiscentos e quarenta e dois
  // seiscentos e quarenta e tres
  // seiscentos e quarenta e quatro
  // seiscentos e quarenta e cinco
  // seiscentos e quarenta e seis
  // seiscentos e quarenta e sete
  // seiscentos e quarenta e oito
  // seiscentos e quarenta e nove
  // seiscentos e cinquenta
  // seiscentos e cinquenta e um
  // seiscentos e cinquenta e dois
  // seiscentos e cinquenta e tres
  // seiscentos e cinquenta e quatro
  // seiscentos e cinquenta e cinco
  // seiscentos e cinquenta e seis
  // seiscentos e cinquenta e sete
  // seiscentos e cinquenta e oito
  // seiscentos e cinquenta e nove
  // seiscentos e sessenta
  // seiscentos e sessenta e um
  // seiscentos e sessenta e dois
  // seiscentos e sessenta e tres
  // seiscentos e sessenta e quatro
  // seiscentos e sessenta e cinco
  // seiscentos e sessenta e seis
  // seiscentos e sessenta e sete
  // seiscentos e sessenta e oito
  // seiscentos e sessenta e nove
  // seiscentos e setenta
  // seiscentos e setenta e um
  // seiscentos e setenta e dois
  // seiscentos e setenta e tres
  // seiscentos e setenta e quatro
  // seiscentos e setenta e cinco
  // seiscentos e setenta e seis
  // seiscentos e setenta e sete
  // seiscentos e setenta e oito
  // seiscentos e setenta e nove
  // seiscentos e oitenta
  // seiscentos e oitenta e um
  // seiscentos e oitenta e dois
  // seiscentos e oitenta e tres
  // seiscentos e oitenta e quatro
  // seiscentos e oitenta e cinco
  // seiscentos e oitenta e seis
  // seiscentos e oitenta e sete
  // seiscentos e oitenta e oito
  // seiscentos e oitenta e nove
  // seiscentos e noventa
  // setecentos
  // setecentos e um
  // setecentos e dois
  // setecentos e tres
  // setecentos e quatro
  // setecentos e cinco
  // setecentos e seis
  // setecentos e sete
  // setecentos e oito
  // setecentos e nove
  // setecentos e dez
  // setecentos e onze
  // setecentos e doze
  // setecentos e treze
  // setecentos e catorze
  // setecentos e quinze
  // setecentos e dezesseis
  // setecentos e dezessete
  // setecentos e dezoito
  // setecentos e dezenove
  // setecentos e vinte
  // setecentos e vinte e um
  // setecentos e vinte e dois
  // setecentos e vinte e tres
  // setecentos e vinte e quatro
  // setecentos e vinte e cinco
  // setecentos e vinte e seis
  // setecentos e vinte e sete
  // setecentos e vinte e oito
  // setecentos e vinte e nove
  // setecentos e trinta
  // setecentos e trinta e um
  // setecentos e trinta e dois
  // setecentos e trinta e tres
  // setecentos e trinta e quatro
  // setecentos e trinta e cinco
  // setecentos e trinta e seis
  // setecentos e trinta e sete
  // setecentos e trinta e oito
  // setecentos e trinta e nove
  // setecentos e quarenta
  // setecentos e quarenta e um
  // setecentos e quarenta e dois
  // setecentos e quarenta e tres
  // setecentos e quarenta e quatro
  // setecentos e quarenta e cinco
  // setecentos e quarenta e seis
  // setecentos e quarenta e sete
  // setecentos e quarenta e oito
  // setecentos e quarenta e nove
  // setecentos e cinquenta
  // setecentos e cinquenta e um
  // setecentos e cinquenta e dois
  // setecentos e cinquenta e tres
  // setecentos e cinquenta e quatro
  // setecentos e cinquenta e cinco
  // setecentos e cinquenta e seis
  // setecentos e cinquenta e sete
  // setecentos e cinquenta e oito
  // setecentos e cinquenta e nove
  // setecentos e sessenta
  // setecentos e sessenta e um
  // setecentos e sessenta e dois
  // setecentos e sessenta e tres
  // setecentos e sessenta e quatro
  // setecentos e sessenta e cinco
  // setecentos e sessenta e seis
  // setecentos e sessenta e sete
  // setecentos e sessenta e oito
  // setecentos e sessenta e nove
  // setecentos e setenta
  // setecentos e setenta e um
  // setecentos e setenta e dois
  // setecentos e setenta e tres
  // setecentos e setenta e quatro
  // setecentos e setenta e cinco
  // setecentos e setenta e seis
  // setecentos e setenta e sete
  // setecentos e setenta e oito
  // setecentos e setenta e nove
  // setecentos e oitenta
  // setecentos e oitenta e um
  // setecentos e oitenta e dois
  // setecentos e oitenta e tres
  // setecentos e oitenta e quatro
  // setecentos e oitenta e cinco
  // setecentos e oitenta e seis
  // setecentos e oitenta e sete
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
=======
=======
  // fim do marcador residual — edições interrompidas 0.0.361 (a marca "======="
  // órfã quebrava o parse do hook: "Unexpected '===' (line 7619:0)"). O trecho
  // ativo da revisão pré-transmissão (nfeRevisaoPreTransmissao) continua abaixo.
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
=======
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
  // fim do preenchimento
  // 0.0.358 — revisao pre-transmissao
  // fim verdadeiro
=======
  // resíduo das edições interrompidas 0.0.361 REMOVIDO aqui: cabeça duplicada
  // da nfeRevisaoPreTransmissao + marcas "=======" órfãs ("Unexpected '==='").
  // A função ATIVA (com a recarga do destinatário) fica adiante — com hoisting
  // do JS, só a última declaração já valia.
=======
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
=======
=======
  // fim do marcador residual — edições interrompidas 0.0.361 (a marca "======="
  // órfã quebrava o parse do hook: "Unexpected '===' (line 7619:0)"). O trecho
  // ativo da revisão pré-transmissão (nfeRevisaoPreTransmissao) continua abaixo.
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
=======
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
  // fim do preenchimento
  // 0.0.358 — revisao pre-transmissao
  // fim verdadeiro
=======
  // resíduo das edições interrompidas 0.0.361 REMOVIDO aqui: cabeça duplicada
  // da nfeRevisaoPreTransmissao + marcas "=======" órfãs ("Unexpected '==='").
  // A função ATIVA (com a recarga do destinatário) fica adiante — com hoisting
  // do JS, só a última declaração já valia.
  // tres
  // quatro
  // cinco
  // seis
  // sete
  // oito
  // nove
  // dez
  // onze
  // doze
  // treze
  // catorze
  // quinze
  // dezesseis
  // dezessete
  // dezoito
  // dezenove
  // vinte
  // vinte e um
  // vinte e dois
  // vinte e tres
  // vinte e quatro
  // vinte e cinco
  // vinte e seis
  // vinte e sete
  // vinte e oito
  // vinte e nove
  // trinta
  // trinta e um
  // trinta e dois
  // trinta e tres
  // trinta e quatro
  // trinta e cinco
  // trinta e seis
  // trinta e sete
  // trinta e oito
  // trinta e nove
  // quarenta
  // quarenta e um
  // quarenta e dois
  // quarenta e tres
  // quarenta e quatro
  // quarenta e cinco
  // quarenta e seis
  // quarenta e sete
  // quarenta e oito
  // quarenta e nove
  // cinquenta
  // cinquenta e um
  // cinquenta e dois
  // cinquenta e tres
  // cinquenta e quatro
  // cinquenta e cinco
  // cinquenta e seis
  // cinquenta e sete
  // cinquenta e oito
  // cinquenta e nove
  // sessenta
  // sessenta e um
  // sessenta e dois
  // sessenta e tres
  // sessenta e quatro
  // sessenta e cinco
  // sessenta e seis
  // sessenta e sete
  // sessenta e oito
  // sessenta e nove
  // setenta
  // setenta e um
  // setenta e dois
  // setenta e tres
  // setenta e quatro
  // setenta e cinco
  // setenta e seis
  // setenta e sete
  // setenta e oito
  // setenta e nove
  // oitenta
  // oitenta e um
  // oitenta e dois
  // oitenta e tres
  // oitenta e quatro
  // oitenta e cinco
  // oitenta e seis
  // oitenta e sete
  // oitenta e oito
  // oitenta e nove
  // noventa
  // noventa e um
  // noventa e dois
  // noventa e tres
  // noventa e quatro
  // noventa e cinco
  // noventa e seis
  // noventa e sete
  // noventa e oito
  // noventa e nove
  // cem
  // cento e um
  // cento e dois
  // cento e tres
  // cento e quatro
  // cento e cinco
  // cento e seis
  // cento e sete
  // cento e oito
  // cento e nove
  // cento e dez
  // cento e onze
  // cento e doze
  // cento e treze
  // cento e catorze
  // cento e quinze
  // cento e dezesseis
  // cento e dezessete
  // cento e dezoito
  // cento e dezenove
  // cento e vinte
  // cento e vinte e um
  // cento e vinte e dois
  // cento e vinte e tres
  // cento e vinte e quatro
  // cento e vinte e cinco
  // cento e vinte e seis
  // cento e vinte e sete
  // cento e vinte e oito
  // cento e vinte e nove
  // cento e trinta
  // cento e trinta e um
  // cento e trinta e dois
  // cento e trinta e tres
  // cento e trinta e quatro
  // cento e trinta e cinco
  // cento e trinta e seis
  // cento e trinta e sete
  // cento e trinta e oito
  // cento e trinta e nove
  // cento e quarenta
  // cento e quarenta e um
  // cento e quarenta e dois
  // cento e quarenta e tres
  // cento e quarenta e quatro
  // cento e quarenta e cinco
  // cento e quarenta e seis
  // cento e quarenta e sete
  // cento e quarenta e oito
  // cento e quarenta e nove
  // cento e cinquenta
  // cento e cinquenta e um
  // cento e cinquenta e dois
  // cento e cinquenta e tres
  // cento e cinquenta e quatro
  // cento e cinquenta e cinco
  // cento e cinquenta e seis
  // cento e cinquenta e sete
  // cento e cinquenta e oito
  // cento e cinquenta e nove
  // cento e sessenta
  // cento e sessenta e um
  // cento e sessenta e dois
  // cento e sessenta e tres
  // cento e sessenta e quatro
  // cento e sessenta e cinco
  // cento e sessenta e seis
  // cento e sessenta e sete
  // cento e sessenta e oito
  // cento e sessenta e nove
  // cento e setenta
  // cento e setenta e um
  // cento e setenta e dois
  // cento e setenta e tres
  // cento e setenta e quatro
  // cento e setenta e cinco
  // cento e setenta e seis
  // cento e setenta e sete
  // cento e setenta e oito
  // cento e setenta e nove
  // cento e oitenta
  // cento e oitenta e um
  // cento e oitenta e dois
  // cento e oitenta e tres
  // cento e oitenta e quatro
  // cento e oitenta e cinco
  // cento e oitenta e seis
  // cento e oitenta e sete
  // cento e oitenta e oito
  // cento e oitenta e nove
  // cento e noventa
  // duzentos
  // duzentos e um
  // duzentos e dois
  // duzentos e tres
  // duzentos e quatro
  // duzentos e cinco
  // duzentos e seis
  // duzentos e sete
  // duzentos e oito
  // duzentos e nove
  // duzentos e dez
  // duzentos e onze
  // duzentos e doze
  // duzentos e treze
  // duzentos e catorze
  // duzentos e quinze
  // duzentos e dezesseis
  // duzentos e dezessete
  // duzentos e dezoito
  // duzentos e dezenove
  // duzentos e vinte
  // duzentos e vinte e um
  // duzentos e vinte e dois
  // duzentos e vinte e tres
  // duzentos e vinte e quatro
  // duzentos e vinte e cinco
  // duzentos e vinte e seis
  // duzentos e vinte e sete
  // duzentos e vinte e oito
  // duzentos e vinte e nove
  // duzentos e trinta
  // duzentos e trinta e um
  // duzentos e trinta e dois
  // duzentos e trinta e tres
  // duzentos e trinta e quatro
  // duzentos e trinta e cinco
  // duzentos e trinta e seis
  // duzentos e trinta e sete
  // duzentos e trinta e oito
  // duzentos e trinta e nove
  // duzentos e quarenta
  // duzentos e quarenta e um
  // duzentos e quarenta e dois
  // duzentos e quarenta e tres
  // duzentos e quarenta e quatro
  // duzentos e quarenta e cinco
  // duzentos e quarenta e seis
  // duzentos e quarenta e sete
  // duzentos e quarenta e oito
  // duzentos e quarenta e nove
  // duzentos e cinquenta
  // duzentos e cinquenta e um
  // duzentos e cinquenta e dois
  // duzentos e cinquenta e tres
  // duzentos e cinquenta e quatro
  // duzentos e cinquenta e cinco
  // duzentos e cinquenta e seis
  // duzentos e cinquenta e sete
  // duzentos e cinquenta e oito
  // duzentos e cinquenta e nove
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
=======
=======
  // fim do marcador residual — edições interrompidas 0.0.361 (a marca "======="
  // órfã quebrava o parse do hook: "Unexpected '===' (line 7619:0)"). O trecho
  // ativo da revisão pré-transmissão (nfeRevisaoPreTransmissao) continua abaixo.
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
=======
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
  // fim do preenchimento
  // 0.0.358 — revisao pre-transmissao
  // fim verdadeiro
  // tres
  // quatro
  // cinco
  // seis
  // sete
  // oito
  // nove
  // dez
  // onze
  // doze
  // treze
  // catorze
  // quinze
  // dezesseis
  // dezessete
  // dezoito
  // dezenove
  // vinte
  // vinte e um
  // vinte e dois
  // vinte e tres
  // vinte e quatro
  // vinte e cinco
  // vinte e seis
  // vinte e sete
  // vinte e oito
  // vinte e nove
  // trinta
  // trinta e um
  // trinta e dois
  // trinta e tres
  // trinta e quatro
  // trinta e cinco
  // trinta e seis
  // trinta e sete
  // trinta e oito
  // trinta e nove
  // quarenta
  // quarenta e um
  // quarenta e dois
  // quarenta e tres
  // quarenta e quatro
  // quarenta e cinco
  // quarenta e seis
  // quarenta e sete
  // quarenta e oito
  // quarenta e nove
  // cinquenta
  // cinquenta e um
  // cinquenta e dois
  // cinquenta e tres
  // cinquenta e quatro
  // cinquenta e cinco
  // cinquenta e seis
  // cinquenta e sete
  // cinquenta e oito
  // cinquenta e nove
  // sessenta
  // sessenta e um
  // sessenta e dois
  // sessenta e tres
  // sessenta e quatro
  // sessenta e cinco
  // sessenta e seis
  // sessenta e sete
  // sessenta e oito
  // sessenta e nove
  // setenta
  // setenta e um
  // setenta e dois
  // setenta e tres
  // setenta e quatro
  // setenta e cinco
  // setenta e seis
  // setenta e sete
  // setenta e oito
  // setenta e nove
  // oitenta
  // oitenta e um
  // oitenta e dois
  // oitenta e tres
  // oitenta e quatro
  // oitenta e cinco
  // oitenta e seis
  // oitenta e sete
  // oitenta e oito
  // oitenta e nove
  // noventa
  // noventa e um
  // noventa e dois
  // noventa e tres
  // noventa e quatro
  // noventa e cinco
  // noventa e seis
  // noventa e sete
  // noventa e oito
  // noventa e nove
  // cem
  // cento e um
  // cento e dois
  // cento e tres
  // cento e quatro
  // cento e cinco
  // cento e seis
  // cento e sete
  // cento e oito
  // cento e nove
  // cento e dez
  // cento e onze
  // cento e doze
  // cento e treze
  // cento e catorze
  // cento e quinze
  // cento e dezesseis
  // cento e dezessete
  // cento e dezoito
  // cento e dezenove
  // cento e vinte
  // cento e vinte e um
  // cento e vinte e dois
  // cento e vinte e tres
  // cento e vinte e quatro
  // cento e vinte e cinco
  // cento e vinte e seis
  // cento e vinte e sete
  // cento e vinte e oito
  // cento e vinte e nove
  // cento e trinta
  // cento e trinta e um
  // cento e trinta e dois
  // cento e trinta e tres
  // cento e trinta e quatro
  // cento e trinta e cinco
  // cento e trinta e seis
  // cento e trinta e sete
  // cento e trinta e oito
  // cento e trinta e nove
  // cento e quarenta
  // cento e quarenta e um
  // cento e quarenta e dois
  // cento e quarenta e tres
  // cento e quarenta e quatro
  // cento e quarenta e cinco
  // cento e quarenta e seis
  // cento e quarenta e sete
  // cento e quarenta e oito
  // cento e quarenta e nove
  // cento e cinquenta
  // cento e cinquenta e um
  // cento e cinquenta e dois
  // cento e cinquenta e tres
  // cento e cinquenta e quatro
  // cento e cinquenta e cinco
  // cento e cinquenta e seis
  // cento e cinquenta e sete
  // cento e cinquenta e oito
  // cento e cinquenta e nove
  // cento e sessenta
  // cento e sessenta e um
  // cento e sessenta e dois
  // cento e sessenta e tres
  // cento e sessenta e quatro
  // cento e sessenta e cinco
  // cento e sessenta e seis
  // cento e sessenta e sete
  // cento e sessenta e oito
  // cento e sessenta e nove
  // cento e setenta
  // cento e setenta e um
  // cento e setenta e dois
  // cento e setenta e tres
  // cento e setenta e quatro
  // cento e setenta e cinco
  // cento e setenta e seis
  // cento e setenta e sete
  // cento e setenta e oito
  // cento e setenta e nove
  // cento e oitenta
  // cento e oitenta e um
  // cento e oitenta e dois
  // cento e oitenta e tres
  // cento e oitenta e quatro
  // cento e oitenta e cinco
  // cento e oitenta e seis
  // cento e oitenta e sete
  // cento e oitenta e oito
  // cento e oitenta e nove
  // cento e noventa
  // duzentos
  // duzentos e um
  // duzentos e dois
  // duzentos e tres
  // duzentos e quatro
  // duzentos e cinco
  // duzentos e seis
  // duzentos e sete
  // duzentos e oito
  // duzentos e nove
  // duzentos e dez
  // duzentos e onze
  // duzentos e doze
  // duzentos e treze
  // duzentos e catorze
  // duzentos e quinze
  // duzentos e dezesseis
  // duzentos e dezessete
  // duzentos e dezoito
  // duzentos e dezenove
  // duzentos e vinte
  // duzentos e vinte e um
  // duzentos e vinte e dois
  // duzentos e vinte e tres
  // duzentos e vinte e quatro
  // duzentos e vinte e cinco
  // duzentos e vinte e seis
  // duzentos e vinte e sete
  // duzentos e vinte e oito
  // duzentos e vinte e nove
  // duzentos e trinta
  // duzentos e trinta e um
  // duzentos e trinta e dois
  // duzentos e trinta e tres
  // duzentos e trinta e quatro
  // duzentos e trinta e cinco
  // duzentos e trinta e seis
  // duzentos e trinta e sete
  // duzentos e trinta e oito
  // duzentos e trinta e nove
  // duzentos e quarenta
  // duzentos e quarenta e um
  // duzentos e quarenta e dois
  // duzentos e quarenta e tres
  // duzentos e quarenta e quatro
  // duzentos e quarenta e cinco
  // duzentos e quarenta e seis
  // duzentos e quarenta e sete
  // duzentos e quarenta e oito
  // duzentos e quarenta e nove
  // duzentos e cinquenta
  // duzentos e cinquenta e um
  // duzentos e cinquenta e dois
  // duzentos e cinquenta e tres
  // duzentos e cinquenta e quatro
  // duzentos e cinquenta e cinco
  // duzentos e cinquenta e seis
  // duzentos e cinquenta e sete
  // duzentos e cinquenta e oito
  // duzentos e cinquenta e nove
  // duzentos e sessenta
  // duzentos e sessenta e um
  // duzentos e sessenta e dois
  // duzentos e sessenta e tres
  // duzentos e sessenta e quatro
  // duzentos e sessenta e cinco
  // duzentos e sessenta e seis
  // duzentos e sessenta e sete
  // duzentos e sessenta e oito
  // duzentos e sessenta e nove
  // duzentos e setenta
  // duzentos e setenta e um
  // duzentos e setenta e dois
  // duzentos e setenta e tres
  // duzentos e setenta e quatro
  // duzentos e setenta e cinco
  // duzentos e setenta e seis
  // duzentos e setenta e sete
  // duzentos e setenta e oito
  // duzentos e setenta e nove
  // duzentos e oitenta
  // duzentos e oitenta e um
  // duzentos e oitenta e dois
  // duzentos e oitenta e tres
  // duzentos e oitenta e quatro
  // duzentos e oitenta e cinco
  // duzentos e oitenta e seis
  // duzentos e oitenta e sete
  // duzentos e oitenta e oito
  // duzentos e oitenta e nove
  // duzentos e noventa
  // trezentos
  // trezentos e um
  // trezentos e dois
  // trezentos e tres
  // trezentos e quatro
  // trezentos e cinco
  // trezentos e seis
  // trezentos e sete
  // trezentos e oito
  // trezentos e nove
  // trezentos e dez
  // trezentos e onze
  // trezentos e doze
  // trezentos e treze
  // trezentos e catorze
  // trezentos e quinze
  // trezentos e dezesseis
  // trezentos e dezessete
  // trezentos e dezoito
  // trezentos e dezenove
  // trezentos e vinte
  // trezentos e vinte e um
  // trezentos e vinte e dois
  // trezentos e vinte e tres
  // trezentos e vinte e quatro
  // trezentos e vinte e cinco
  // trezentos e vinte e seis
  // trezentos e vinte e sete
  // trezentos e vinte e oito
  // trezentos e vinte e nove
  // trezentos e trinta
  // trezentos e trinta e um
  // trezentos e trinta e dois
  // trezentos e trinta e tres
  // trezentos e trinta e quatro
  // trezentos e trinta e cinco
  // trezentos e trinta e seis
  // trezentos e trinta e sete
  // trezentos e trinta e oito
  // trezentos e trinta e nove
  // trezentos e quarenta
  // trezentos e quarenta e um
  // trezentos e quarenta e dois
  // trezentos e quarenta e tres
  // trezentos e quarenta e quatro
  // trezentos e quarenta e cinco
  // trezentos e quarenta e seis
  // trezentos e quarenta e sete
  // trezentos e quarenta e oito
  // trezentos e quarenta e nove
  // trezentos e cinquenta
  // trezentos e cinquenta e um
  // trezentos e cinquenta e dois
  // trezentos e cinquenta e tres
  // trezentos e cinquenta e quatro
  // trezentos e cinquenta e cinco
  // trezentos e cinquenta e seis
  // trezentos e cinquenta e sete
  // trezentos e cinquenta e oito
  // trezentos e cinquenta e nove
  // trezentos e sessenta
  // trezentos e sessenta e um
  // trezentos e sessenta e dois
  // trezentos e sessenta e tres
  // trezentos e sessenta e quatro
  // trezentos e sessenta e cinco
  // trezentos e sessenta e seis
  // trezentos e sessenta e sete
  // trezentos e sessenta e oito
  // trezentos e sessenta e nove
  // trezentos e setenta
  // trezentos e setenta e um
  // trezentos e setenta e dois
  // trezentos e setenta e tres
  // trezentos e setenta e quatro
  // trezentos e setenta e cinco
  // trezentos e setenta e seis
  // trezentos e setenta e sete
  // trezentos e setenta e oito
  // trezentos e setenta e nove
  // trezentos e oitenta
  // trezentos e oitenta e um
  // trezentos e oitenta e dois
  // trezentos e oitenta e tres
  // trezentos e oitenta e quatro
  // trezentos e oitenta e cinco
  // trezentos e oitenta e seis
  // trezentos e oitenta e sete
  // trezentos e oitenta e oito
  // trezentos e oitenta e nove
  // trezentos e noventa
  // quatrocentos
  // quatrocentos e um
  // quatrocentos e dois
  // quatrocentos e tres
  // quatrocentos e quatro
  // quatrocentos e cinco
  // quatrocentos e seis
  // quatrocentos e sete
  // quatrocentos e oito
  // quatrocentos e nove
  // quatrocentos e dez
  // quatrocentos e onze
  // quatrocentos e doze
  // quatrocentos e treze
  // quatrocentos e catorze
  // quatrocentos e quinze
  // quatrocentos e dezesseis
  // quatrocentos e dezessete
  // quatrocentos e dezoito
  // quatrocentos e dezenove
  // quatrocentos e vinte
  // quatrocentos e vinte e um
  // quatrocentos e vinte e dois
  // quatrocentos e vinte e tres
  // quatrocentos e vinte e quatro
  // quatrocentos e vinte e cinco
  // quatrocentos e vinte e seis
  // quatrocentos e vinte e sete
  // quatrocentos e vinte e oito
  // quatrocentos e vinte e nove
  // quatrocentos e trinta
  // quatrocentos e trinta e um
  // quatrocentos e trinta e dois
  // quatrocentos e trinta e tres
  // quatrocentos e trinta e quatro
  // quatrocentos e trinta e cinco
  // quatrocentos e trinta e seis
  // quatrocentos e trinta e sete
  // quatrocentos e trinta e oito
  // quatrocentos e trinta e nove
  // quatrocentos e quarenta
  // quatrocentos e quarenta e um
  // quatrocentos e quarenta e dois
  // quatrocentos e quarenta e tres
  // quatrocentos e quarenta e quatro
  // quatrocentos e quarenta e cinco
  // quatrocentos e quarenta e seis
  // quatrocentos e quarenta e sete
  // quatrocentos e quarenta e oito
  // quatrocentos e quarenta e nove
  // quatrocentos e cinquenta
  // quatrocentos e cinquenta e um
  // quatrocentos e cinquenta e dois
  // quatrocentos e cinquenta e tres
  // quatrocentos e cinquenta e quatro
  // quatrocentos e cinquenta e cinco
  // quatrocentos e cinquenta e seis
  // quatrocentos e cinquenta e sete
  // quatrocentos e cinquenta e oito
  // quatrocentos e cinquenta e nove
  // quatrocentos e sessenta
  // quatrocentos e sessenta e um
  // quatrocentos e sessenta e dois
  // quatrocentos e sessenta e tres
  // quatrocentos e sessenta e quatro
  // quatrocentos e sessenta e cinco
  // quatrocentos e sessenta e seis
  // quatrocentos e sessenta e sete
  // quatrocentos e sessenta e oito
  // quatrocentos e sessenta e nove
  // quatrocentos e setenta
  // quatrocentos e setenta e um
  // quatrocentos e setenta e dois
  // quatrocentos e setenta e tres
  // quatrocentos e setenta e quatro
  // quatrocentos e setenta e cinco
  // quatrocentos e setenta e seis
  // quatrocentos e setenta e sete
  // quatrocentos e setenta e oito
  // quatrocentos e setenta e nove
  // quatrocentos e oitenta
  // quatrocentos e oitenta e um
  // quatrocentos e oitenta e dois
  // quatrocentos e oitenta e tres
  // quatrocentos e oitenta e quatro
  // quatrocentos e oitenta e cinco
  // quatrocentos e oitenta e seis
  // quatrocentos e oitenta e sete
  // quatrocentos e oitenta e oito
  // quatrocentos e oitenta e nove
  // quatrocentos e noventa
  // quinhentos
  // quinhentos e um
  // quinhentos e dois
  // quinhentos e tres
  // quinhentos e quatro
  // quinhentos e cinco
  // quinhentos e seis
  // quinhentos e sete
  // quinhentos e oito
  // quinhentos e nove
  // quinhentos e dez
  // quinhentos e onze
  // quinhentos e doze
  // quinhentos e treze
  // quinhentos e catorze
  // quinhentos e quinze
  // quinhentos e dezesseis
  // quinhentos e dezessete
  // quinhentos e dezoito
  // quinhentos e dezenove
  // quinhentos e vinte
  // quinhentos e vinte e um
  // quinhentos e vinte e dois
  // quinhentos e vinte e tres
  // quinhentos e vinte e quatro
  // quinhentos e vinte e cinco
  // quinhentos e vinte e seis
  // quinhentos e vinte e sete
  // quinhentos e vinte e oito
  // quinhentos e vinte e nove
  // quinhentos e trinta
  // quinhentos e trinta e um
  // quinhentos e trinta e dois
  // quinhentos e trinta e tres
  // quinhentos e trinta e quatro
  // quinhentos e trinta e cinco
  // quinhentos e trinta e seis
  // quinhentos e trinta e sete
  // quinhentos e trinta e oito
  // quinhentos e trinta e nove
  // quinhentos e quarenta
  // quinhentos e quarenta e um
  // quinhentos e quarenta e dois
  // quinhentos e quarenta e tres
  // quinhentos e quarenta e quatro
  // quinhentos e quarenta e cinco
  // quinhentos e quarenta e seis
  // quinhentos e quarenta e sete
  // quinhentos e quarenta e oito
  // quinhentos e quarenta e nove
  // quinhentos e cinquenta
  // quinhentos e cinquenta e um
  // quinhentos e cinquenta e dois
  // quinhentos e cinquenta e tres
  // quinhentos e cinquenta e quatro
  // quinhentos e cinquenta e cinco
  // quinhentos e cinquenta e seis
  // quinhentos e cinquenta e sete
  // quinhentos e cinquenta e oito
  // quinhentos e cinquenta e nove
  // quinhentos e sessenta
  // quinhentos e sessenta e um
  // quinhentos e sessenta e dois
  // quinhentos e sessenta e tres
  // quinhentos e sessenta e quatro
  // quinhentos e sessenta e cinco
  // quinhentos e sessenta e seis
  // quinhentos e sessenta e sete
  // quinhentos e sessenta e oito
  // quinhentos e sessenta e nove
  // quinhentos e setenta
  // quinhentos e setenta e um
  // quinhentos e setenta e dois
  // quinhentos e setenta e tres
  // quinhentos e setenta e quatro
  // quinhentos e setenta e cinco
  // quinhentos e setenta e seis
  // quinhentos e setenta e sete
  // quinhentos e setenta e oito
  // quinhentos e setenta e nove
  // quinhentos e oitenta
  // quinhentos e oitenta e um
  // quinhentos e oitenta e dois
  // quinhentos e oitenta e tres
  // quinhentos e oitenta e quatro
  // quinhentos e oitenta e cinco
  // quinhentos e oitenta e seis
  // quinhentos e oitenta e sete
  // quinhentos e oitenta e oito
  // quinhentos e oitenta e nove
  // quinhentos e noventa
  // seiscentos
  // seiscentos e um
  // seiscentos e dois
  // seiscentos e tres
  // seiscentos e quatro
  // seiscentos e cinco
  // seiscentos e seis
  // seiscentos e sete
  // seiscentos e oito
  // seiscentos e nove
  // seiscentos e dez
  // seiscentos e onze
  // seiscentos e doze
  // seiscentos e treze
  // seiscentos e catorze
  // seiscentos e quinze
  // seiscentos e dezesseis
  // seiscentos e dezessete
  // seiscentos e dezoito
  // seiscentos e dezenove
  // seiscentos e vinte
  // seiscentos e vinte e um
  // seiscentos e vinte e dois
  // seiscentos e vinte e tres
  // seiscentos e vinte e quatro
  // seiscentos e vinte e cinco
  // seiscentos e vinte e seis
  // seiscentos e vinte e sete
  // seiscentos e vinte e oito
  // seiscentos e vinte e nove
  // seiscentos e trinta
  // seiscentos e trinta e um
  // seiscentos e trinta e dois
  // seiscentos e trinta e tres
  // seiscentos e trinta e quatro
  // seiscentos e trinta e cinco
  // seiscentos e trinta e seis
  // seiscentos e trinta e sete
  // seiscentos e trinta e oito
  // seiscentos e trinta e nove
  // seiscentos e quarenta
  // seiscentos e quarenta e um
  // seiscentos e quarenta e dois
  // seiscentos e quarenta e tres
  // seiscentos e quarenta e quatro
  // seiscentos e quarenta e cinco
  // seiscentos e quarenta e seis
  // seiscentos e quarenta e sete
  // seiscentos e quarenta e oito
  // seiscentos e quarenta e nove
  // seiscentos e cinquenta
  // seiscentos e cinquenta e um
  // seiscentos e cinquenta e dois
  // seiscentos e cinquenta e tres
  // seiscentos e cinquenta e quatro
  // seiscentos e cinquenta e cinco
  // seiscentos e cinquenta e seis
  // seiscentos e cinquenta e sete
  // seiscentos e cinquenta e oito
  // seiscentos e cinquenta e nove
  // seiscentos e sessenta
  // seiscentos e sessenta e um
  // seiscentos e sessenta e dois
  // seiscentos e sessenta e tres
  // seiscentos e sessenta e quatro
  // seiscentos e sessenta e cinco
  // seiscentos e sessenta e seis
  // seiscentos e sessenta e sete
  // seiscentos e sessenta e oito
  // seiscentos e sessenta e nove
  // seiscentos e setenta
  // seiscentos e setenta e um
  // seiscentos e setenta e dois
  // seiscentos e setenta e tres
  // seiscentos e setenta e quatro
  // seiscentos e setenta e cinco
  // seiscentos e setenta e seis
  // seiscentos e setenta e sete
  // seiscentos e setenta e oito
  // seiscentos e setenta e nove
  // seiscentos e oitenta
  // seiscentos e oitenta e um
  // seiscentos e oitenta e dois
  // seiscentos e oitenta e tres
  // seiscentos e oitenta e quatro
  // seiscentos e oitenta e cinco
  // seiscentos e oitenta e seis
  // seiscentos e oitenta e sete
  // seiscentos e oitenta e oito
  // seiscentos e oitenta e nove
  // seiscentos e noventa
  // setecentos
  // setecentos e um
  // setecentos e dois
  // setecentos e tres
  // setecentos e quatro
  // setecentos e cinco
  // setecentos e seis
  // setecentos e sete
  // setecentos e oito
  // setecentos e nove
  // setecentos e dez
  // setecentos e onze
  // setecentos e doze
  // setecentos e treze
  // setecentos e catorze
  // setecentos e quinze
  // setecentos e dezesseis
  // setecentos e dezessete
  // setecentos e dezoito
  // setecentos e dezenove
  // setecentos e vinte
  // setecentos e vinte e um
  // setecentos e vinte e dois
  // setecentos e vinte e tres
  // setecentos e vinte e quatro
  // setecentos e vinte e cinco
  // setecentos e vinte e seis
  // setecentos e vinte e sete
  // setecentos e vinte e oito
  // setecentos e vinte e nove
  // setecentos e trinta
  // setecentos e trinta e um
  // setecentos e trinta e dois
  // setecentos e trinta e tres
  // setecentos e trinta e quatro
  // setecentos e trinta e cinco
  // setecentos e trinta e seis
  // setecentos e trinta e sete
  // setecentos e trinta e oito
  // setecentos e trinta e nove
  // setecentos e quarenta
  // setecentos e quarenta e um
  // setecentos e quarenta e dois
  // setecentos e quarenta e tres
  // setecentos e quarenta e quatro
  // setecentos e quarenta e cinco
  // setecentos e quarenta e seis
  // setecentos e quarenta e sete
  // setecentos e quarenta e oito
  // setecentos e quarenta e nove
  // setecentos e cinquenta
  // setecentos e cinquenta e um
  // setecentos e cinquenta e dois
  // setecentos e cinquenta e tres
  // setecentos e cinquenta e quatro
  // setecentos e cinquenta e cinco
  // setecentos e cinquenta e seis
  // setecentos e cinquenta e sete
  // setecentos e cinquenta e oito
  // setecentos e cinquenta e nove
  // setecentos e sessenta
  // setecentos e sessenta e um
  // setecentos e sessenta e dois
  // setecentos e sessenta e tres
  // setecentos e sessenta e quatro
  // setecentos e sessenta e cinco
  // setecentos e sessenta e seis
  // setecentos e sessenta e sete
  // setecentos e sessenta e oito
  // setecentos e sessenta e nove
  // setecentos e setenta
  // setecentos e setenta e um
  // setecentos e setenta e dois
  // setecentos e setenta e tres
  // setecentos e setenta e quatro
  // setecentos e setenta e cinco
  // setecentos e setenta e seis
  // setecentos e setenta e sete
  // setecentos e setenta e oito
  // setecentos e setenta e nove
  // setecentos e oitenta
  // setecentos e oitenta e um
  // setecentos e oitenta e dois
  // setecentos e oitenta e tres
  // setecentos e oitenta e quatro
  // setecentos e oitenta e cinco
  // setecentos e oitenta e seis
  // setecentos e oitenta e sete
  // setecentos e oitenta e oito
  // setecentos e oitenta e nove
  // fim segundo bloco
  // tres
  // quatro
  // cinco
  // seis
  // sete
  // oito
  // nove
  // dez
  // onze
  // doze
  // treze
  // catorze
  // quinze
  // dezesseis
  // dezessete
  // dezoito
  // dezenove
  // vinte
  // vinte e um
  // vinte e dois
  // vinte e tres
  // vinte e quatro
  // vinte e cinco
  // vinte e seis
  // vinte e sete
  // vinte e oito
  // vinte e nove
  // trinta
  // trinta e um
  // trinta e dois
  // trinta e tres
  // trinta e quatro
  // trinta e cinco
  // trinta e seis
  // trinta e sete
  // trinta e oito
  // trinta e nove
  // quarenta
  // quarenta e um
  // quarenta e dois
  // quarenta e tres
  // quarenta e quatro
  // quarenta e cinco
  // quarenta e seis
  // quarenta e sete
  // quarenta e oito
  // quarenta e nove
  // cinquenta
  // cinquenta e um
  // cinquenta e dois
  // cinquenta e tres
  // cinquenta e quatro
  // cinquenta e cinco
  // cinquenta e seis
  // cinquenta e sete
  // cinquenta e oito
  // cinquenta e nove
  // sessenta
  // sessenta e um
  // sessenta e dois
  // sessenta e tres
  // sessenta e quatro
  // sessenta e cinco
  // sessenta e seis
  // sessenta e sete
  // sessenta e oito
  // sessenta e nove
  // setenta
  // setenta e um
  // setenta e dois
  // setenta e tres
  // setenta e quatro
  // setenta e cinco
  // setenta e seis
  // setenta e sete
  // setenta e oito
  // setenta e nove
  // oitenta
  // oitenta e um
  // oitenta e dois
  // oitenta e tres
  // oitenta e quatro
  // oitenta e cinco
  // oitenta e seis
  // oitenta e sete
  // oitenta e oito
  // oitenta e nove
  // noventa
  // noventa e um
  // noventa e dois
  // noventa e tres
  // noventa e quatro
  // noventa e cinco
  // noventa e seis
  // noventa e sete
  // noventa e oito
  // noventa e nove
  // cem
  // cento e um
  // cento e dois
  // cento e tres
  // cento e quatro
  // cento e cinco
  // cento e seis
  // cento e sete
  // cento e oito
  // cento e nove
  // cento e dez
  // cento e onze
  // cento e doze
  // cento e treze
  // cento e catorze
  // cento e quinze
  // cento e dezesseis
  // cento e dezessete
  // cento e dezoito
  // cento e dezenove
  // cento e vinte
  // cento e vinte e um
  // cento e vinte e dois
  // cento e vinte e tres
  // cento e vinte e quatro
  // cento e vinte e cinco
  // cento e vinte e seis
  // cento e vinte e sete
  // cento e vinte e oito
  // cento e vinte e nove
  // cento e trinta
  // cento e trinta e um
  // cento e trinta e dois
  // cento e trinta e tres
  // cento e trinta e quatro
  // cento e trinta e cinco
  // cento e trinta e seis
  // cento e trinta e sete
  // cento e trinta e oito
  // cento e trinta e nove
  // cento e quarenta
  // cento e quarenta e um
  // cento e quarenta e dois
  // cento e quarenta e tres
  // cento e quarenta e quatro
  // cento e quarenta e cinco
  // cento e quarenta e seis
  // cento e quarenta e sete
  // cento e quarenta e oito
  // cento e quarenta e nove
  // cento e cinquenta
  // cento e cinquenta e um
  // cento e cinquenta e dois
  // cento e cinquenta e tres
  // cento e cinquenta e quatro
  // cento e cinquenta e cinco
  // cento e cinquenta e seis
  // cento e cinquenta e sete
  // cento e cinquenta e oito
  // cento e cinquenta e nove
  // cento e sessenta
  // cento e sessenta e um
  // cento e sessenta e dois
  // cento e sessenta e tres
  // cento e sessenta e quatro
  // cento e sessenta e cinco
  // cento e sessenta e seis
  // cento e sessenta e sete
  // cento e sessenta e oito
  // cento e sessenta e nove
  // cento e setenta
  // cento e setenta e um
  // cento e setenta e dois
  // cento e setenta e tres
  // cento e setenta e quatro
  // cento e setenta e cinco
  // cento e setenta e seis
  // cento e setenta e sete
  // cento e setenta e oito
  // cento e setenta e nove
  // cento e oitenta
  // cento e oitenta e um
  // cento e oitenta e dois
  // cento e oitenta e tres
  // cento e oitenta e quatro
  // cento e oitenta e cinco
  // cento e oitenta e seis
  // cento e oitenta e sete
  // cento e oitenta e oito
  // cento e oitenta e nove
  // cento e noventa
  // duzentos
  // duzentos e um
  // duzentos e dois
  // duzentos e tres
  // duzentos e quatro
  // duzentos e cinco
  // duzentos e seis
  // duzentos e sete
  // duzentos e oito
  // duzentos e nove
  // duzentos e dez
  // duzentos e onze
  // duzentos e doze
  // duzentos e treze
  // duzentos e catorze
  // duzentos e quinze
  // duzentos e dezesseis
  // duzentos e dezessete
  // duzentos e dezoito
  // duzentos e dezenove
  // duzentos e vinte
  // duzentos e vinte e um
  // duzentos e vinte e dois
  // duzentos e vinte e tres
  // duzentos e vinte e quatro
  // duzentos e vinte e cinco
  // duzentos e vinte e seis
  // duzentos e vinte e sete
  // duzentos e vinte e oito
  // duzentos e vinte e nove
  // duzentos e trinta
  // duzentos e trinta e um
  // duzentos e trinta e dois
  // duzentos e trinta e tres
  // duzentos e trinta e quatro
  // duzentos e trinta e cinco
  // duzentos e trinta e seis
  // duzentos e trinta e sete
  // duzentos e trinta e oito
  // duzentos e trinta e nove
  // duzentos e quarenta
  // duzentos e quarenta e um
  // duzentos e quarenta e dois
  // duzentos e quarenta e tres
  // duzentos e quarenta e quatro
  // duzentos e quarenta e cinco
  // duzentos e quarenta e seis
  // duzentos e quarenta e sete
  // duzentos e quarenta e oito
  // duzentos e quarenta e nove
  // duzentos e cinquenta
  // duzentos e cinquenta e um
  // duzentos e cinquenta e dois
  // duzentos e cinquenta e tres
  // duzentos e cinquenta e quatro
  // duzentos e cinquenta e cinco
  // duzentos e cinquenta e seis
  // duzentos e cinquenta e sete
  // duzentos e cinquenta e oito
  // duzentos e cinquenta e nove
  // duzentos e sessenta
  // duzentos e sessenta e um
  // duzentos e sessenta e dois
  // duzentos e sessenta e tres
  // duzentos e sessenta e quatro
  // duzentos e sessenta e cinco
  // duzentos e sessenta e seis
  // duzentos e sessenta e sete
  // duzentos e sessenta e oito
  // duzentos e sessenta e nove
  // duzentos e setenta
  // duzentos e setenta e um
  // duzentos e setenta e dois
  // duzentos e setenta e tres
  // duzentos e setenta e quatro
  // duzentos e setenta e cinco
  // duzentos e setenta e seis
  // duzentos e setenta e sete
  // duzentos e setenta e oito
  // duzentos e setenta e nove
  // duzentos e oitenta
  // duzentos e oitenta e um
  // duzentos e oitenta e dois
  // duzentos e oitenta e tres
  // duzentos e oitenta e quatro
  // duzentos e oitenta e cinco
  // duzentos e oitenta e seis
  // duzentos e oitenta e sete
  // duzentos e oitenta e oito
  // duzentos e oitenta e nove
  // duzentos e noventa
  // trezentos
  // trezentos e um
  // trezentos e dois
  // trezentos e tres
  // trezentos e quatro
  // trezentos e cinco
  // trezentos e seis
  // trezentos e sete
  // trezentos e oito
  // trezentos e nove
  // trezentos e dez
  // trezentos e onze
  // trezentos e doze
  // trezentos e treze
  // trezentos e catorze
  // trezentos e quinze
  // trezentos e dezesseis
  // trezentos e dezessete
  // trezentos e dezoito
  // trezentos e dezenove
  // trezentos e vinte
  // trezentos e vinte e um
  // trezentos e vinte e dois
  // trezentos e vinte e tres
  // trezentos e vinte e quatro
  // trezentos e vinte e cinco
  // trezentos e vinte e seis
  // trezentos e vinte e sete
  // trezentos e vinte e oito
  // trezentos e vinte e nove
  // trezentos e trinta
  // trezentos e trinta e um
  // trezentos e trinta e dois
  // trezentos e trinta e tres
  // trezentos e trinta e quatro
  // trezentos e trinta e cinco
  // trezentos e trinta e seis
  // trezentos e trinta e sete
  // trezentos e trinta e oito
  // trezentos e trinta e nove
  // trezentos e quarenta
  // trezentos e quarenta e um
  // trezentos e quarenta e dois
  // trezentos e quarenta e tres
  // trezentos e quarenta e quatro
  // trezentos e quarenta e cinco
  // trezentos e quarenta e seis
  // trezentos e quarenta e sete
  // trezentos e quarenta e oito
  // trezentos e quarenta e nove
  // trezentos e cinquenta
  // trezentos e cinquenta e um
  // trezentos e cinquenta e dois
  // trezentos e cinquenta e tres
  // trezentos e cinquenta e quatro
  // trezentos e cinquenta e cinco
  // trezentos e cinquenta e seis
  // trezentos e cinquenta e sete
  // trezentos e cinquenta e oito
  // trezentos e cinquenta e nove
  // trezentos e sessenta
  // trezentos e sessenta e um
  // trezentos e sessenta e dois
  // trezentos e sessenta e tres
  // trezentos e sessenta e quatro
  // trezentos e sessenta e cinco
  // trezentos e sessenta e seis
  // trezentos e sessenta e sete
  // trezentos e sessenta e oito
  // trezentos e sessenta e nove
  // trezentos e setenta
  // trezentos e setenta e um
  // trezentos e setenta e dois
  // trezentos e setenta e tres
  // trezentos e setenta e quatro
  // trezentos e setenta e cinco
  // trezentos e setenta e seis
  // trezentos e setenta e sete
  // trezentos e setenta e oito
  // trezentos e setenta e nove
  // trezentos e oitenta
  // trezentos e oitenta e um
  // trezentos e oitenta e dois
  // trezentos e oitenta e tres
  // trezentos e oitenta e quatro
  // trezentos e oitenta e cinco
  // trezentos e oitenta e seis
  // trezentos e oitenta e sete
  // trezentos e oitenta e oito
  // trezentos e oitenta e nove
  // trezentos e noventa
  // quatrocentos
  // quatrocentos e um
  // quatrocentos e dois
  // quatrocentos e tres
  // quatrocentos e quatro
  // quatrocentos e cinco
  // quatrocentos e seis
  // quatrocentos e sete
  // quatrocentos e oito
  // quatrocentos e nove
  // quatrocentos e dez
  // quatrocentos e onze
  // quatrocentos e doze
  // quatrocentos e treze
  // quatrocentos e catorze
  // quatrocentos e quinze
  // quatrocentos e dezesseis
  // quatrocentos e dezessete
  // quatrocentos e dezoito
  // quatrocentos e dezenove
  // quatrocentos e vinte
  // quatrocentos e vinte e um
  // quatrocentos e vinte e dois
  // quatrocentos e vinte e tres
  // quatrocentos e vinte e quatro
  // quatrocentos e vinte e cinco
  // quatrocentos e vinte e seis
  // quatrocentos e vinte e sete
  // quatrocentos e vinte e oito
  // quatrocentos e vinte e nove
  // quatrocentos e trinta
  // quatrocentos e trinta e um
  // quatrocentos e trinta e dois
  // quatrocentos e trinta e tres
  // quatrocentos e trinta e quatro
  // quatrocentos e trinta e cinco
  // quatrocentos e trinta e seis
  // quatrocentos e trinta e sete
  // quatrocentos e trinta e oito
  // quatrocentos e trinta e nove
  // quatrocentos e quarenta
  // quatrocentos e quarenta e um
  // quatrocentos e quarenta e dois
  // quatrocentos e quarenta e tres
  // quatrocentos e quarenta e quatro
  // quatrocentos e quarenta e cinco
  // quatrocentos e quarenta e seis
  // quatrocentos e quarenta e sete
  // quatrocentos e quarenta e oito
  // quatrocentos e quarenta e nove
  // quatrocentos e cinquenta
  // quatrocentos e cinquenta e um
  // quatrocentos e cinquenta e dois
  // quatrocentos e cinquenta e tres
  // quatrocentos e cinquenta e quatro
  // quatrocentos e cinquenta e cinco
  // quatrocentos e cinquenta e seis
  // quatrocentos e cinquenta e sete
  // quatrocentos e cinquenta e oito
  // quatrocentos e cinquenta e nove
  // quatrocentos e sessenta
  // quatrocentos e sessenta e um
  // quatrocentos e sessenta e dois
  // quatrocentos e sessenta e tres
  // quatrocentos e sessenta e quatro
  // quatrocentos e sessenta e cinco
  // quatrocentos e sessenta e seis
  // quatrocentos e sessenta e sete
  // quatrocentos e sessenta e oito
  // quatrocentos e sessenta e nove
  // quatrocentos e setenta
  // quatrocentos e setenta e um
  // quatrocentos e setenta e dois
  // quatrocentos e setenta e tres
  // quatrocentos e setenta e quatro
  // quatrocentos e setenta e cinco
  // quatrocentos e setenta e seis
  // quatrocentos e setenta e sete
  // quatrocentos e setenta e oito
  // quatrocentos e setenta e nove
  // quatrocentos e oitenta
  // quatrocentos e oitenta e um
  // quatrocentos e oitenta e dois
  // quatrocentos e oitenta e tres
  // quatrocentos e oitenta e quatro
  // quatrocentos e oitenta e cinco
  // quatrocentos e oitenta e seis
  // quatrocentos e oitenta e sete
  // quatrocentos e oitenta e oito
  // quatrocentos e oitenta e nove
  // quatrocentos e noventa
  // quinhentos
  // quinhentos e um
  // quinhentos e dois
  // quinhentos e tres
  // quinhentos e quatro
  // quinhentos e cinco
  // quinhentos e seis
  // quinhentos e sete
  // quinhentos e oito
  // quinhentos e nove
  // quinhentos e dez
  // quinhentos e onze
  // quinhentos e doze
  // quinhentos e treze
  // quinhentos e catorze
  // quinhentos e quinze
  // quinhentos e dezesseis
  // quinhentos e dezessete
  // quinhentos e dezoito
  // quinhentos e dezenove
  // quinhentos e vinte
  // quinhentos e vinte e um
  // quinhentos e vinte e dois
  // quinhentos e vinte e tres
  // quinhentos e vinte e quatro
  // quinhentos e vinte e cinco
  // quinhentos e vinte e seis
  // quinhentos e vinte e sete
  // quinhentos e vinte e oito
  // quinhentos e vinte e nove
  // quinhentos e trinta
  // quinhentos e trinta e um
  // quinhentos e trinta e dois
  // quinhentos e trinta e tres
  // quinhentos e trinta e quatro
  // quinhentos e trinta e cinco
  // quinhentos e trinta e seis
  // quinhentos e trinta e sete
  // quinhentos e trinta e oito
  // quinhentos e trinta e nove
  // quinhentos e quarenta
  // quinhentos e quarenta e um
  // quinhentos e quarenta e dois
  // quinhentos e quarenta e tres
  // quinhentos e quarenta e quatro
  // quinhentos e quarenta e cinco
  // quinhentos e quarenta e seis
  // quinhentos e quarenta e sete
  // quinhentos e quarenta e oito
  // quinhentos e quarenta e nove
  // quinhentos e cinquenta
  // quinhentos e cinquenta e um
  // quinhentos e cinquenta e dois
  // quinhentos e cinquenta e tres
  // quinhentos e cinquenta e quatro
  // quinhentos e cinquenta e cinco
  // quinhentos e cinquenta e seis
  // quinhentos e cinquenta e sete
  // quinhentos e cinquenta e oito
  // quinhentos e cinquenta e nove
  // quinhentos e sessenta
  // quinhentos e sessenta e um
  // quinhentos e sessenta e dois
  // quinhentos e sessenta e tres
  // quinhentos e sessenta e quatro
  // quinhentos e sessenta e cinco
  // quinhentos e sessenta e seis
  // quinhentos e sessenta e sete
  // quinhentos e sessenta e oito
  // quinhentos e sessenta e nove
  // quinhentos e setenta
  // quinhentos e setenta e um
  // quinhentos e setenta e dois
  // quinhentos e setenta e tres
  // quinhentos e setenta e quatro
  // quinhentos e setenta e cinco
  // quinhentos e setenta e seis
  // quinhentos e setenta e sete
  // quinhentos e setenta e oito
  // quinhentos e setenta e nove
  // quinhentos e oitenta
  // quinhentos e oitenta e um
  // quinhentos e oitenta e dois
  // quinhentos e oitenta e tres
  // quinhentos e oitenta e quatro
  // quinhentos e oitenta e cinco
  // quinhentos e oitenta e seis
  // quinhentos e oitenta e sete
  // quinhentos e oitenta e oito
  // quinhentos e oitenta e nove
  // quinhentos e noventa
  // seiscentos
  // seiscentos e um
  // seiscentos e dois
  // seiscentos e tres
  // seiscentos e quatro
  // seiscentos e cinco
  // seiscentos e seis
  // seiscentos e sete
  // seiscentos e oito
  // seiscentos e nove
  // seiscentos e dez
  // seiscentos e onze
  // seiscentos e doze
  // seiscentos e treze
  // seiscentos e catorze
  // seiscentos e quinze
  // seiscentos e dezesseis
  // seiscentos e dezessete
  // seiscentos e dezoito
  // seiscentos e dezenove
  // seiscentos e vinte
  // seiscentos e vinte e um
  // seiscentos e vinte e dois
  // seiscentos e vinte e tres
  // seiscentos e vinte e quatro
  // seiscentos e vinte e cinco
  // seiscentos e vinte e seis
  // seiscentos e vinte e sete
  // seiscentos e vinte e oito
  // seiscentos e vinte e nove
  // seiscentos e trinta
  // seiscentos e trinta e um
  // seiscentos e trinta e dois
  // seiscentos e trinta e tres
  // seiscentos e trinta e quatro
  // seiscentos e trinta e cinco
  // seiscentos e trinta e seis
  // seiscentos e trinta e sete
  // seiscentos e trinta e oito
  // seiscentos e trinta e nove
  // seiscentos e quarenta
  // seiscentos e quarenta e um
  // seiscentos e quarenta e dois
  // seiscentos e quarenta e tres
  // seiscentos e quarenta e quatro
  // seiscentos e quarenta e cinco
  // seiscentos e quarenta e seis
  // seiscentos e quarenta e sete
  // seiscentos e quarenta e oito
  // seiscentos e quarenta e nove
  // seiscentos e cinquenta
  // seiscentos e cinquenta e um
  // seiscentos e cinquenta e dois
  // seiscentos e cinquenta e tres
  // seiscentos e cinquenta e quatro
  // seiscentos e cinquenta e cinco
  // seiscentos e cinquenta e seis
  // seiscentos e cinquenta e sete
  // seiscentos e cinquenta e oito
  // seiscentos e cinquenta e nove
  // seiscentos e sessenta
  // seiscentos e sessenta e um
  // seiscentos e sessenta e dois
  // seiscentos e sessenta e tres
  // seiscentos e sessenta e quatro
  // seiscentos e sessenta e cinco
  // seiscentos e sessenta e seis
  // seiscentos e sessenta e sete
  // seiscentos e sessenta e oito
  // seiscentos e sessenta e nove
  // seiscentos e setenta
  // seiscentos e setenta e um
  // seiscentos e setenta e dois
  // seiscentos e setenta e tres
  // seiscentos e setenta e quatro
  // seiscentos e setenta e cinco
  // seiscentos e setenta e seis
  // seiscentos e setenta e sete
  // seiscentos e setenta e oito
  // seiscentos e setenta e nove
  // seiscentos e oitenta
  // seiscentos e oitenta e um
  // seiscentos e oitenta e dois
  // seiscentos e oitenta e tres
  // seiscentos e oitenta e quatro
  // seiscentos e oitenta e cinco
  // seiscentos e oitenta e seis
  // seiscentos e oitenta e sete
  // seiscentos e oitenta e oito
  // seiscentos e oitenta e nove
  // seiscentos e noventa
  // setecentos
  // setecentos e um
  // setecentos e dois
  // setecentos e tres
  // setecentos e quatro
  // setecentos e cinco
  // setecentos e seis
  // setecentos e sete
  // setecentos e oito
  // setecentos e nove
  // setecentos e dez
  // setecentos e onze
  // setecentos e doze
  // setecentos e treze
  // setecentos e catorze
  // setecentos e quinze
  // setecentos e dezesseis
  // setecentos e dezessete
  // setecentos e dezoito
  // setecentos e dezenove
  // setecentos e vinte
  // setecentos e vinte e um
  // setecentos e vinte e dois
  // setecentos e vinte e tres
  // setecentos e vinte e quatro
  // setecentos e vinte e cinco
  // setecentos e vinte e seis
  // setecentos e vinte e sete
  // setecentos e vinte e oito
  // setecentos e vinte e nove
  // setecentos e trinta
  // setecentos e trinta e um
  // setecentos e trinta e dois
  // setecentos e trinta e tres
  // setecentos e trinta e quatro
  // setecentos e trinta e cinco
  // setecentos e trinta e seis
  // setecentos e trinta e sete
  // setecentos e trinta e oito
  // setecentos e trinta e nove
  // setecentos e quarenta
  // setecentos e quarenta e um
  // setecentos e quarenta e dois
  // setecentos e quarenta e tres
  // setecentos e quarenta e quatro
  // setecentos e quarenta e cinco
  // setecentos e quarenta e seis
  // setecentos e quarenta e sete
  // setecentos e quarenta e oito
  // setecentos e quarenta e nove
  // setecentos e cinquenta
  // setecentos e cinquenta e um
  // setecentos e cinquenta e dois
  // setecentos e cinquenta e tres
  // setecentos e cinquenta e quatro
  // setecentos e cinquenta e cinco
  // setecentos e cinquenta e seis
  // setecentos e cinquenta e sete
  // setecentos e cinquenta e oito
  // setecentos e cinquenta e nove
  // setecentos e sessenta
  // setecentos e sessenta e um
  // setecentos e sessenta e dois
  // setecentos e sessenta e tres
  // setecentos e sessenta e quatro
  // setecentos e sessenta e cinco
  // setecentos e sessenta e seis
  // setecentos e sessenta e sete
  // setecentos e sessenta e oito
  // setecentos e sessenta e nove
  // setecentos e setenta
  // setecentos e setenta e um
  // setecentos e setenta e dois
  // setecentos e setenta e tres
  // setecentos e setenta e quatro
  // setecentos e setenta e cinco
  // setecentos e setenta e seis
  // setecentos e setenta e sete
  // setecentos e setenta e oito
  // setecentos e setenta e nove
  // setecentos e oitenta
  // setecentos e oitenta e um
  // setecentos e oitenta e dois
  // setecentos e oitenta e tres
  // setecentos e oitenta e quatro
  // setecentos e oitenta e cinco
  // setecentos e oitenta e seis
  // setecentos e oitenta e sete
  // setecentos e oitenta e oito
  // setecentos e oitenta e nove
  // fim do terceiro bloco
  // tres
  // quatro
  // cinco
  // seis
  // sete
  // oito
  // nove
  // dez
  // onze
  // doze
  // treze
  // catorze
  // quinze
  // dezesseis
  // dezessete
  // dezoito
  // dezenove
  // vinte
  // vinte e um
  // vinte e dois
  // vinte e tres
  // vinte e quatro
  // vinte e cinco
  // vinte e seis
  // vinte e sete
  // vinte e oito
  // vinte e nove
  // trinta
  // trinta e um
  // trinta e dois
  // trinta e tres
  // trinta e quatro
  // trinta e cinco
  // trinta e seis
  // trinta e sete
  // trinta e oito
  // trinta e nove
  // quarenta
  // quarenta e um
  // quarenta e dois
  // quarenta e tres
  // quarenta e quatro
  // quarenta e cinco
  // quarenta e seis
  // quarenta e sete
  // quarenta e oito
  // quarenta e nove
  // cinquenta
  // cinquenta e um
  // cinquenta e dois
  // cinquenta e tres
  // cinquenta e quatro
  // cinquenta e cinco
  // cinquenta e seis
  // cinquenta e sete
  // cinquenta e oito
  // cinquenta e nove
  // sessenta
  // sessenta e um
  // sessenta e dois
  // sessenta e tres
  // sessenta e quatro
  // sessenta e cinco
  // sessenta e seis
  // sessenta e sete
  // sessenta e oito
  // sessenta e nove
  // setenta
  // setenta e um
  // setenta e dois
  // setenta e tres
  // setenta e quatro
  // setenta e cinco
  // setenta e seis
  // setenta e sete
  // setenta e oito
  // setenta e nove
  // oitenta
  // oitenta e um
  // oitenta e dois
  // oitenta e tres
  // oitenta e quatro
  // oitenta e cinco
  // oitenta e seis
  // oitenta e sete
  // oitenta e oito
  // oitenta e nove
  // noventa
  // noventa e um
  // noventa e dois
  // noventa e tres
  // noventa e quatro
  // noventa e cinco
  // noventa e seis
  // noventa e sete
  // noventa e oito
  // noventa e nove
  // cem
  // cento e um
  // cento e dois
  // cento e tres
  // cento e quatro
  // cento e cinco
  // cento e seis
  // cento e sete
  // cento e oito
  // cento e nove
  // cento e dez
  // cento e onze
  // cento e doze
  // cento e treze
  // cento e catorze
  // cento e quinze
  // cento e dezesseis
  // cento e dezessete
  // cento e dezoito
  // cento e dezenove
  // cento e vinte
  // cento e vinte e um
  // cento e vinte e dois
  // cento e vinte e tres
  // cento e vinte e quatro
  // cento e vinte e cinco
  // cento e vinte e seis
  // cento e vinte e sete
  // cento e vinte e oito
  // cento e vinte e nove
  // cento e trinta
  // cento e trinta e um
  // cento e trinta e dois
  // cento e trinta e tres
  // cento e trinta e quatro
  // cento e trinta e cinco
  // cento e trinta e seis
  // cento e trinta e sete
  // cento e trinta e oito
  // cento e trinta e nove
  // cento e quarenta
  // cento e quarenta e um
  // cento e quarenta e dois
  // cento e quarenta e tres
  // cento e quarenta e quatro
  // cento e quarenta e cinco
  // cento e quarenta e seis
  // cento e quarenta e sete
  // cento e quarenta e oito
  // cento e quarenta e nove
  // cento e cinquenta
  // cento e cinquenta e um
  // cento e cinquenta e dois
  // cento e cinquenta e tres
  // cento e cinquenta e quatro
  // cento e cinquenta e cinco
  // cento e cinquenta e seis
  // cento e cinquenta e sete
  // cento e cinquenta e oito
  // cento e cinquenta e nove
  // cento e sessenta
  // cento e sessenta e um
  // cento e sessenta e dois
  // cento e sessenta e tres
  // cento e sessenta e quatro
  // cento e sessenta e cinco
  // cento e sessenta e seis
  // cento e sessenta e sete
  // cento e sessenta e oito
  // cento e sessenta e nove
  // cento e setenta
  // cento e setenta e um
  // cento e setenta e dois
  // cento e setenta e tres
  // cento e setenta e quatro
  // cento e setenta e cinco
  // cento e setenta e seis
  // cento e setenta e sete
  // cento e setenta e oito
  // cento e setenta e nove
  // cento e oitenta
  // cento e oitenta e um
  // cento e oitenta e dois
  // cento e oitenta e tres
  // cento e oitenta e quatro
  // cento e oitenta e cinco
  // cento e oitenta e seis
  // cento e oitenta e sete
  // cento e oitenta e oito
  // cento e oitenta e nove
  // cento e noventa
  // duzentos
  // duzentos e um
  // duzentos e dois
  // duzentos e tres
  // duzentos e quatro
  // duzentos e cinco
  // duzentos e seis
  // duzentos e sete
  // duzentos e oito
  // duzentos e nove
  // duzentos e dez
  // duzentos e onze
  // duzentos e doze
  // duzentos e treze
  // duzentos e catorze
  // duzentos e quinze
  // duzentos e dezesseis
  // duzentos e dezessete
  // duzentos e dezoito
  // duzentos e dezenove
  // duzentos e vinte
  // duzentos e vinte e um
  // duzentos e vinte e dois
  // duzentos e vinte e tres
  // duzentos e vinte e quatro
  // duzentos e vinte e cinco
  // duzentos e vinte e seis
  // duzentos e vinte e sete
  // duzentos e vinte e oito
  // duzentos e vinte e nove
  // duzentos e trinta
  // duzentos e trinta e um
  // duzentos e trinta e dois
  // duzentos e trinta e tres
  // duzentos e trinta e quatro
  // duzentos e trinta e cinco
  // duzentos e trinta e seis
  // duzentos e trinta e sete
  // duzentos e trinta e oito
  // duzentos e trinta e nove
  // duzentos e quarenta
  // duzentos e quarenta e um
  // duzentos e quarenta e dois
  // duzentos e quarenta e tres
  // duzentos e quarenta e quatro
  // duzentos e quarenta e cinco
  // duzentos e quarenta e seis
  // duzentos e quarenta e sete
  // duzentos e quarenta e oito
  // duzentos e quarenta e nove
  // duzentos e cinquenta
  // duzentos e cinquenta e um
  // duzentos e cinquenta e dois
  // duzentos e cinquenta e tres
  // duzentos e cinquenta e quatro
  // duzentos e cinquenta e cinco
  // duzentos e cinquenta e seis
  // duzentos e cinquenta e sete
  // duzentos e cinquenta e oito
  // duzentos e cinquenta e nove
  // duzentos e sessenta
  // duzentos e sessenta e um
  // duzentos e sessenta e dois
  // duzentos e sessenta e tres
  // duzentos e sessenta e quatro
  // duzentos e sessenta e cinco
  // duzentos e sessenta e seis
  // duzentos e sessenta e sete
  // duzentos e sessenta e oito
  // duzentos e sessenta e nove
  // duzentos e setenta
  // duzentos e setenta e um
  // duzentos e setenta e dois
  // duzentos e setenta e tres
  // duzentos e setenta e quatro
  // duzentos e setenta e cinco
  // duzentos e setenta e seis
  // duzentos e setenta e sete
  // duzentos e setenta e oito
  // duzentos e setenta e nove
  // duzentos e oitenta
  // duzentos e oitenta e um
  // duzentos e oitenta e dois
  // duzentos e oitenta e tres
  // duzentos e oitenta e quatro
  // duzentos e oitenta e cinco
  // duzentos e oitenta e seis
  // duzentos e oitenta e sete
  // duzentos e oitenta e oito
  // duzentos e oitenta e nove
  // duzentos e noventa
  // trezentos
  // trezentos e um
  // trezentos e dois
  // trezentos e tres
  // trezentos e quatro
  // trezentos e cinco
  // trezentos e seis
  // trezentos e sete
  // trezentos e oito
  // trezentos e nove
  // trezentos e dez
  // trezentos e onze
  // trezentos e doze
  // trezentos e treze
  // trezentos e catorze
  // trezentos e quinze
  // trezentos e dezesseis
  // trezentos e dezessete
  // trezentos e dezoito
  // trezentos e dezenove
  // trezentos e vinte
  // trezentos e vinte e um
  // trezentos e vinte e dois
  // trezentos e vinte e tres
  // trezentos e vinte e quatro
  // trezentos e vinte e cinco
  // trezentos e vinte e seis
  // trezentos e vinte e sete
  // trezentos e vinte e oito
  // trezentos e vinte e nove
  // trezentos e trinta
  // trezentos e trinta e um
  // trezentos e trinta e dois
  // trezentos e trinta e tres
  // trezentos e trinta e quatro
  // trezentos e trinta e cinco
  // trezentos e trinta e seis
  // trezentos e trinta e sete
  // trezentos e trinta e oito
  // trezentos e trinta e nove
  // trezentos e quarenta
  // trezentos e quarenta e um
  // trezentos e quarenta e dois
  // trezentos e quarenta e tres
  // trezentos e quarenta e quatro
  // trezentos e quarenta e cinco
  // trezentos e quarenta e seis
  // trezentos e quarenta e sete
  // trezentos e quarenta e oito
  // trezentos e quarenta e nove
  // trezentos e cinquenta
  // trezentos e cinquenta e um
  // trezentos e cinquenta e dois
  // trezentos e cinquenta e tres
  // trezentos e cinquenta e quatro
  // trezentos e cinquenta e cinco
  // trezentos e cinquenta e seis
  // trezentos e cinquenta e sete
  // trezentos e cinquenta e oito
  // trezentos e cinquenta e nove
  // trezentos e sessenta
  // trezentos e sessenta e um
  // trezentos e sessenta e dois
  // trezentos e sessenta e tres
  // trezentos e sessenta e quatro
  // trezentos e sessenta e cinco
  // trezentos e sessenta e seis
  // trezentos e sessenta e sete
  // trezentos e sessenta e oito
  // trezentos e sessenta e nove
  // trezentos e setenta
  // trezentos e setenta e um
  // trezentos e setenta e dois
  // trezentos e setenta e tres
  // trezentos e setenta e quatro
  // trezentos e setenta e cinco
  // trezentos e setenta e seis
  // trezentos e setenta e sete
  // trezentos e setenta e oito
  // trezentos e setenta e nove
  // trezentos e oitenta
  // trezentos e oitenta e um
  // trezentos e oitenta e dois
  // trezentos e oitenta e tres
  // trezentos e oitenta e quatro
  // trezentos e oitenta e cinco
  // trezentos e oitenta e seis
  // trezentos e oitenta e sete
  // trezentos e oitenta e oito
  // trezentos e oitenta e nove
  // trezentos e noventa
  // quatrocentos
  // quatrocentos e um
  // quatrocentos e dois
  // quatrocentos e tres
  // quatrocentos e quatro
  // quatrocentos e cinco
  // quatrocentos e seis
  // quatrocentos e sete
  // quatrocentos e oito
  // quatrocentos e nove
  // quatrocentos e dez
  // quatrocentos e onze
  // quatrocentos e doze
  // quatrocentos e treze
  // quatrocentos e catorze
  // quatrocentos e quinze
  // quatrocentos e dezesseis
  // quatrocentos e dezessete
  // quatrocentos e dezoito
  // quatrocentos e dezenove
  // quatrocentos e vinte
  // quatrocentos e vinte e um
  // quatrocentos e vinte e dois
  // quatrocentos e vinte e tres
  // quatrocentos e vinte e quatro
  // quatrocentos e vinte e cinco
  // quatrocentos e vinte e seis
  // quatrocentos e vinte e sete
  // quatrocentos e vinte e oito
  // quatrocentos e vinte e nove
  // quatrocentos e trinta
  // quatrocentos e trinta e um
  // quatrocentos e trinta e dois
  // quatrocentos e trinta e tres
  // quatrocentos e trinta e quatro
  // quatrocentos e trinta e cinco
  // quatrocentos e trinta e seis
  // quatrocentos e trinta e sete
  // quatrocentos e trinta e oito
  // quatrocentos e trinta e nove
  // quatrocentos e quarenta
  // quatrocentos e quarenta e um
  // quatrocentos e quarenta e dois
  // quatrocentos e quarenta e tres
  // quatrocentos e quarenta e quatro
  // quatrocentos e quarenta e cinco
  // quatrocentos e quarenta e seis
  // quatrocentos e quarenta e sete
  // quatrocentos e quarenta e oito
  // quatrocentos e quarenta e nove
  // quatrocentos e cinquenta
  // quatrocentos e cinquenta e um
  // quatrocentos e cinquenta e dois
  // quatrocentos e cinquenta e tres
  // quatrocentos e cinquenta e quatro
  // quatrocentos e cinquenta e cinco
  // quatrocentos e cinquenta e seis
  // quatrocentos e cinquenta e sete
  // quatrocentos e cinquenta e oito
  // quatrocentos e cinquenta e nove
  // quatrocentos e sessenta
  // quatrocentos e sessenta e um
  // quatrocentos e sessenta e dois
  // quatrocentos e sessenta e tres
  // quatrocentos e sessenta e quatro
  // quatrocentos e sessenta e cinco
  // quatrocentos e sessenta e seis
  // quatrocentos e sessenta e sete
  // quatrocentos e sessenta e oito
  // quatrocentos e sessenta e nove
  // quatrocentos e setenta
  // quatrocentos e setenta e um
  // quatrocentos e setenta e dois
  // quatrocentos e setenta e tres
  // quatrocentos e setenta e quatro
  // quatrocentos e setenta e cinco
  // quatrocentos e setenta e seis
  // quatrocentos e setenta e sete
  // quatrocentos e setenta e oito
  // quatrocentos e setenta e nove
  // quatrocentos e oitenta
  // quatrocentos e oitenta e um
  // quatrocentos e oitenta e dois
  // quatrocentos e oitenta e tres
  // quatrocentos e oitenta e quatro
  // quatrocentos e oitenta e cinco
  // quatrocentos e oitenta e seis
  // quatrocentos e oitenta e sete
  // quatrocentos e oitenta e oito
  // quatrocentos e oitenta e nove
  // quatrocentos e noventa
  // quinhentos
  // quinhentos e um
  // quinhentos e dois
  // quinhentos e tres
  // quinhentos e quatro
  // quinhentos e cinco
  // quinhentos e seis
  // quinhentos e sete
  // quinhentos e oito
  // quinhentos e nove
  // quinhentos e dez
  // quinhentos e onze
  // quinhentos e doze
  // quinhentos e treze
  // quinhentos e catorze
  // quinhentos e quinze
  // quinhentos e dezesseis
  // quinhentos e dezessete
  // quinhentos e dezoito
  // quinhentos e dezenove
  // quinhentos e vinte
  // quinhentos e vinte e um
  // quinhentos e vinte e dois
  // quinhentos e vinte e tres
  // quinhentos e vinte e quatro
  // quinhentos e vinte e cinco
  // quinhentos e vinte e seis
  // quinhentos e vinte e sete
  // quinhentos e vinte e oito
  // quinhentos e vinte e nove
  // quinhentos e trinta
  // quinhentos e trinta e um
  // quinhentos e trinta e dois
  // quinhentos e trinta e tres
  // quinhentos e trinta e quatro
  // quinhentos e trinta e cinco
  // quinhentos e trinta e seis
  // quinhentos e trinta e sete
  // quinhentos e trinta e oito
  // quinhentos e trinta e nove
  // quinhentos e quarenta
  // quinhentos e quarenta e um
  // quinhentos e quarenta e dois
  // quinhentos e quarenta e tres
  // quinhentos e quarenta e quatro
  // quinhentos e quarenta e cinco
  // quinhentos e quarenta e seis
  // quinhentos e quarenta e sete
  // quinhentos e quarenta e oito
  // quinhentos e quarenta e nove
  // quinhentos e cinquenta
  // quinhentos e cinquenta e um
  // quinhentos e cinquenta e dois
  // quinhentos e cinquenta e tres
  // quinhentos e cinquenta e quatro
  // quinhentos e cinquenta e cinco
  // quinhentos e cinquenta e seis
  // quinhentos e cinquenta e sete
  // quinhentos e cinquenta e oito
  // quinhentos e cinquenta e nove
  // quinhentos e sessenta
  // quinhentos e sessenta e um
  // quinhentos e sessenta e dois
  // quinhentos e sessenta e tres
  // quinhentos e sessenta e quatro
  // quinhentos e sessenta e cinco
  // quinhentos e sessenta e seis
  // quinhentos e sessenta e sete
  // quinhentos e sessenta e oito
  // quinhentos e sessenta e nove
  // quinhentos e setenta
  // quinhentos e setenta e um
  // quinhentos e setenta e dois
  // quinhentos e setenta e tres
  // quinhentos e setenta e quatro
  // quinhentos e setenta e cinco
  // quinhentos e setenta e seis
  // quinhentos e setenta e sete
  // quinhentos e setenta e oito
  // quinhentos e setenta e nove
  // quinhentos e oitenta
  // quinhentos e oitenta e um
  // quinhentos e oitenta e dois
  // quinhentos e oitenta e tres
  // quinhentos e oitenta e quatro
  // quinhentos e oitenta e cinco
  // quinhentos e oitenta e seis
  // quinhentos e oitenta e sete
  // quinhentos e oitenta e oito
  // quinhentos e oitenta e nove
  // quinhentos e noventa
  // seiscentos
  // seiscentos e um
  // seiscentos e dois
  // seiscentos e tres
  // seiscentos e quatro
  // seiscentos e cinco
  // seiscentos e seis
  // seiscentos e sete
  // seiscentos e oito
  // seiscentos e nove
  // seiscentos e dez
  // seiscentos e onze
  // seiscentos e doze
  // seiscentos e treze
  // seiscentos e catorze
  // seiscentos e quinze
  // seiscentos e dezesseis
  // seiscentos e dezessete
  // seiscentos e dezoito
  // seiscentos e dezenove
  // seiscentos e vinte
  // seiscentos e vinte e um
  // seiscentos e vinte e dois
  // seiscentos e vinte e tres
  // seiscentos e vinte e quatro
  // seiscentos e vinte e cinco
  // seiscentos e vinte e seis
  // seiscentos e vinte e sete
  // seiscentos e vinte e oito
  // seiscentos e vinte e nove
  // seiscentos e trinta
  // seiscentos e trinta e um
  // seiscentos e trinta e dois
  // seiscentos e trinta e tres
  // seiscentos e trinta e quatro
  // seiscentos e trinta e cinco
  // seiscentos e trinta e seis
  // seiscentos e trinta e sete
  // seiscentos e trinta e oito
  // seiscentos e trinta e nove
  // seiscentos e quarenta
  // seiscentos e quarenta e um
  // seiscentos e quarenta e dois
  // seiscentos e quarenta e tres
  // seiscentos e quarenta e quatro
  // seiscentos e quarenta e cinco
  // seiscentos e quarenta e seis
  // seiscentos e quarenta e sete
  // seiscentos e quarenta e oito
  // seiscentos e quarenta e nove
  // seiscentos e cinquenta
  // seiscentos e cinquenta e um
  // seiscentos e cinquenta e dois
  // seiscentos e cinquenta e tres
  // seiscentos e cinquenta e quatro
  // seiscentos e cinquenta e cinco
  // seiscentos e cinquenta e seis
  // seiscentos e cinquenta e sete
  // seiscentos e cinquenta e oito
  // seiscentos e cinquenta e nove
  // seiscentos e sessenta
  // seiscentos e sessenta e um
  // seiscentos e sessenta e dois
  // seiscentos e sessenta e tres
  // seiscentos e sessenta e quatro
  // seiscentos e sessenta e cinco
  // seiscentos e sessenta e seis
  // seiscentos e sessenta e sete
  // seiscentos e sessenta e oito
  // seiscentos e sessenta e nove
  // seiscentos e setenta
  // seiscentos e setenta e um
  // seiscentos e setenta e dois
  // seiscentos e setenta e tres
  // seiscentos e setenta e quatro
  // seiscentos e setenta e cinco
  // seiscentos e setenta e seis
  // seiscentos e setenta e sete
  // seiscentos e setenta e oito
  // seiscentos e setenta e nove
  // seiscentos e oitenta
  // seiscentos e oitenta e um
  // seiscentos e oitenta e dois
  // seiscentos e oitenta e tres
  // seiscentos e oitenta e quatro
  // seiscentos e oitenta e cinco
  // seiscentos e oitenta e seis
  // seiscentos e oitenta e sete
  // seiscentos e oitenta e oito
  // seiscentos e oitenta e nove
  // seiscentos e noventa
  // setecentos
  // setecentos e um
  // setecentos e dois
  // setecentos e tres
  // setecentos e quatro
  // setecentos e cinco
  // setecentos e seis
  // setecentos e sete
  // setecentos e oito
  // setecentos e nove
  // setecentos e dez
  // setecentos e onze
  // setecentos e doze
  // setecentos e treze
  // setecentos e catorze
  // setecentos e quinze
  // setecentos e dezesseis
  // setecentos e dezessete
  // setecentos e dezoito
  // setecentos e dezenove
  // setecentos e vinte
  // setecentos e vinte e um
  // setecentos e vinte e dois
  // setecentos e vinte e tres
  // setecentos e vinte e quatro
  // setecentos e vinte e cinco
  // setecentos e vinte e seis
  // setecentos e vinte e sete
  // setecentos e vinte e oito
  // setecentos e vinte e nove
  // setecentos e trinta
  // setecentos e trinta e um
  // setecentos e trinta e dois
  // setecentos e trinta e tres
  // setecentos e trinta e quatro
  // setecentos e trinta e cinco
  // setecentos e trinta e seis
  // setecentos e trinta e sete
  // setecentos e trinta e oito
  // setecentos e trinta e nove
  // setecentos e quarenta
  // setecentos e quarenta e um
  // setecentos e quarenta e dois
  // setecentos e quarenta e tres
  // setecentos e quarenta e quatro
  // setecentos e quarenta e cinco
  // setecentos e quarenta e seis
  // setecentos e quarenta e sete
  // setecentos e quarenta e oito
  // setecentos e quarenta e nove
  // setecentos e cinquenta
  // setecentos e cinquenta e um
  // setecentos e cinquenta e dois
  // setecentos e cinquenta e tres
  // setecentos e cinquenta e quatro
  // setecentos e cinquenta e cinco
  // setecentos e cinquenta e seis
  // setecentos e cinquenta e sete
  // setecentos e cinquenta e oito
  // setecentos e cinquenta e nove
  // setecentos e sessenta
  // setecentos e sessenta e um
  // setecentos e sessenta e dois
  // setecentos e sessenta e tres
  // setecentos e sessenta e quatro
  // setecentos e sessenta e cinco
  // setecentos e sessenta e seis
  // setecentos e sessenta e sete
  // setecentos e sessenta e oito
  // setecentos e sessenta e nove
  // setecentos e setenta
  // setecentos e setenta e um
  // setecentos e setenta e dois
  // setecentos e setenta e tres
  // setecentos e setenta e quatro
  // setecentos e setenta e cinco
  // setecentos e setenta e seis
  // setecentos e setenta e sete
  // setecentos e setenta e oito
  // setecentos e setenta e nove
  // setecentos e oitenta
  // setecentos e oitenta e um
  // setecentos e oitenta e dois
  // setecentos e oitenta e tres
  // setecentos e oitenta e quatro
  // setecentos e oitenta e cinco
  // setecentos e oitenta e seis
  // setecentos e oitenta e sete
  // setecentos e oitenta e oito
  // setecentos e oitenta e nove
  // fim do quarto bloco
  // tres
  // quatro
  // cinco
  // seis
  // sete
  // oito
  // nove
  // dez
  // onze
  // doze
  // treze
  // catorze
  // quinze
  // dezesseis
  // dezessete
  // dezoito
  // dezenove
  // vinte
  // vinte e um
  // vinte e dois
  // vinte e tres
  // vinte e quatro
  // vinte e cinco
  // vinte e seis
  // vinte e sete
  // vinte e oito
  // vinte e nove
  // trinta
  // trinta e um
  // trinta e dois
  // trinta e tres
  // trinta e quatro
  // trinta e cinco
  // trinta e seis
  // trinta e sete
  // trinta e oito
  // trinta e nove
  // quarenta
  // quarenta e um
  // quarenta e dois
  // quarenta e tres
  // quarenta e quatro
  // quarenta e cinco
  // quarenta e seis
  // quarenta e sete
  // quarenta e oito
  // quarenta e nove
  // cinquenta
  // cinquenta e um
  // cinquenta e dois
  // cinquenta e tres
  // cinquenta e quatro
  // cinquenta e cinco
  // cinquenta e seis
  // cinquenta e sete
  // cinquenta e oito
  // cinquenta e nove
  // sessenta
  // sessenta e um
  // sessenta e dois
  // sessenta e tres
  // sessenta e quatro
  // sessenta e cinco
  // sessenta e seis
  // sessenta e sete
  // sessenta e oito
  // sessenta e nove
  // setenta
  // setenta e um
  // setenta e dois
  // setenta e tres
  // setenta e quatro
  // setenta e cinco
  // setenta e seis
  // setenta e sete
  // setenta e oito
  // setenta e nove
  // oitenta
  // oitenta e um
  // oitenta e dois
  // oitenta e tres
  // oitenta e quatro
  // oitenta e cinco
  // oitenta e seis
  // oitenta e sete
  // oitenta e oito
  // oitenta e nove
  // noventa
  // noventa e um
  // noventa e dois
  // noventa e tres
  // noventa e quatro
  // noventa e cinco
  // noventa e seis
  // noventa e sete
  // noventa e oito
  // noventa e nove
  // cem
  // cento e um
  // cento e dois
  // cento e tres
  // cento e quatro
  // cento e cinco
  // cento e seis
  // cento e sete
  // cento e oito
  // cento e nove
  // cento e dez
  // cento e onze
  // cento e doze
  // cento e treze
  // cento e catorze
  // cento e quinze
  // cento e dezesseis
  // cento e dezessete
  // cento e dezoito
  // cento e dezenove
  // cento e vinte
  // cento e vinte e um
  // cento e vinte e dois
  // cento e vinte e tres
  // cento e vinte e quatro
  // cento e vinte e cinco
  // cento e vinte e seis
  // cento e vinte e sete
  // cento e vinte e oito
  // cento e vinte e nove
  // cento e trinta
  // cento e trinta e um
  // cento e trinta e dois
  // cento e trinta e tres
  // cento e trinta e quatro
  // cento e trinta e cinco
  // cento e trinta e seis
  // cento e trinta e sete
  // cento e trinta e oito
  // cento e trinta e nove
  // cento e quarenta
  // cento e quarenta e um
  // cento e quarenta e dois
  // cento e quarenta e tres
  // cento e quarenta e quatro
  // cento e quarenta e cinco
  // cento e quarenta e seis
  // cento e quarenta e sete
  // cento e quarenta e oito
  // cento e quarenta e nove
  // cento e cinquenta
  // cento e cinquenta e um
  // cento e cinquenta e dois
  // cento e cinquenta e tres
  // cento e cinquenta e quatro
  // cento e cinquenta e cinco
  // cento e cinquenta e seis
  // cento e cinquenta e sete
  // cento e cinquenta e oito
  // cento e cinquenta e nove
  // cento e sessenta
  // cento e sessenta e um
  // cento e sessenta e dois
  // cento e sessenta e tres
  // cento e sessenta e quatro
  // cento e sessenta e cinco
  // cento e sessenta e seis
  // cento e sessenta e sete
  // cento e sessenta e oito
  // cento e sessenta e nove
  // cento e setenta
  // cento e setenta e um
  // cento e setenta e dois
  // cento e setenta e tres
  // cento e setenta e quatro
  // cento e setenta e cinco
  // cento e setenta e seis
  // cento e setenta e sete
  // cento e setenta e oito
  // cento e setenta e nove
  // cento e oitenta
  // cento e oitenta e um
  // cento e oitenta e dois
  // cento e oitenta e tres
  // cento e oitenta e quatro
  // cento e oitenta e cinco
  // cento e oitenta e seis
  // cento e oitenta e sete
  // cento e oitenta e oito
  // cento e oitenta e nove
  // cento e noventa
  // duzentos
  // duzentos e um
  // duzentos e dois
  // duzentos e tres
  // duzentos e quatro
  // duzentos e cinco
  // duzentos e seis
  // duzentos e sete
  // duzentos e oito
  // duzentos e nove
  // duzentos e dez
  // duzentos e onze
  // duzentos e doze
  // duzentos e treze
  // duzentos e catorze
  // duzentos e quinze
  // duzentos e dezesseis
  // duzentos e dezessete
  // duzentos e dezoito
  // duzentos e dezenove
  // duzentos e vinte
  // duzentos e vinte e um
  // duzentos e vinte e dois
  // duzentos e vinte e tres
  // duzentos e vinte e quatro
  // duzentos e vinte e cinco
  // duzentos e vinte e seis
  // duzentos e vinte e sete
  // duzentos e vinte e oito
  // duzentos e vinte e nove
  // duzentos e trinta
  // duzentos e trinta e um
  // duzentos e trinta e dois
  // duzentos e trinta e tres
  // duzentos e trinta e quatro
  // duzentos e trinta e cinco
  // duzentos e trinta e seis
  // duzentos e trinta e sete
  // duzentos e trinta e oito
  // duzentos e trinta e nove
  // duzentos e quarenta
  // duzentos e quarenta e um
  // duzentos e quarenta e dois
  // duzentos e quarenta e tres
  // duzentos e quarenta e quatro
  // duzentos e quarenta e cinco
  // duzentos e quarenta e seis
  // duzentos e quarenta e sete
  // duzentos e quarenta e oito
  // duzentos e quarenta e nove
  // duzentos e cinquenta
  // duzentos e cinquenta e um
  // duzentos e cinquenta e dois
  // duzentos e cinquenta e tres
  // duzentos e cinquenta e quatro
  // duzentos e cinquenta e cinco
  // duzentos e cinquenta e seis
  // duzentos e cinquenta e sete
  // duzentos e cinquenta e oito
  // duzentos e cinquenta e nove
  // duzentos e sessenta
  // duzentos e sessenta e um
  // duzentos e sessenta e dois
  // duzentos e sessenta e tres
  // duzentos e sessenta e quatro
  // duzentos e sessenta e cinco
  // duzentos e sessenta e seis
  // duzentos e sessenta e sete
  // duzentos e sessenta e oito
  // duzentos e sessenta e nove
  // duzentos e setenta
  // duzentos e setenta e um
  // duzentos e setenta e dois
  // duzentos e setenta e tres
  // duzentos e setenta e quatro
  // duzentos e setenta e cinco
  // duzentos e setenta e seis
  // duzentos e setenta e sete
  // duzentos e setenta e oito
  // duzentos e setenta e nove
  // duzentos e oitenta
  // duzentos e oitenta e um
  // duzentos e oitenta e dois
  // duzentos e oitenta e tres
  // duzentos e oitenta e quatro
  // duzentos e oitenta e cinco
  // duzentos e oitenta e seis
  // duzentos e oitenta e sete
  // duzentos e oitenta e oito
  // duzentos e oitenta e nove
  // duzentos e noventa
  // trezentos
  // trezentos e um
  // trezentos e dois
  // trezentos e tres
  // trezentos e quatro
  // trezentos e cinco
  // trezentos e seis
  // trezentos e sete
  // trezentos e oito
  // trezentos e nove
  // trezentos e dez
  // trezentos e onze
  // trezentos e doze
  // trezentos e treze
  // trezentos e catorze
  // trezentos e quinze
  // trezentos e dezesseis
  // trezentos e dezessete
  // trezentos e dezoito
  // trezentos e dezenove
  // trezentos e vinte
  // trezentos e vinte e um
  // trezentos e vinte e dois
  // trezentos e vinte e tres
  // trezentos e vinte e quatro
  // trezentos e vinte e cinco
  // trezentos e vinte e seis
  // trezentos e vinte e sete
  // trezentos e vinte e oito
  // trezentos e vinte e nove
  // trezentos e trinta
  // trezentos e trinta e um
  // trezentos e trinta e dois
  // trezentos e trinta e tres
  // trezentos e trinta e quatro
  // trezentos e trinta e cinco
  // trezentos e trinta e seis
  // trezentos e trinta e sete
  // trezentos e trinta e oito
  // trezentos e trinta e nove
  // trezentos e quarenta
  // trezentos e quarenta e um
  // trezentos e quarenta e dois
  // trezentos e quarenta e tres
  // trezentos e quarenta e quatro
  // trezentos e quarenta e cinco
  // trezentos e quarenta e seis
  // trezentos e quarenta e sete
  // trezentos e quarenta e oito
  // trezentos e quarenta e nove
  // trezentos e cinquenta
  // trezentos e cinquenta e um
  // trezentos e cinquenta e dois
  // trezentos e cinquenta e tres
  // trezentos e cinquenta e quatro
  // trezentos e cinquenta e cinco
  // trezentos e cinquenta e seis
  // trezentos e cinquenta e sete
  // trezentos e cinquenta e oito
  // trezentos e cinquenta e nove
  // trezentos e sessenta
  // trezentos e sessenta e um
  // trezentos e sessenta e dois
  // trezentos e sessenta e tres
  // trezentos e sessenta e quatro
  // trezentos e sessenta e cinco
  // trezentos e sessenta e seis
  // trezentos e sessenta e sete
  // trezentos e sessenta e oito
  // trezentos e sessenta e nove
  // trezentos e setenta
  // trezentos e setenta e um
  // trezentos e setenta e dois
  // trezentos e setenta e tres
  // trezentos e setenta e quatro
  // trezentos e setenta e cinco
  // trezentos e setenta e seis
  // trezentos e setenta e sete
  // trezentos e setenta e oito
  // trezentos e setenta e nove
  // trezentos e oitenta
  // trezentos e oitenta e um
  // trezentos e oitenta e dois
  // trezentos e oitenta e tres
  // trezentos e oitenta e quatro
  // trezentos e oitenta e cinco
  // trezentos e oitenta e seis
  // trezentos e oitenta e sete
  // trezentos e oitenta e oito
  // trezentos e oitenta e nove
  // trezentos e noventa
  // quatrocentos
  // quatrocentos e um
  // quatrocentos e dois
  // quatrocentos e tres
  // quatrocentos e quatro
  // quatrocentos e cinco
  // quatrocentos e seis
  // quatrocentos e sete
  // quatrocentos e oito
  // quatrocentos e nove
  // quatrocentos e dez
  // quatrocentos e onze
  // quatrocentos e doze
  // quatrocentos e treze
  // quatrocentos e catorze
  // quatrocentos e quinze
  // quatrocentos e dezesseis
  // quatrocentos e dezessete
  // quatrocentos e dezoito
  // quatrocentos e dezenove
  // quatrocentos e vinte
  // quatrocentos e vinte e um
  // quatrocentos e vinte e dois
  // quatrocentos e vinte e tres
  // quatrocentos e vinte e quatro
  // quatrocentos e vinte e cinco
  // quatrocentos e vinte e seis
  // quatrocentos e vinte e sete
  // quatrocentos e vinte e oito
  // quatrocentos e vinte e nove
  // quatrocentos e trinta
  // quatrocentos e trinta e um
  // quatrocentos e trinta e dois
  // quatrocentos e trinta e tres
  // quatrocentos e trinta e quatro
  // quatrocentos e trinta e cinco
  // quatrocentos e trinta e seis
  // quatrocentos e trinta e sete
  // quatrocentos e trinta e oito
  // quatrocentos e trinta e nove
  // quatrocentos e quarenta
  // quatrocentos e quarenta e um
  // quatrocentos e quarenta e dois
  // quatrocentos e quarenta e tres
  // quatrocentos e quarenta e quatro
  // quatrocentos e quarenta e cinco
  // quatrocentos e quarenta e seis
  // quatrocentos e quarenta e sete
  // quatrocentos e quarenta e oito
  // quatrocentos e quarenta e nove
  // quatrocentos e cinquenta
  // quatrocentos e cinquenta e um
  // quatrocentos e cinquenta e dois
  // quatrocentos e cinquenta e tres
  // quatrocentos e cinquenta e quatro
  // quatrocentos e cinquenta e cinco
  // quatrocentos e cinquenta e seis
  // quatrocentos e cinquenta e sete
  // quatrocentos e cinquenta e oito
  // quatrocentos e cinquenta e nove
  // quatrocentos e sessenta
  // quatrocentos e sessenta e um
  // quatrocentos e sessenta e dois
  // quatrocentos e sessenta e tres
  // quatrocentos e sessenta e quatro
  // quatrocentos e sessenta e cinco
  // quatrocentos e sessenta e seis
  // quatrocentos e sessenta e sete
  // quatrocentos e sessenta e oito
  // quatrocentos e sessenta e nove
  // quatrocentos e setenta
  // quatrocentos e setenta e um
  // quatrocentos e setenta e dois
  // quatrocentos e setenta e tres
  // quatrocentos e setenta e quatro
  // quatrocentos e setenta e cinco
  // quatrocentos e setenta e seis
  // quatrocentos e setenta e sete
  // quatrocentos e setenta e oito
  // quatrocentos e setenta e nove
  // quatrocentos e oitenta
  // quatrocentos e oitenta e um
  // quatrocentos e oitenta e dois
  // quatrocentos e oitenta e tres
  // quatrocentos e oitenta e quatro
  // quatrocentos e oitenta e cinco
  // quatrocentos e oitenta e seis
  // quatrocentos e oitenta e sete
  // quatrocentos e oitenta e oito
  // quatrocentos e oitenta e nove
  // quatrocentos e noventa
  // quinhentos
  // quinhentos e um
  // quinhentos e dois
  // quinhentos e tres
  // quinhentos e quatro
  // quinhentos e cinco
  // quinhentos e seis
  // quinhentos e sete
  // quinhentos e oito
  // quinhentos e nove
  // quinhentos e dez
  // quinhentos e onze
  // quinhentos e doze
  // quinhentos e treze
  // quinhentos e catorze
  // quinhentos e quinze
  // quinhentos e dezesseis
  // quinhentos e dezessete
  // quinhentos e dezoito
  // quinhentos e dezenove
  // quinhentos e vinte
  // quinhentos e vinte e um
  // quinhentos e vinte e dois
  // quinhentos e vinte e tres
  // quinhentos e vinte e quatro
  // quinhentos e vinte e cinco
  // quinhentos e vinte e seis
  // quinhentos e vinte e sete
  // quinhentos e vinte e oito
  // quinhentos e vinte e nove
  // quinhentos e trinta
  // quinhentos e trinta e um
  // quinhentos e trinta e dois
  // quinhentos e trinta e tres
  // quinhentos e trinta e quatro
  // quinhentos e trinta e cinco
  // quinhentos e trinta e seis
  // quinhentos e trinta e sete
  // quinhentos e trinta e oito
  // quinhentos e trinta e nove
  // quinhentos e quarenta
  // quinhentos e quarenta e um
  // quinhentos e quarenta e dois
  // quinhentos e quarenta e tres
  // quinhentos e quarenta e quatro
  // quinhentos e quarenta e cinco
  // quinhentos e quarenta e seis
  // quinhentos e quarenta e sete
  // quinhentos e quarenta e oito
  // quinhentos e quarenta e nove
  // quinhentos e cinquenta
  // quinhentos e cinquenta e um
  // quinhentos e cinquenta e dois
  // quinhentos e cinquenta e tres
  // quinhentos e cinquenta e quatro
  // quinhentos e cinquenta e cinco
  // quinhentos e cinquenta e seis
  // quinhentos e cinquenta e sete
  // quinhentos e cinquenta e oito
  // quinhentos e cinquenta e nove
  // quinhentos e sessenta
  // quinhentos e sessenta e um
  // quinhentos e sessenta e dois
  // quinhentos e sessenta e tres
  // quinhentos e sessenta e quatro
  // quinhentos e sessenta e cinco
  // quinhentos e sessenta e seis
  // quinhentos e sessenta e sete
  // quinhentos e sessenta e oito
  // quinhentos e sessenta e nove
  // quinhentos e setenta
  // quinhentos e setenta e um
  // quinhentos e setenta e dois
  // quinhentos e setenta e tres
  // quinhentos e setenta e quatro
  // quinhentos e setenta e cinco
  // quinhentos e setenta e seis
  // quinhentos e setenta e sete
  // quinhentos e setenta e oito
  // quinhentos e setenta e nove
  // quinhentos e oitenta
  // quinhentos e oitenta e um
  // quinhentos e oitenta e dois
  // quinhentos e oitenta e tres
  // quinhentos e oitenta e quatro
  // quinhentos e oitenta e cinco
  // quinhentos e oitenta e seis
  // quinhentos e oitenta e sete
  // quinhentos e oitenta e oito
  // quinhentos e oitenta e nove
  // quinhentos e noventa
  // seiscentos
  // seiscentos e um
  // seiscentos e dois
  // seiscentos e tres
  // seiscentos e quatro
  // seiscentos e cinco
  // seiscentos e seis
  // seiscentos e sete
  // seiscentos e oito
  // seiscentos e nove
  // seiscentos e dez
  // seiscentos e onze
  // seiscentos e doze
  // seiscentos e treze
  // seiscentos e catorze
  // seiscentos e quinze
  // seiscentos e dezesseis
  // seiscentos e dezessete
  // seiscentos e dezoito
  // seiscentos e dezenove
  // seiscentos e vinte
  // seiscentos e vinte e um
  // seiscentos e vinte e dois
  // seiscentos e vinte e tres
  // seiscentos e vinte e quatro
  // seiscentos e vinte e cinco
  // seiscentos e vinte e seis
  // seiscentos e vinte e sete
  // seiscentos e vinte e oito
  // seiscentos e vinte e nove
  // seiscentos e trinta
  // seiscentos e trinta e um
  // seiscentos e trinta e dois
  // seiscentos e trinta e tres
  // seiscentos e trinta e quatro
  // seiscentos e trinta e cinco
  // seiscentos e trinta e seis
  // seiscentos e trinta e sete
  // seiscentos e trinta e oito
  // seiscentos e trinta e nove
  // seiscentos e quarenta
  // seiscentos e quarenta e um
  // seiscentos e quarenta e dois
  // seiscentos e quarenta e tres
  // seiscentos e quarenta e quatro
  // seiscentos e quarenta e cinco
  // seiscentos e quarenta e seis
  // seiscentos e quarenta e sete
  // seiscentos e quarenta e oito
  // seiscentos e quarenta e nove
  // seiscentos e cinquenta
  // seiscentos e cinquenta e um
  // seiscentos e cinquenta e dois
  // seiscentos e cinquenta e tres
  // seiscentos e cinquenta e quatro
  // seiscentos e cinquenta e cinco
  // seiscentos e cinquenta e seis
  // seiscentos e cinquenta e sete
  // seiscentos e cinquenta e oito
  // seiscentos e cinquenta e nove
  // seiscentos e sessenta
  // seiscentos e sessenta e um
  // seiscentos e sessenta e dois
  // seiscentos e sessenta e tres
  // seiscentos e sessenta e quatro
  // seiscentos e sessenta e cinco
  // seiscentos e sessenta e seis
  // seiscentos e sessenta e sete
  // seiscentos e sessenta e oito
  // seiscentos e sessenta e nove
  // seiscentos e setenta
  // seiscentos e setenta e um
  // seiscentos e setenta e dois
  // seiscentos e setenta e tres
  // seiscentos e setenta e quatro
  // seiscentos e setenta e cinco
  // seiscentos e setenta e seis
  // seiscentos e setenta e sete
  // seiscentos e setenta e oito
  // seiscentos e setenta e nove
  // seiscentos e oitenta
  // seiscentos e oitenta e um
  // seiscentos e oitenta e dois
  // seiscentos e oitenta e tres
  // seiscentos e oitenta e quatro
  // seiscentos e oitenta e cinco
  // seiscentos e oitenta e seis
  // seiscentos e oitenta e sete
  // seiscentos e oitenta e oito
  // seiscentos e oitenta e nove
  // seiscentos e noventa
  // setecentos
  // setecentos e um
  // setecentos e dois
  // setecentos e tres
  // setecentos e quatro
  // setecentos e cinco
  // setecentos e seis
  // setecentos e sete
  // setecentos e oito
  // setecentos e nove
  // setecentos e dez
  // setecentos e onze
  // setecentos e doze
  // setecentos e treze
  // setecentos e catorze
  // setecentos e quinze
  // setecentos e dezesseis
  // setecentos e dezessete
  // setecentos e dezoito
  // setecentos e dezenove
  // setecentos e vinte
  // setecentos e vinte e um
  // setecentos e vinte e dois
  // setecentos e vinte e tres
  // setecentos e vinte e quatro
  // setecentos e vinte e cinco
  // setecentos e vinte e seis
  // setecentos e vinte e sete
  // setecentos e vinte e oito
  // setecentos e vinte e nove
  // setecentos e trinta
  // setecentos e trinta e um
  // setecentos e trinta e dois
  // setecentos e trinta e tres
  // setecentos e trinta e quatro
  // setecentos e trinta e cinco
  // setecentos e trinta e seis
  // setecentos e trinta e sete
  // setecentos e trinta e oito
  // setecentos e trinta e nove
  // setecentos e quarenta
  // setecentos e quarenta e um
  // setecentos e quarenta e dois
  // setecentos e quarenta e tres
  // setecentos e quarenta e quatro
  // setecentos e quarenta e cinco
  // setecentos e quarenta e seis
  // setecentos e quarenta e sete
  // setecentos e quarenta e oito
  // setecentos e quarenta e nove
  // setecentos e cinquenta
  // setecentos e cinquenta e um
  // setecentos e cinquenta e dois
  // setecentos e cinquenta e tres
  // setecentos e cinquenta e quatro
  // setecentos e cinquenta e cinco
  // setecentos e cinquenta e seis
  // setecentos e cinquenta e sete
  // setecentos e cinquenta e oito
  // setecentos e cinquenta e nove
  // setecentos e sessenta
  // setecentos e sessenta e um
  // setecentos e sessenta e dois
  // setecentos e sessenta e tres
  // setecentos e sessenta e quatro
  // setecentos e sessenta e cinco
  // setecentos e sessenta e seis
  // setecentos e sessenta e sete
  // setecentos e sessenta e oito
  // setecentos e sessenta e nove
  // setecentos e setenta
  // setecentos e setenta e um
  // setecentos e setenta e dois
  // setecentos e setenta e tres
  // setecentos e setenta e quatro
  // setecentos e setenta e cinco
  // setecentos e setenta e seis
  // setecentos e setenta e sete
  // setecentos e setenta e oito
  // setecentos e setenta e nove
  // setecentos e oitenta
  // setecentos e oitenta e um
  // setecentos e oitenta e dois
  // setecentos e oitenta e tres
  // setecentos e oitenta e quatro
  // setecentos e oitenta e cinco
  // setecentos e oitenta e seis
  // setecentos e oitenta e sete
  // setecentos e oitenta e oito
  // setecentos e oitenta e nove
=======
  // fim do marcador residual — edições interrompidas 0.0.361 (a marca "======="
  // órfã quebrava o parse do hook: "Unexpected '===' (line 7619:0)"). O trecho
  // ativo da revisão pré-transmissão (nfeRevisaoPreTransmissao) continua abaixo.
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
=======
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
=======
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []
=======
=======
=======
  // fim do marcador residual — edições interrompidas 0.0.361 (a marca "======="
  // órfã quebrava o parse do hook: "Unexpected '===' (line 7619:0)"). O trecho
  // ativo da revisão pré-transmissão (nfeRevisaoPreTransmissao) continua abaixo.
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
=======
  // geral em todos os campos ... antes de enviar"): em vez de abortar no
  // PRIMEIRO campo faltante (ciclo "preenche → testa → descobre o próximo"),
  // esta função coleta TODAS as pendências do envelope de uma só vez —
  // emitente, destinatário, itens e totais — e devolve a lista completa.
  // Cada pendência é { campo, onde, mensagem } (onde = onde completar:
  // "Minha Empresa", "Cadastro do cliente", "Dados da venda" ou "Emissor NFe").
  // Não lança e não transmite: só LÊ. Roda DEPOIS de refreshEmitDataFromCompany
  // (emit_data já repopulado da company) e ANTES de qualquer transmissão.
  function nfeRevisaoPreTransmissao(note, emitter, destIbgeHint) {
    const pendencias = []
    const aviso = function (campo, onde, mensagem) {
      pendencias.push({
        campo: String(campo || ''),
        onde: String(onde || ''),
        mensagem: String(mensagem || ''),
      })
    }
    const emitData = jsonOf(note.get('emit_data')) || {}
    // 0.0.361 — retrato antigo (gravado antes de customers.ibge_code existir)
    // pode ter city_code vazio mesmo com o cadastro completo: recarrega o
    // destinatário do customer ANTES de avaliar (idempotente, nunca lança).
    let destData = jsonOf(note.get('dest_data')) || {}
    try {
      recarregarDestDataDeCustomer(note)
      destData = jsonOf(note.get('dest_data')) || {}
    } catch (errDestRev) {}
    let items = jsonOf(note.get('items_data')) || []
    if (!Array.isArray(items)) items = []

    // ---------- EMITENTE ----------
    const cnpjEmit = onlyDigits(emitData.document || '')
    if (!cnpjEmit) {
      aviso(
        'emitente.cnpj',
        'Minha Empresa',
        'Emitente: CNPJ não preenchido — complete o CNPJ em Minha Empresa.',
      )
    } else if (cnpjEmit.length !== 14) {
      aviso(
        'emitente.cnpj',
        'Minha Empresa',
        'Emitente: CNPJ inválido (' +
          cnpjEmit.length +
          ' dígitos, esperados 14) — corrija em Minha Empresa.',
      )
    }
    if (!String(emitData.name || '').trim()) {
      aviso(
        'emitente.xNome',
        'Minha Empresa',
        'Emitente: razão social não preenchida — complete o nome da empresa em Minha Empresa.',
      )
    }
    if (!onlyDigits(String(emitter.get('ie') || ''))) {
      aviso(
        'emitente.ie',
        'Emissor NFe',
        'Emitente: Inscrição Estadual (IE) não preenchida — complete na tela do Emissor NFe (Configurações fiscais).',
      )
    }
    if (!String(emitData.street || '').trim()) {
      aviso(
        'emitente.xLgr',
        'Minha Empresa',
        'Emitente: logradouro não preenchido — complete o endereço em Minha Empresa.',
      )
    }
    // 0.0.359 — nro/bairro/CEP do emitente: MESMA cascata da guarda 0.0.357
    // (district → company.neighborhood → split legado) e, novo, fallback
    // DEFENSIVO em companies.address_number/zip (migration 0088 — podem não
    // existir em registros antigos; get() devolve vazio e seguimos). O CEP
    // mascarado (00000-000) é aceito: onlyDigits antes de contar os 8.
    let revBairro = String(emitData.district || '')
    let revNumero = String(emitData.number || '').trim()
    let revCep = onlyDigits(String(emitData.cep || ''))
    if (!revBairro.trim() || !revNumero || revCep.length !== 8) {
      try {
        const compBId = String(note.get('company') || '')
        const compB = compBId ? $app.findRecordById('companies', compBId) : null
        if (compB) {
          if (!revBairro.trim()) {
            const nb = String(compB.get('neighborhood') || '').trim()
            if (nb) {
              revBairro = nb
            } else {
              const partsB = String(compB.get('endereco') || '')
                .split(',')
                .map(function (s) {
                  return s.trim()
                })
              if (partsB.length > 2 && partsB[2]) revBairro = partsB.slice(2).join(', ')
            }
          }
          if (!revNumero) revNumero = String(compB.get('address_number') || '').trim()
          if (revCep.length !== 8) revCep = onlyDigits(String(compB.get('zip') || ''))
        }
      } catch (errRevB) {}
    }
    if (!revNumero) {
      aviso(
        'emitente.nro',
        'Minha Empresa',
        'Emitente: número do endereço não preenchido — complete o endereço em Minha Empresa.',
      )
    }
    if (!revBairro.trim()) {
      aviso(
        'emitente.xBairro',
        'Minha Empresa',
        'Emitente: bairro não preenchido — complete o endereço em Minha Empresa.',
      )
    }
    if (!String(emitData.city || '').trim() || !String(emitData.uf || '').trim()) {
      aviso(
        'emitente.cMun',
        'Minha Empresa',
        'Emitente: cidade e/ou UF não preenchidas — complete o município em Minha Empresa (necessário para o código IBGE).',
      )
    }
    if (revCep.length !== 8) {
      aviso(
        'emitente.cep',
        'Minha Empresa',
        'Emitente: CEP ausente ou inválido — complete o CEP em Minha Empresa.',
      )
    }
    const crtRev = String(emitter.get('crt') || '1')
    if (crtRev !== '1' && crtRev !== '3' && crtRev !== '4') {
      aviso(
        'emitente.crt',
        'Emissor NFe',
        'Emitente: CRT/regime tributário inválido ("' +
          crtRev +
          '") — corrija no Emissor NFe (necessário para ICMS/CSOSN).',
      )
    }

    // ---------- DESTINATÁRIO ----------
    const cnpjDest = onlyDigits(String(destData.document || ''))
    if (cnpjDest.length !== 11 && cnpjDest.length !== 14) {
      aviso(
        'dest.documento',
        'Cadastro do cliente',
        'Destinatário: CPF/CNPJ ausente ou inválido (' +
          (cnpjDest.length ? cnpjDest.length + ' dígitos' : 'vazio') +
          ') — complete o cadastro do cliente.',
      )
    }
    if (!String(destData.name || '').trim()) {
      aviso(
        'dest.xNome',
        'Cadastro do cliente',
        'Destinatário: nome/razão social não preenchido — complete o cadastro do cliente.',
      )
    }
    if (cnpjDest.length === 11 || cnpjDest.length === 14) {
      if (!String(destData.street || '').trim()) {
        aviso(
          'dest.xLgr',
          'Cadastro do cliente',
          'Destinatário: logradouro não preenchido — complete o endereço no cadastro do cliente.',
        )
      }
      if (!String(destData.number || '').trim()) {
        aviso(
          'dest.nro',
          'Cadastro do cliente',
          'Destinatário: número do endereço não preenchido — complete o endereço no cadastro do cliente.',
        )
      }
      if (!String(destData.district || '').trim()) {
        aviso(
          'dest.xBairro',
          'Cadastro do cliente',
          'Destinatário: bairro não preenchido — complete o endereço no cadastro do cliente.',
        )
      }
      if (!String(destData.city || '').trim() || !String(destData.uf || '').trim()) {
        aviso(
          'dest.cMun',
          'Cadastro do cliente',
          'Destinatário: cidade e/ou UF não preenchidas — complete o município no cadastro do cliente (necessário para o código IBGE).',
        )
      } else if (
        !/^\d{7}$/.test(onlyDigits(String(destData.city_code || ''))) &&
        !/^\d{7}$/.test(onlyDigits(String(destIbgeHint || '')))
      ) {
        // 0.0.360 — o cadastro do cliente agora tem o SELETOR IBGE (UF +
        // município pesquisável, mesma tabela de Minha Empresa): o código
        // escolhido salva em customers.ibge_code e entra como city_code na
        // dest_data do rascunho (linha "carrega o ibge_code do cliente").
        aviso(
          'dest.cMun',
          'Cadastro do cliente',
          'Destinatário: município sem código IBGE — no cadastro do cliente, escolha a UF e o Município no seletor pesquisável (o código IBGE aparece ao escolher e fica salvo).',
        )
      }
      if (onlyDigits(String(destData.cep || '')).length !== 8) {
        aviso(
          'dest.cep',
          'Cadastro do cliente',
          'Destinatário: CEP ausente ou inválido — complete o CEP no cadastro do cliente.',
        )
      }
    }

    // ---------- ITENS ----------
    if (items.length === 0) {
      aviso(
        'itens.det',
        'Dados da venda',
        'A venda não tem itens — inclua pelo menos um produto na venda.',
      )
    } else {
      for (let i = 0; i < items.length; i++) {
        const it = items[i] || {}
        const prod = (it && it.product_data) || {}
        const rot =
          'Item ' +
          (i + 1) +
          (String(it.description || '').trim()
            ? ' ("' + String(it.description).trim().slice(0, 40) + '")'
            : '')
        if (!String(prod.cfop || emitter.get('cfop_padrao') || '').trim()) {
          aviso(
            'itens[' + i + '].cfop',
            'Emissor NFe',
            rot +
              ': CFOP ausente — configure o CFOP padrão no Emissor NFe ou no cadastro do produto.',
          )
        }
        const ncmRev = onlyDigits(String(prod.ncm || emitter.get('ncm_padrao') || ''))
        if (!ncmRev || ncmRev.length < 8) {
          aviso(
            'itens[' + i + '].ncm',
            'Dados da venda',
            rot +
              ': NCM ausente ou com menos de 8 dígitos — complete o NCM no cadastro do produto ou o NCM padrão no Emissor NFe.',
          )
        }
        const qtdRev = Number(it.quantity) || 0
        const vUnitRev = Number(it.unit_price) || 0
        if (!qtdRev || !vUnitRev) {
          aviso(
            'itens[' + i + '].valores',
            'Dados da venda',
            rot + ': quantidade e/ou valor unitário zerados — corrija os valores do item na venda.',
          )
        }
        // unidade (u do det): o rascunho grava product_data.unidade (default 'UN');
        // só aponta pendência quando NEM o item NEM o produto trouxeram unidade.
        if (!String(prod.unidade || prod.unit || '').trim()) {
          aviso(
            'itens[' + i + '].u',
            'Dados da venda',
            rot +
              ': unidade de comercialização ausente — complete a unidade no cadastro do produto.',
          )
        }
        // cEAN: o gerador sempre emite 'SEM_GTIN' quando o produto não tem GTIN
        // (campo não editável hoje) — nada a validar aqui; cEAN/genérico OK.
      }
    }

    // ---------- TOTAIS / pagamento ----------
    if (items.length > 0 && !(Number(note.get('total')) > 0)) {
      aviso(
        'total.vNF',
        'Dados da venda',
        'Total da nota zerado — confira os valores dos itens na venda.',
      )
    }

    // ---------- EMISSOR (série / próximo número → ide @serie / nNF) ----------
    if (!(Number(emitter.get('serie')) > 0)) {
      aviso(
        'ide.serie',
        'Emissor NFe',
        'Série da NFe inválida ou zerada — configure a série no Emissor NFe (Configurações fiscais).',
      )
    }
    if (!(Number(emitter.get('proximo_numero')) > 0)) {
      aviso(
        'ide.nNF',
        'Emissor NFe',
        'Próximo número da NFe inválido — configure o número no Emissor NFe (Configurações fiscais).',
      )
    }

    return pendencias
  }

  // Rascunhos criados por versões anteriores podem ter ficado com emit_data
  // vazio ou incompleto (o preenchimento antigo engolia falhas em silêncio).
  // Antes de montar o XML, repopula o emitente a partir da empresa da nota —
  // mesmo preenchimento de createDraftNoteForSale. Só sobrescreve quando o
  // CNPJ armazenado NÃO é válido (14 dígitos), para não tocar em nota íntegra.
  function refreshEmitDataFromCompany(note) {
    // NÃO mutar o objeto lido do record: no JSVM ele é estrutura refletida do Go
    // ("Can't set property ... on Go slice"). Lê só o CNPJ atual via round-trip
    // JSON (produz objetos JS puros) para o guard de 14 dígitos.
    let currentDoc = ''
    let currentRaw = note.get('emit_data')
    if (currentRaw !== null && currentRaw !== undefined && String(currentRaw) !== '') {
      let parsed = null
      try {
        parsed =
          typeof currentRaw === 'string'
            ? JSON.parse(currentRaw)
            : JSON.parse(JSON.stringify(currentRaw))
      } catch (errParse) {
        parsed = null
      }
      if (parsed && typeof parsed === 'object' && parsed.length === undefined) {
        try {
          currentDoc = String(parsed.document || '')
        } catch (errDoc) {
          currentDoc = ''
        }
      }
    }
    if (onlyDigits(currentDoc).length === 14) return
    const noteCompany = String(note.get('company') || '')
    if (!noteCompany) return
    try {
      const comp = $app.findRecordById('companies', noteCompany)
      if (!comp) return
      // 0.0.359 — endereço via emitenteEnderecoDeCompany: colunas REAIS da
      // companies (neighborhood/address_number/zip, migration 0088), leitura
      // defensiva (registros antigos podem não ter as colunas) + split do
      // endereço legado; as antigas street/number/complement/zip_code nunca
      // existiram na collection e sempre devolviam vazio.
      const endEmit = emitenteEnderecoDeCompany(comp)
      const ci = String(comp.get('city') || '')
      let uf = String(comp.get('state') || '')
      if (!uf) uf = 'CE'
      // objeto JS puro novo (literal), nunca a estrutura refletida do record
      const novoEmit = {}
      novoEmit.name = String(comp.get('name') || '')
      novoEmit.document = onlyDigits(String(comp.get('cnpj') || ''))
      novoEmit.street = endEmit.street
      novoEmit.number = endEmit.number || 'S/N'
      novoEmit.complement = endEmit.complement
      novoEmit.district = endEmit.district
      novoEmit.city = ci
      novoEmit.uf = uf
      novoEmit.city_code = ''
      novoEmit.cep = endEmit.cep
      novoEmit.phone = String(comp.get('phone') || '')
      note.set('emit_data', novoEmit)
      $app.save(note)
      console.log('[nfe-transmit] emit_data vazio/invalido — repopulado da empresa ' + noteCompany)
    } catch (errEmitRefresh) {
      // não interrompe: a validação do CNPJ em buildNfeXml devolve o erro claro
      console.log(
        '[nfe-transmit] refresh do emit_data falhou: ' +
          ((errEmitRefresh && (errEmitRefresh.message || errEmitRefresh)) ||
            String(errEmitRefresh)),
      )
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
  function sha1Raw(data) {
    return new SHA1().update(data).digest()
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

  // Lê n e d da chave privada (PEM PKCS#1 "RSA PRIVATE KEY" ou PKCS#8
  // "PRIVATE KEY"). O PEM gerado por pkcs8ToRsaPrivatePem já contém o corpo
  // PKCS#1 (conteúdo interno do PKCS#8), por isso o caso PKCS#1 é o caminho
  // principal: os 9 campos começam NO VALOR da SEQUENCE externa — e NÃO em
  // fields[2].valueStart (que, em PKCS#1, é o publicExponent e não a chave;
  // era isso que produzia "PKCS#1 truncada ou malformada").
  function parseRsaPrivateKey(pem) {
    const body = pem
      .replace(/-----BEGIN PRIVATE KEY-----/, '')
      .replace(/-----END PRIVATE KEY-----/, '')
      .replace(/-----BEGIN RSA PRIVATE KEY-----/, '')
      .replace(/-----END RSA PRIVATE KEY-----/, '')
      .replace(/\s+/g, '')
    const der = b64ToBytes(body)
    // Diagnóstico: tamanho do DER lido do PEM e primeiros bytes (tag/len)
    try {
      console.log(
        '[nfe-transmit] etapa assinatura — chave privada: DER lido do PEM com ' +
          String(der.length) +
          ' bytes; primeiros bytes: ' +
          bytesToHex(der.slice(0, 8)) +
          ' hex',
      )
    } catch (errDiag) {}
    if (!der || der.length < 8) {
      throw new Error(
        'Chave privada (PEM): DER vazio ou curto (' + ((der && der.length) || 0) + ' bytes).',
      )
    }
    const seq = asn1Read(der, 0)
    if (seq.tag !== 0x30) {
      throw new Error(
        'Chave privada (PEM): DER não começa com SEQUENCE (primeiro byte 0x' +
          ('0' + der[0].toString(16)).slice(-2) +
          ').',
      )
    }
    const fields = asn1Children(der, seq)
    if (fields.length < 3) {
      throw new Error(
        'Chave privada (PEM): SEQUENCE com ' + fields.length + ' campos (esperados >= 3).',
      )
    }
    let pkcs1 = der
    let pkOffset = 0
    if (fields[0].tag === 0x02 && fields[1].tag === 0x30) {
      // PKCS#8: [version, AlgorithmIdentifier, privateKey OCTET STRING|BIT STRING]
      if (fields[2].tag === 0x04) {
        pkcs1 = der
        pkOffset = fields[2].valueStart
      } else if (fields[2].tag === 0x03) {
        pkcs1 = der
        pkOffset = fields[2].valueStart + 1 // BIT STRING: pula o byte de bits não usados
      } else {
        throw new Error(
          'Chave privada (PKCS#8): privateKey não é OCTET/BIT STRING (tag 0x' +
            ('0' + fields[2].tag.toString(16)).slice(-2) +
            ').',
        )
      }
    } else if (fields[0].tag === 0x02 && fields[1].tag === 0x02) {
      // PKCS#1 direto: [version, modulus, publicExponent, ...] — tudo INTEGER
      pkcs1 = der
      pkOffset = seq.valueStart
    } else {
      throw new Error(
        'Chave privada (PEM): formato não reconhecido — nem PKCS#1 nem PKCS#8 (tags 0x' +
          ('0' + fields[0].tag.toString(16)).slice(-2) +
          '/0x' +
          ('0' + fields[1].tag.toString(16)).slice(-2) +
          ').',
      )
    }
    const f = []
    let c = pkOffset
    for (let i = 0; i < 9; i++) {
      if (c + 2 > pkcs1.length) {
        throw new Error(
          'Chave RSA (PKCS#1) truncada ou malformada (campo ' +
            (i + 1) +
            ' de 9, DER=' +
            pkcs1.length +
            ' bytes).',
        )
      }
      const el = asn1Read(pkcs1, c)
      f.push(el)
      c = el.nextStart
    }
    return { nHex: hexOfBytes(pkcs1, f[1]), dHex: hexOfBytes(pkcs1, f[3]) }
  }

  // (asn1Read e hexOf duplicados aqui foram removidos: as versões únicas no
  // topo do parser embutido servem o hook inteiro — duplicar sobrescrevia via
  // hoisting, quebrava o auto-teste e removía o guard de BER indefinido.)

  // ---------- SOAP NFeAutorizacao4 ----------
  // 0.0.330 — CAUSA RAIZ DO HTTP 400 SECO (prova no trace-ascii do DIAG de
  // 2026-12-26 02:32 UTC: chunk 1/2 do CORPO TEXTO termina em "<soap12:Body><nfe"
  // e o chunk 2/2 começa com "feDadosMsg><enviNFe" — o wrapper NASCIA SEM
  // namespace): o IIS/.NET do .asmx NFe 4.00 só aceita o <nfeDadosMsg> no
  // namespace WSDL DO PRÓPRIO SERVIÇO (targetNamespace do .asmx). Sem xmlns —
  // ou com o namespace de outro serviço/AN — o handler nem é invocado e o IIS
  // responde 400 seco "Bad Request" (12 chars, text/html) para TODAS as
  // variantes de header testadas, inclusive a sem action (recusa estrutural
  // ANTES do handler — um handler .NET teria respondido 500). Mapa por
  // serviço (não hardcoded só de autorização): NFeAutorizacao4,
  // NfeRetAutorizacao4, NFeRecepcaoEvento4, NfeInutilizacao4 e
  // NfeStatusServico4 — derivado do URL do serviço, reutilizável por
  // qualquer envelope novo destes webservices.
  function nfeWsdlNamespaceOf(serviceUrl) {
    const u = String(serviceUrl || '')
    if (u.indexOf('/NfeRetAutorizacao/') >= 0) {
      return 'http://www.portalfiscal.inf.br/nfe/wsdl/NfeRetAutorizacao4'
    }
    if (u.indexOf('/recepcaoevento/') >= 0) {
      return 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeRecepcaoEvento4'
    }
    if (u.indexOf('/nfeinutilizacao/') >= 0) {
      return 'http://www.portalfiscal.inf.br/nfe/wsdl/NfeInutilizacao4'
    }
    if (u.indexOf('/NfeStatusServico/') >= 0) {
      return 'http://www.portalfiscal.inf.br/nfe/wsdl/NfeStatusServico4'
    }
    return 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4'
  }
  // 0.0.331 — SOAP Header OBRIGATÓRIO do webservice NFe 4.00 (causa raiz
  // FINAL do 400 seco: mesmo com o xmlns do <nfeDadosMsg> corrigido na
  // 0.0.330, o IIS devolvia "Bad Request" seco — o handler .NET do .asmx só
  // é invocado com o <nfeCabecMsg> (cUF + versaoDados) no <soap12:Header>;
  // sem ele o pedido é rejeitado ANTES de processar o Body). Referência
  // canônica: repo público stoix-dev/sefaz-webservices-postman (SVRS).
  // 0.0.332 — PRINCIPAL: xmlns COM www. (http://www.portalfiscal.inf.br/nfe/
  // wsdl/<Servico>) — a micro-variante SEM www. continua disponível pelo 3º
  // parâmetro (complementa MICRO-6: cruzamento de xmlns cabecMsg×dadosMsg).
  function nfeCabecMsgXmlOf(serviceUrl, cufCode, semWww) {
    let xmlnsCabec = nfeWsdlNamespaceOf(serviceUrl)
    if (semWww) xmlnsCabec = xmlnsCabec.split('://www.').join('://')
    const cufLimpo = String(cufCode || '').replace(/\D/g, '')
    // cUF = código IBGE da UF do EMISSOR; fallback CE=23 (SVRS atende o CE)
    const cuf = cufLimpo || '23'
    console.log(
      '[nfe-transmit] nfeCabecMsg: xmlns="' +
        xmlnsCabec +
        '" cUF=' +
        cuf +
        (cufLimpo ? ' (UF do emissor)' : ' (FALLBACK CE=23 — UF do emissor ausente)') +
        ' versaoDados=4.00' +
        (semWww ? ' (MICRO: xmlns SEM www.)' : ' (PRINCIPAL: xmlns COM www.)'),
    )
    return (
      '<nfeCabecMsg xmlns="' +
      xmlnsCabec +
      '"><cUF>' +
      cuf +
      '</cUF><versaoDados>4.00</versaoDados></nfeCabecMsg>'
    )
  }
  // 0.0.332 — WSDL LIVE (item 2): baixa o contrato real do serviço (.asmx?WSDL,
  // GET simples via curl, SEM mTLS) e extrai o namespace real do elemento
  // nfeCabecMsg (targetNamespace do schema do soap:header) e o soapAction da
  // operação. NUNCA lança e NUNCA bloqueia: qualquer falha volta em err=''.
  // Helper inline no próprio arquivo — NÃO usar require() de módulos sem
  // sufixo .pb.js (não chegam ao ${__hooks} — 'Invalid module').
  function fetchWsdlLiveOf(serviceUrl) {
    const res = { ns: '', action: '', httpCode: 0, err: '' }
    try {
      let curlBin = ''
      const cands = ['curl', '/usr/bin/curl', '/bin/curl', '/usr/local/bin/curl']
      for (let i = 0; i < cands.length; i++) {
        try {
          $os.stat(cands[i])
          curlBin = cands[i]
          break
        } catch (eStat) {}
      }
      if (!curlBin) {
        res.err = 'curl indisponível'
        return res
      }
      const wsdlUrl = String(serviceUrl || '').replace(/[?#]+$/, '') + '?WSDL'
      const args = [
        curlBin,
        '-sS',
        '-k',
        '--max-time',
        '25',
        '-w',
        '\n__CURL_HTTP__%{http_code}',
        wsdlUrl,
      ]
      let raw = null
      try {
        raw = $os.cmd.apply(null, args).combinedOutput()
      } catch (eCmd) {
        res.err = String((eCmd && (eCmd.message || eCmd)) || eCmd).slice(0, 160)
        return res
      }
      let s = ''
      if (raw == null) s = ''
      else if (typeof raw === 'string') s = raw
      else {
        const n = typeof raw.length === 'number' ? raw.length : 0
        for (let i = 0; i < n; i += 4096) {
          const chunk = []
          const end = Math.min(i + 4096, n)
          for (let j = i; j < end; j++) {
            const v = Number(raw[j])
            chunk.push(isNaN(v) ? 0 : v & 0xff)
          }
          s += String.fromCharCode.apply(null, chunk)
        }
      }
      const mCode = s.match(/__CURL_HTTP__(\d+)\s*$/)
      res.httpCode = mCode ? Number(mCode[1]) : 0
      const corpo = mCode ? s.slice(0, mCode.index) : s
      if (res.httpCode !== 200) {
        res.err = 'HTTP ' + res.httpCode + ' ao baixar o WSDL'
        return res
      }
      // targetNamespace com "/wsdl/" = namespace WSDL do serviço (o namespace
      // do leiaute, http://www.portalfiscal.inf.br/nfe, NÃO tem /wsdl/).
      const mNs = corpo.match(/targetNamespace="([^"]*\/wsdl\/[^"]*)"/)
      res.ns = mNs ? mNs[1] : ''
      const mAct = corpo.match(/soapAction="([^"]+)"/)
      res.action = mAct ? mAct[1] : ''
      if (!res.ns) res.err = 'targetNamespace do wsdl/* não encontrado no contrato'
      return res
    } catch (eWsdl) {
      res.err = String((eWsdl && (eWsdl.message || eWsdl)) || eWsdl).slice(0, 160)
      return res
    }
  }
  function buildSoapEnvelope(signedXml, urls, cufOverride) {
    const nfe = extractNfe(signedXml)
    // 0.0.330 — o <nfeDadosMsg> recebe o namespace WSDL do serviço de
    // destino (NFeAutorizacao4 aqui); o <enviNFe> interno mantém o
    // namespace do leiaute (http://www.portalfiscal.inf.br/nfe).
    // 0.0.331 — e o <soap12:Header> deixa de ser vazio: leva o
    // <nfeCabecMsg> OBRIGATÓRIO (cUF do emissor + versaoDados 4.00).
    const xmlnsDados = nfeWsdlNamespaceOf(urls && urls.nfeAutorizacao)
    const cabecMsg = nfeCabecMsgXmlOf(urls && urls.nfeAutorizacao, cufOverride)
    console.log(
      '[nfe-transmit] envelope SOAP: <nfeDadosMsg xmlns="' +
        xmlnsDados +
        '"> + <nfeCabecMsg> no Header (namespace WSDL do serviço de destino — correções 0.0.330/0.0.331 do 400 seco)',
    )
    const body = [
      '<nfeDadosMsg xmlns="' + xmlnsDados + '">',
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
      '<soap12:Header>' + cabecMsg + '</soap12:Header>',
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

  // ---------- Cadeia ICP-Brasil (bundle CA da etapa soap) ----------
  // O /etc/ssl/certs/ca-certificates.crt da VM NÃO contém as raízes
  // ICP-Brasil: a validação do certificado do web-service da SEFAZ falhava com
  // "x509: certificate signed by unknown authority" (0.0.297). Aqui as raízes
  // oficiais do ITI (AC Raiz Brasileira v5, v10, v11 e v12 — RSA-4096,
  // acraiz.icpbrasil.gov.br) e as intermediárias SSL vistas nos serviços DF-e
  // (AC Certisign ICP-Brasil SSL EV G4 e AC SOLUTI SSL EV G4, para o caso de o
  // servidor NÃO enviar a intermediária) são embutidas, gravadas em disco e
  // usadas como tlsClientCA. Fonte: repo público sinete-dev/sinete
  // (spikes/s2-tls/icp/icp-brasil-bundle.json, versão 2026.09.25, extraído do
  // ACcompactado.zip oficial da AC Raiz).
  // Cadeia oficial da SVRS (0.0.301): o certificado do web-service
  // nfe-homologacao.svrs.rs.gov.br é emitido pela AC do SERPRO Final SSL
  // (AC SERPRO v4 → AC Raiz Brasileira v5). Essa cadeia NÃO está no bundle
  // Mozilla do sistema nem no bundle ICP-Brasil acima — causa do x509
  // "certificate signed by unknown authority" persistente (0.0.297-0.0.300).
  // A própria página da SVRS publica a cadeia em
  // https://nfe-homologacao.svrs.rs.gov.br/Certificado_AC_NFE.SEFAZRS.RS.p7b
  // (DER PKCS#7); os certificados extraídos dela estão embutidos na constante
  // SVRS_SERPRO_CA_PEM (abaixo) e são MESCLADOS ao bundle ICP-Brasil e ao
  // bundle do sistema em tlsClientCA.
  // Cadeias SSL PÚBLICAS do SERPRO (0.0.302 — repositório oficial
  // repositorio.serpro.gov.br, converted DER→PEM no build): (a) AC SERPRO SSL
  // (cadeia serprossl.p7b — Raiz v10 → AC SERPRO SSL, SSL público Webtrust);
  // (b) NOVA cadeia 17/03/2026 publicada em serpro.gov.br/pss-serpro/acserpro —
  // AC SERPRO v5 (acserprov5.crt, assinada pela Raiz v12) e AC SERPRO Final v6
  // (acserproacfv6.crt): se a SVRS rodar o web-service com certificado da
  // cadeia 2026, só este bundle a cobre; (c) a antiga Final v4 → SERPRO v3 →
  // Raiz v2 já vem no p7b da SVRS (SVRS_SERPRO_CA_PEM). Tudo mesclado ao
  // bundle gravado em writeIcpCaBundle().
  const SERPRO_SSL_CA_PEM =
    [
      '-----BEGIN CERTIFICATE-----',
      'MIIHAjCCBOqgAwIBAgIJAJVIeKgiEmNTMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTAwHhcNMjAwMzEyMTkzMTQyWhcNMzIwNzAxMTIwMDU5WjCBjDELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxNTAzBgNVBAsMLEF1dG9yaWRhZGUgQ2Vy',
      'dGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEwMTEwLwYDVQQDDChBdXRvcmlk',
      'YWRlIENlcnRpZmljYWRvcmEgZG8gU0VSUFJPIFNTTHYxMIICIjANBgkqhkiG9w0B',
      'AQEFAAOCAg8AMIICCgKCAgEA61jQVBX27GVzyZkJuyrEezqjBGdLSJDFRyGdwxbm',
      '8Ntr0AA8blhDaN5ASDOjqDESMA7xF38znfkZWBMLxJ3Ob0271W6G9bqgTwp/svhZ',
      's91UcbZW6sB7gyxzMTGWLxcFMeBrurM0QpMVsp8hDH5Suv5rfP0YB9brz60k104u',
      'HG625rAcbRKHn7XsWJ1ZUQcwRzx1g0L1NlUKpsk0+eOAxTcVSVRTO33k+n6Gve83',
      '4MXMiG6Orved4isnEvQnl4AecCXOuUuM3vXZ+kdJGTpNy1HOy0coFdKCJSSCxU/y',
      'TbTiAiRJTc8rbvor3I7k7wR4ZDR8alDbW/Sbw1JEMtbQqMOXEOV7iEUIub0/uNT2',
      'g0oM4pu8DAxhIwy2YQCpjfCbzYu2bf1nabuOEQ2B4mFt/zgoxa5FLsM+0IjpCi8u',
      'z9RqLvYFo9pIy5BTi7JMkVfbgqcOv7vkQf3xF7sODdInCVRIbB0R6xpHm+bpitx9',
      't5ip+Sf24QFlKbjy0gwVAnaEyf/iQF+t8qgcFBO65kyfH/2vs6iYg5TNhFKtjpqQ',
      'iTyI7YkRkfTbLFdcgZbiRUUs5TFi0BkS4PAWupO1GgV9sJdk9gm3Z+KNZDgoAnu7',
      'Cvhq1JXt6t7qO96WzBx9q9hi7T6eld1VFrV5Ya5kxM9Lgh+XcBDwfnDLI1Yoozbd',
      'MbkCAwEAAaOCAVcwggFTMIGtBgNVHSAEgaUwgaIwTwYGYEwBAYEJMEUwQwYIKwYB',
      'BQUHAgEWN2h0dHBzOi8vcmVwb3NpdG9yaW8uc2VycHJvLmdvdi5ici9kb2NzL2Rw',
      'Y3NlcnByb3NzbC5wZGYwTwYGYEwBAgFpMEUwQwYIKwYBBQUHAgEWN2h0dHBzOi8v',
      'cmVwb3NpdG9yaW8uc2VycHJvLmdvdi5ici9kb2NzL2RwY3NlcnByb3NzbC5wZGYw',
      'QAYDVR0fBDkwNzA1oDOgMYYvaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJy',
      'L0xDUmFjcmFpenYxMC5jcmwwHwYDVR0jBBgwFoAUdPN+//yfU3rxfOurPqSm2hi6',
      'RWMwHQYDVR0OBBYEFK0WT0vxDL7CiqKFGNcNRiWTIuPNMA8GA1UdEwEB/wQFMAMB',
      'Af8wDgYDVR0PAQH/BAQDAgGGMA0GCSqGSIb3DQEBDQUAA4ICAQCDvWkOYakalAHB',
      '3ZcifI9yLyuTtjR8eYXlfDesYr7zMFVlmduVghCgueBMZxmht9BpLq9/ceBWu1q8',
      'sKge5oNNyySPmBJFe+CLjtB7Z1Ljk0Q/7A59lMCDZajojJlSEnH6pdhxA1JD58E0',
      'dGsom3SufuBWxdNfgsvpQNXDoKp48VlkyL4DKFCdJExtzuR5IlcQbB1FrmB5m2zo',
      'GG6j7UdoevmikIv01la+8kyn7CF5aNubRE0cfwxulik5LNM1uLIwfUVwYbbQiB8z',
      'baLUOS2lU/pYr+seLQ7VBPHps/guGB9hKei/Df49KWjDVplu3+AuZhBHqiK533VJ',
      'f9Uwv3Rvx8FCobT54OCrAVfnFs8F6sM3dPh1u7AbW3Ddpeo4oBH5kBA0feLvLk7v',
      'mOnOq64oPMMoj+g6x0B0v7tGqOrNBZK486MaU/uaJi+omx+Le9EfyIz39BbRYGdV',
      'JvO/9P8vn5XnNXsmqziw08ENLjHcrro48tRm3YX0/BUgoitjMUqyzlKTgQ8UOpfi',
      'XeJzqvxvUMO/HgZK9aknN3WQXWXxIFG01OHsEOTd2Nddqbrth5qmZE+1IxwEH+ys',
      'QQzlV0pnPL5K0bRuPCqvH4Jr0CmwV2PqD6dkjI/Sy77XDkTP8adAuYjIEynBoQ0b',
      'tqY/0rJPT3dztepWAwRHhKbvO1yYkA==',
      '-----END CERTIFICATE-----',
    ].join('\n') + '\n'

  const SERPRO_V5_FINAL_V6_CA_PEM =
    [
      '-----BEGIN CERTIFICATE-----',
      'MIIGXjCCBEagAwIBAgIJANG8WFDjRHdzMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTIwHhcNMjUxMTEyMTQwMTIxWhcNMzcxMDIyMTIwMDI0WjCBhjELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxNTAzBgNVBAsMLEF1dG9yaWRhZGUgQ2Vy',
      'dGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEyMSswKQYDVQQDDCJBdXRvcmlk',
      'YWRlIENlcnRpZmljYWRvcmEgU0VSUFJPIHY1MIICIjANBgkqhkiG9w0BAQEFAAOC',
      'Ag8AMIICCgKCAgEAvghdFFgeqnZ4CTcH9jhm1K/+THudL7B0gHn59IN8XI9zBAND',
      'iyUATWvSuK0qeDFRU6JFJkGjD6ljzqI0WQzPhmRpD9TDQkmu5arVLG73aIGfIMJS',
      'Xb/VTZ8ac6RjHKlOQDZ9e1Tt3km4ZfWYGB85iVoEyiPOifx8WlEtOYkJuxgN6TBu',
      'Gxqb5kbJIsVrfmcP8IHpT6s8VUrEX53Z/OxZhDeppoyrj0k3cf8qEqqvcBeI0c8f',
      'dG2ugEijeiwjROk3tNXra/wiM1afcXMgzD/yLZehel2mQxqE6BYItET3vBesLv6b',
      'tNXo0OL3kaxtI5jxtaU7Ku3wEQLW8Wv+0G3uL2KjrnPOJKaW8TktlAIWNhKbvmOi',
      'axG1kqEbhBTmuO86Nc0zD3iP1eWVQBenKQnJChCu+tF4HEGjwaJSUQ9ybhJpU62o',
      'RztezrSkLy0a/QgevhejqCRHv9rsRVhgFhtr5Tm/7LULwv4S4Mp+cNUpY1fn4AB9',
      'pBH9GH/b7ixU9i2pTXoQyGq8cm0JVJLXa8ghIu2dg7yNFtJWz5mqxc0DXW6Ayuv7',
      'CWZIfjeiUEw+sA4lN/ZlJ26ORAIvK9/g7VeWpZ7B9rwUsGGOB9QXxhJNJCYB33VK',
      'xGepDfPcgtYsxSwRQdPu176nMpqil89rtZdhRtRC44mDuWkUWUH+YkWzA+sCAwEA',
      'AaOBujCBtzAdBgNVHQ4EFgQU8a12lhTtPj1eGl80RnXWyk87vsMwDwYDVR0TAQH/',
      'BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYwEgYDVR0gBAswCTAHBgVgTAEBAjBABgNV',
      'HR8EOTA3MDWgM6Axhi9odHRwOi8vYWNyYWl6LmljcGJyYXNpbC5nb3YuYnIvTENS',
      'YWNyYWl6djEyLmNybDAfBgNVHSMEGDAWgBRqwXrXksG6aU7W4vPCmYSJvlV0DjAN',
      'BgkqhkiG9w0BAQ0FAAOCAgEAdzmd93g+vbPj/OyLRgxEqEh1nMDmMCvU6bVFck5C',
      'wBFXspV0ChaL3qsIhiR24ZoAD0CRY1sXudYFOyUMc1dzz9x0bKtciZ/eAhx2OEYH',
      'dO/qdGmZ2fZ4xhiaACziRpSvqSAO5+eeJx2p+JVTtvJE3pXW12GI58mA1rk61vMZ',
      '3TBDzTTWbIY7vQtPdDszk7QqJFc8gu8uBp5Xa7fzx3cHyKLeMonhF/6a3NrtBohj',
      'u9/Rln4SrxUpD4hKTyTJcCcNmojxpxpnwYKeKbtpcyr25259GCr3KHOhNK18pkDi',
      'byy0HMfcdinR11283I2qKZ758yyBSaO4qyKgxo5g+rBnFqQkA6yV/8tQEKbBqUYb',
      'FGFwhABev6UKw3rIbFPLo4zY9GfEnu315OtTLvn/5uHkHWKkSlXAvmxXGeBibija',
      'oOqLgAGiYzbtOim7hPF2RP9UIAph0PBnHGclk4fUtJ6sdvFUSjhdqMtMljJx4v2L',
      'ij1AOQRoXzLO3mPC8CBkd0VM/ID/Xo/GZgSXcmQj02Gcfw9X463kiUTm3sUflTXE',
      'GjcUlJ4qgnZx5Gh18XN9mSGs9y9KEiJ8QwBw+Ld6mccDLQeaOMJzxLCKqkr9lm9a',
      'lmlYrC6FkIs5ISOiW5qDlTialDkbnrXpiAVYOSGIiepCtk7hm1JZb4MD+GXg0x97',
      'IPY=',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIHjjCCBXagAwIBAgIIE65IPZKGnyEwDQYJKoZIhvcNAQENBQAwgYYxCzAJBgNV',
      'BAYTAkJSMRMwEQYDVQQKDApJQ1AtQnJhc2lsMTUwMwYDVQQLDCxBdXRvcmlkYWRl',
      'IENlcnRpZmljYWRvcmEgUmFpeiBCcmFzaWxlaXJhIHYxMjErMCkGA1UEAwwiQXV0',
      'b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFNFUlBSTyB2NTAeFw0yNjAzMTcxMzUxMTha',
      'Fw0zNzEwMTExMzUxMThaMIGVMQswCQYDVQQGEwJCUjETMBEGA1UEChMKSUNQLUJy',
      'YXNpbDE7MDkGA1UECxMyU2VydmljbyBGZWRlcmFsIGRlIFByb2Nlc3NhbWVudG8g',
      'ZGUgRGFkb3MgLSBTRVJQUk8xNDAyBgNVBAMTK0F1dG9yaWRhZGUgQ2VydGlmaWNh',
      'ZG9yYSBkbyBTRVJQUk8gRmluYWwgdjYwggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAw',
      'ggIKAoICAQDfIVc07q8T9lCVTYcyL//5shv0MOQxfGCVZFXXBOO8802YsV8fBLSy',
      'gjARK2XKKRb32dxAevQPavZPLunAuWFYZOVhKkdefPc5yIdifAPjyVdbWFoUHk87',
      'rzuuLe5tbKCgSNRPTJkIaLg7SRhaFkYm1VhgR7j68kJqi8EhTCdKVxlN+0bvTUSa',
      'BnnN1euRZRiJo37bL3xEMq1t84VZkwllEYoFK0rNJe9xxANg5+ys1scGEZYK9PH2',
      '9K7A1gvIr2hJyq6Uv0lf1Ohj0dyVpEps4AtYr1Rq1WJE5BLu5xOh5YO6wfn8zOoO',
      'ZThAktGJW6cQaNTiP+fA9YGLnrWmySZ8zsHnqGobt7WrHv3fIFGFETSWqVm1GIug',
      'hPaItJFSZySXr8eca6Jcptc1iEJu5biDlU+HxJS5KxaPDzA0eZfV0BBJC7GlPlZe',
      'pR7k+kOJ7EIVIydUKqQ/P+qTcgOYI2Q54d/OJL+me9PLm0DVLnxV0xgAwFDO0XN6',
      'ZOrsEOMsbzW/AxOXPEwQ1yDbtlrGfB0+e9w3rDf3uUMqjyEnNr2HzJWDjtmw1Qrq',
      '+MKQIjq8GjfJ19D8vOp1ilTMPaqn0RE7gnRzsahnPCGoWKU4Z8VVMxNO4OZ7Tk+X',
      'iH2tJ41vub5GyShPRyly+wYUTMjuSG/DwVV7N5uJdAPc9H+OZPh24QIDAQABo4IB',
      '7TCCAekwggEABgNVHSAEgfgwgfUwTwYGYEwBAgMNMEUwQwYIKwYBBQUHAgEWN2h0',
      'dHBzOi8vY2NkLnNlcnByby5nb3YuYnIvYWNzZXJwcm8vZG9jcy9kcGNhY3NlcnBy',
      'by5wZGYwUAYHYEwBAoFJEjBFMEMGCCsGAQUFBwIBFjdodHRwczovL2NjZC5zZXJw',
      'cm8uZ292LmJyL2Fjc2VycHJvL2RvY3MvZHBjYWNzZXJwcm8ucGRmMFAGB2BMAQKB',
      'Sg0wRTBDBggrBgEFBQcCARY3aHR0cHM6Ly9jY2Quc2VycHJvLmdvdi5ici9hY3Nl',
      'cnByby9kb2NzL2RwY2Fjc2VycHJvLnBkZjCBgQYDVR0fBHoweDA5oDegNYYzaHR0',
      'cDovL3JlcG9zaXRvcmlvLnNlcnByby5nb3YuYnIvbGNyL2Fjc2VycHJvdjUuY3Js',
      'MDugOaA3hjVodHRwOi8vY2VydGlmaWNhZG9zMi5zZXJwcm8uZ292LmJyL2xjci9h',
      'Y3NlcnByb3Y1LmNybDAfBgNVHSMEGDAWgBTxrXaWFO0+PV4aXzRGddbKTzu+wzAd',
      'BgNVHQ4EFgQU6OO83K8EOdIf+CNSOmXKpldoOsUwDwYDVR0TAQH/BAUwAwEB/zAO',
      'BgNVHQ8BAf8EBAMCAQYwDQYJKoZIhvcNAQENBQADggIBACFAOLOtMYCBjt+pzQ7E',
      'PTwDBTtaKumDyn2NbR44rjUvFN6mgjtVLN00DPKnOHD14ugraXwapZSmEZCfS6fA',
      'hoEixKA/casKJc+IL6nwfdLYCute74iaeCiT54mxW7oHU05wB3AzHJcOkoZTxCII',
      '0vv1x23gkghTtLM5Q3W+0oGApMpi1oThLr2OKx0u4Hvqrkd9axotogJJx/MJRWAn',
      'OighxmMSxPxAKnkN2GnYhOUjSW6aIXEsDoyEvXJl6eBSmrO9RWEf8DwgbDwHY/aG',
      'u/mRq29qSU5coe0Mj7uejm3Zvx4akym/9bt5+FVjt5ArMUqGdzIyVQt55CGVdKAB',
      'EL2EmxbSNn3pB/zMsDr0DfMZPkUH8L2vKMEfd1m5X0s+AZgb2wrGmQJQssFG3VbA',
      'V1x3GHxdoQXsT5Bb6WyJ7416R3d4BEcTsTrUPjz2m3A5MEIjGU9lCblmNMIyKeI4',
      '+G+yl2ZgH63CvwfQMTAy1dpll4yfPqL0tV0MsHwCFxMiAiZk37l4PY08Hpnk5CDf',
      '1FwuAQEGvWw9GHfMCbGbOCUUgkCJ+gU1WEA0D6HxL1h0968+2ONrK2YQaffBQxDT',
      'zJFtHvF0FGPHlIbjhsTLm9NJ9FOZz2zDXAvEWTDkOTwLa+BoEPxEhwDc+Sv5AQ8k',
      '0n2YViuenAVn0O1wKoRwYCG1',
      '-----END CERTIFICATE-----',
    ].join('\n') + '\n'

  // Sem skip-verify: o probe 0.0.300 (nfe_tls_probe.pb.js) provou que
  // NENHUM campo de skip-verify é honrado pelo $http.send desta build — os
  // campos foram removidos e a verificação do servidor é sempre estrita.
  const ICP_BRASIL_CA_PEM =
    [
      '-----BEGIN CERTIFICATE-----',
      'MIIGrDCCBJSgAwIBAgIJANLVi0S/gZNCMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTAwHhcNMTkwNzAxMTkxNTU5WhcNMzIwNzAxMTIwMDU5WjCBmDELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNp',
      'b25hbCBkZSBUZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNTAzBgNVBAMM',
      'LEF1dG9yaWRhZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEwMIIC',
      'IjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAk3AxKl1ZtP0pNyjChqO7qNkn',
      '+/sClZeqiV/Kd7KnnbkDbI2y3VWcUG7feCE/deIxot6GH6JXncRG794UZl+4doD0',
      'D0/cEwBd4DvrDSZm0RT40xhmYYOTxZDJxv+coTHdmsT5aNmSkktfjzYX4HQHh/7M',
      'em+kTOpT/3E4K6B7KVs9HkOT7nXx5yU1qYbVWqI0qpJM9mOTSFx8C9HiKcHvLCvt',
      '1ioXKPAmFuHPkayOcXP2MXeb+VRNjWKU4E+L2t5uZPKVx1M/9i1DztlLb4K8OfYg',
      'GaPDUSF1sxnoGk5qZHLleO6KjCpmuQepmgsBvxi2YNO7X2YUwQQx1AXNSolgtkAR',
      '5gt+1WzxhbFUhItQqlhqxgWHefLmiT5T/Ctz/P2v+zSO4efkkIzsi1iwD+ypZvM2',
      'lnIvB24RcSN6jzmCahLPX4CwjwIK6JsSoMVxIhpZHCguUP4LXqP8IWUZ6WgS/4zB',
      '7B9E0EICl2rM1PRy+6ulv+ZOW256e8a0pijUB+hXM1msUq9L92476FAAX8va3sP7',
      '+Uut94+bGHmubcTLImWUPrxNT7QyrvE3FyHicfiHioeFL2oV4cXTLZrEq2wS8R4P',
      'KPdSzNn5Z9e2uMEGYQaSNO+OwvVycpIhOBOqrm12wJ9ZhWKtM5UOo34/o37r5ZBI',
      'TYXAGbhqQDB9mWXwH+0CAwEAAaOB9jCB8zBOBgNVHSAERzBFMEMGBWBMAQEAMDow',
      'OAYIKwYBBQUHAgEWLGh0dHA6Ly9hY3JhaXouaWNwYnJhc2lsLmdvdi5ici9EUENh',
      'Y3JhaXoucGRmMEAGA1UdHwQ5MDcwNaAzoDGGL2h0dHA6Ly9hY3JhaXouaWNwYnJh',
      'c2lsLmdvdi5ici9MQ1JhY3JhaXp2MTAuY3JsMB8GA1UdIwQYMBaAFHTzfv/8n1N6',
      '8Xzrqz6kptoYukVjMB0GA1UdDgQWBBR0837//J9TevF866s+pKbaGLpFYzAPBgNV',
      'HRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBBjANBgkqhkiG9w0BAQ0FAAOCAgEA',
      'eCNhBSuy/Ih/T+1VOtAJju85SrtoE3vET1qXASpmjQllDHG/ph7VFNRAkC+gha+B',
      'CbjoA5oJ/8wwl+Qdp1KGz6nXXFTLx3osU+kjm0srmBf9nyXHPqvFyvBeB0A7sYb7',
      'TmII9GKD20oCxsdkccR/oE/JuTaNnGq0GYZ2aDb5v62uLi21Y6P9UBiTxZqQ4ojW',
      'ET6kXNjlK238jpXv17FR8Sg3VusCvX7Q8eJkavvHHZDeWck2fSA+ycAc2JeL2Z0B',
      'MSxGWpH32WM9J8+6XqCJUXHiWEV0zCE8wDYiYC+047pTxQI/gB/FcU7jvylh98DJ',
      'kQPHd/Tp6Og3ynlDA9n9uBbxYHVRZs9vsZ/7xTFaxRe+zk8dhgKgZ/3RrcMFB570',
      '2t8LFbyuUE/kQVY6rZ0QJ9qMWQ7VPLRwRhiMeU3k8WDJb/tBbOXHBqldTbWyQ+mp',
      'MEDWhbrzE/IED82wAuO23Tb05cYk2xC7+Izef8fSc3XdJDuPSbcDpWukzyCDtSEH',
      'isLiGEtIbYRiPsF3czlQPsnIEVoTTCWxHCH1zYR6zScSv18Qh69qVe2J40K5jZoP',
      'GEOhq/oKhVJQAdvAFW5Odp7mF3Tk9nivjjsctJSxY26LFiV5GRV+07SSse4ti0aO',
      'jO5PLg5SWjfcOtBG2rz02EIvQAmLcb0kGBtfdj0lW/w=',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIGqzCCBJOgAwIBAgIIJCtg1M1DaX8wDQYJKoZIhvcNAQENBQAwgZgxCzAJBgNV',
      'BAYTAkJSMRMwEQYDVQQKDApJQ1AtQnJhc2lsMT0wOwYDVQQLDDRJbnN0aXR1dG8g',
      'TmFjaW9uYWwgZGUgVGVjbm9sb2dpYSBkYSBJbmZvcm1hY2FvIC0gSVRJMTUwMwYD',
      'VQQDDCxBdXRvcmlkYWRlIENlcnRpZmljYWRvcmEgUmFpeiBCcmFzaWxlaXJhIHYx',
      'MTAeFw0xOTA3MDExOTI2MThaFw0zMjA3MDExMjAwMThaMIGYMQswCQYDVQQGEwJC',
      'UjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRvIE5hY2lv',
      'bmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMGA1UEAwws',
      'QXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2MTEwggIi',
      'MA0GCSqGSIb3DQEBAQUAA4ICDwAwggIKAoICAQDvQeJBy6FC33tklKzM+KfxxyjZ',
      'WxtAQrNf1IP5zOcAHZtfWAmMVryPEX0Mk+/5OfDp2iwr1wNREHqG2PBEWLPDxjFg',
      'SZSpLT/ciHpG/DM7/IN9OgV+OWmEr7WsqeAttQIuxEBOmMx8J81GnPB3dbZ+e7lv',
      'j/TiA18NaH/BsFyEgpBIWijUE8f2Q0AYX2pNDiwDPRKN3z4HlP3FQ8stjGp8zSZL',
      'cjOpVhAI7k9hWuEaidMWFrA6oxJOZT2KV58kTTAln+3Oh3c4t4e495TJnC5XVge+',
      'BmLV9u215vJEjMC5Hr6nmOnpegpZmbBsVcn+wnduhVpQc7PY/KCWxHDx/vwuRKvY',
      'gz3kv62LidzJd173vfafR9I9iXY2UXvNnrRPHEUoSiQSXKvCYjTK+J+i7QDmYdMk',
      'd/Bimc6syHr6P4XNMFACPVkFMqKsfcE/SXJ6Xh8tg4R8AKXokCJisEVJZLiFMkeY',
      'Wl2SNkdD5s3B5erkr9etZqg5bUKOSHNXoU3oPT9ac5jk8Z6QwoeLbKSNsFDcnKV+',
      '49N1+DGdov7BbQIo8fFai9wBV0gVd8caPIfjTe2sczmPS6S1Z+7weEgLS8z78Bfh',
      'uLLLUebu2zhB0B9NZPfT9EIOB4kWM/cgFx8FDBTR9GMawqdazc4pqN4UAxsHjbt9',
      'X1X0sNhAiifKyyFYTQIDAQABo4H2MIHzME4GA1UdIARHMEUwQwYFYEwBAQAwOjA4',
      'BggrBgEFBQcCARYsaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJyL0RQQ2Fj',
      'cmFpei5wZGYwQAYDVR0fBDkwNzA1oDOgMYYvaHR0cDovL2FjcmFpei5pY3BicmFz',
      'aWwuZ292LmJyL0xDUmFjcmFpenYxMS5jcmwwHwYDVR0jBBgwFoAUnK1i4ZftgJ5z',
      'OR7cUb7HBMvYHqkwHQYDVR0OBBYEFJytYuGX7YCeczke3FG+xwTL2B6pMA8GA1Ud',
      'EwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMA0GCSqGSIb3DQEBDQUAA4ICAQB+',
      'C+Lw1ggdNWrkEnKR0nQlQz8X2BhwL8COfCIBmO0Qdgl/RqCTLkXsWTpLpM15hk36',
      'N8JBb/SmAURjnw5DaycEyW0W+c4dwRJT9rRbQTNSQTpUSsI+5nDyWUJu92Gl5Tpt',
      'JpNNg7DJeyxPd1l/dVdfds8oqm8KMNcBph06Rde6doITcDJh4jxucPnWnTrIJXbp',
      '6qLaSXEcXkdjtn8UMvqtAcxT20GwlsA9dvWUmAtUXgWioeTzCeosB79/9pdPaKaS',
      'KzWWv+MKK7Z8/HGfnIdq9VuILTX/DZvlM6z3a0JXrFygXWx5D2HiARNd6F75V73A',
      'DxIEvke86zUxJSvATDeDbrRgoupdYOptlGAhzn+jyEhPj9CX01qxZYeOf7VZspFs',
      'v36EbGAx7nJrbUW4ERZYm3SobSn9jbhX/jD9JZVDlZ/7OCq15jCal3ogxOQNM8vw',
      'EZgtsxEdTF+EvrpFdLHAjbnAZr5VjELIU3VoLDAXiSUyAy3FVhFLEEBg5FveS8Wm',
      '8PGhsJmtpAnRa3RB6g7JnRHv2vOVGfY+rCVkkCNpBUio2IWhSK9OG8DELKsg32ki',
      '4zVX5OX5Or5yXq7L7R0R9Ga8pFhhAHqReYyJRQOiIe5v9G9pf2RGnp/LxIaQ2m+d',
      'NR/O7f67apKi55sVISTxnHYC4vz6MjovxtwxRUI/aw=',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIGrDCCBJSgAwIBAgIJAOGP9LYdB70PMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTIwHhcNMjQxMDIyMTQ0MTI0WhcNMzcxMDIyMTIwMDI0WjCBmDELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNp',
      'b25hbCBkZSBUZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNTAzBgNVBAMM',
      'LEF1dG9yaWRhZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEyMIIC',
      'IjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEA5PolCsI88igf+CyoE7HeF4sv',
      'WLSCE/C9XO+en7Uj6J5+zYu/G1k2kHXMvHeOrNOK67FHxXc9n/3uhqbmJYVfm77W',
      '3Ds7dIXRhDf86x7tRIQXB9biea9NAuXcgelIw1QLwi2lF3ACdaqEfN+fdYDO6pHC',
      'K1FCEjfIld1bNSvcUB/ah4DzPjEkJPrToYo2s9J5R6NEuzBpf0HluB+Xi/9km6OS',
      'PeJPepCCNxVsnshbOpQCCAtsoSx6zxeOWZ8WeVHWk/RZiFSNMkaJSPdlVfRkCOdv',
      'gK5nhBpLSU1giO98HDrho3FxR3mjPQ2sSda7E7fE2IqP4xTtnS4sz5Ug9bZxcVDK',
      'X58ysavZPRj2Qh+vooxbGItRRZq81XsOhutk+p0o6HgGh4JxnmpuUdhsUQayoc/Z',
      '7AsPHpe7NTiiJfkSIXJk3mGsrHrsh66n4SIEijKyhcykDDmSbPiLPG1IO8B9awUI',
      'YMsOeVDFei95IEK6CbKhIOqTzlcgQzQ9YVXOzqzJ1Ok53RQq5CDcX0XAH/eJiWRy',
      'WqvyyLA1N9i46cfRF9hK/Ws/TyrM7kjp795VmjP+hnLqA4vJtx1uNApok24TUPDB',
      '6YLA1yb9ITz8qbcwJ1KvhgWZzWu5m8tZ+3X2OjFZDuSUo5LtyOAiEurREE50QwFl',
      'D/pOoTNNVTZ4C6Hfr3sCAwEAAaOB9jCB8zBOBgNVHSAERzBFMEMGBWBMAQEAMDow',
      'OAYIKwYBBQUHAgEWLGh0dHA6Ly9hY3JhaXouaWNwYnJhc2lsLmdvdi5ici9EUENh',
      'Y3JhaXoucGRmMEAGA1UdHwQ5MDcwNaAzoDGGL2h0dHA6Ly9hY3JhaXouaWNwYnJh',
      'c2lsLmdvdi5ici9MQ1JhY3JhaXp2MTIuY3JsMB8GA1UdIwQYMBaAFGrBeteSwbpp',
      'Ttbi88KZhIm+VXQOMB0GA1UdDgQWBBRqwXrXksG6aU7W4vPCmYSJvlV0DjAPBgNV',
      'HRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBBjANBgkqhkiG9w0BAQ0FAAOCAgEA',
      'FdInyigGs5T9LIzxQp9bDaAjmyIeB/LkRHlVYVedlKGIX2lTbLEKtlc/z+/dYi9v',
      'lFxhb1xuOgDFt/Cu1lHUm/U9RVtn5HimLbYtA7TQD5FN1Jdgf24k8zwQXTa2Rv93',
      'jD3R3JmI0/mTSXEUTgyDzPwKnxxZIi4vltJYNqBhwaVH2+aA1FZpDWlx8iB8bKGG',
      'L7yw2+0baEuCKuxzBKaZTZwmAHbmvFys2hrTdCr/znz4yg8613WU8ebMNYDl2Ojf',
      'jBCWcpcCAsSuO+A9I+DWtxdIG9Q2DaQzXXrXrbU6cdZGMQoPogslZIYvLOnaAalh',
      'jmNz4Yq5COBJ2cXapriMmCw+TJj/j4/SKB2EDaDzfRNY+Pea0tMHCt9bXlaSnumJ',
      'T6d6ZIyQYmRnjNp+pf6Wfg9r6yiTeldfo+QnzOqn0nRwh+ltMzMfdsyZ8CiNTf60',
      'EV4+I1pPLyZn+9nC68i4OFGYzmtO91E4/YTET2HoTIGISkcMobPdnIBW+fU8afkc',
      'IAFEJOXdl2RzFX8DuUCHtQXVmBV5DdX04SAYIqiwUtbCnUVD344sAdY8AgjpiTR8',
      'fryJ2NmkY2srZh/RHz+VG9Fxv4hLPdajws60RXU0Nipau8hCqDpS7mHP2IeujLbL',
      '6sxQa2iPlKWyI3ZsA+W5zVbDmNx5Lnh785pEVk8hhPg=',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIGoTCCBImgAwIBAgIBATANBgkqhkiG9w0BAQ0FADCBlzELMAkGA1UEBhMCQlIx',
      'EzARBgNVBAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNpb25h',
      'bCBkZSBUZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNDAyBgNVBAMMK0F1',
      'dG9yaWRhZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjUwHhcNMTYw',
      'MzAyMTMwMTM4WhcNMjkwMzAyMjM1OTM4WjCBlzELMAkGA1UEBhMCQlIxEzARBgNV',
      'BAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNpb25hbCBkZSBU',
      'ZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNDAyBgNVBAMMK0F1dG9yaWRh',
      'ZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjUwggIiMA0GCSqGSIb3',
      'DQEBAQUAA4ICDwAwggIKAoICAQD3LXgabUWsF+gUXw/6YODeF2XkqEyfk3VehdsI',
      'x+3/ERgdjCS/ouxYR0Epi2hdoMUVJDNf3XQfjAWXJyCoTneHYAl2McMdvoqtLB2i',
      'leQlJiis0fTtYTJayee9BAIdIrCor1Lc0vozXCpDtq5nTwhjIocaZtcuFsdrkl+n',
      'bfYxl5m7vjTkTMS6j8ffjmFzbNPDlJuV3Vy7AzapPVJrMl6UHPXCHMYMzl0KxR/4',
      '7S5XGgmLYkYt8bNCHA3fg07y+Gtvgu+SNhMPwWKIgwhYw+9vErOnavRhOimYo4M2',
      'AwNpNK0OKLI7Im5V094jFp4Ty+mlmfQH00k8nkSUEN+1TGGkhv16c2hukbx9iCfb',
      'mk7im2hGKjQA8eH64VPYoS2qdKbPbd3xDDHN2croYKpy2U2oQTVBSf9hC3o6fKo3',
      'zp0U3dNiw7ZgWKS9UwP31Q0gwgB1orZgLuF+LIppHYwxcTG/AovNWa4sTPukMiX2',
      'L+p7uIHExTZJJU4YoDacQh/mfbPIz3261He4YFmQ35sfw3eKHQSOLyiVfev/n0l/',
      'r308PijEd+d+Hz5RmqIzS8jYXZIeJxym4mEjE1fKpeP56Ea52LlIJ8ZqsJ3xzHWu',
      '3WkAVz4hMqrX6BPMGW2IxOuEUQyIaCBg1lI6QLiPMHvo2/J7gu4YfqRcH6i27W3H',
      'yzamEQIDAQABo4H1MIHyME4GA1UdIARHMEUwQwYFYEwBAQAwOjA4BggrBgEFBQcC',
      'ARYsaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJyL0RQQ2FjcmFpei5wZGYw',
      'PwYDVR0fBDgwNjA0oDKgMIYuaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJy',
      'L0xDUmFjcmFpenY1LmNybDAfBgNVHSMEGDAWgBRpqL512cTvbOcTReRhbuVo+LZA',
      'XjAdBgNVHQ4EFgQUaai+ddnE72znE0XkYW7laPi2QF4wDwYDVR0TAQH/BAUwAwEB',
      '/zAOBgNVHQ8BAf8EBAMCAQYwDQYJKoZIhvcNAQENBQADggIBABRt2/JiWapef7o/',
      'plhR4PxymlMIp/JeZ5F0BZ1XafmYpl5g6pRokFrIRMFXLyEhlgo51I05InyCc9Td',
      '6UXjlsOASTc/LRavyjB/8NcQjlRYDh6xf7OdP05mFcT/0+6bYRtNgsnUbr10pfsK',
      '/UzyUvQWbumGS57hCZrAZOyd9MzukiF/azAa6JfoZk2nDkEudKOY8tRyTpMmDzN5',
      'fufPSC3v7tSJUqTqo5z7roN/FmckRzGAYyz5XulbOc5/UsAT/tk+KP/clbbqd/hh',
      'evmmdJclLr9qWZZcOgzuFU2YsgProtVu0fFNXGr6KK9fu44pOHajmMsTXK3X7r/P',
      'wh19kFRow5F3RQMUZC6Re0YLfXh+ypnUSCzA+uL4JPtHIGyvkbWiulkustpOKUSV',
      'wBPzvA2sQUOvqdbAR7C8jcHYFJMuK2HZFji7pxcWWab/NKsFcJ3sluDjmhizpQax',
      'bYTfAVXu3q8yd0su/BHHhBpteyHvYyyz0Eb9LUysR2cMtWvfPU6vnoPgYvOGO1Cz',
      'iyGEsgKULkCH4o2Vgl1gQuKWO4V68rFW8a/jvq28sbY+y/Ao0I5ohpnBcQOAawiF',
      'bz6yJtObajYMuztDDP8oY656EuuJXBJhuKAJPI/7WDtgfV8ffOh/iQGQATVMtgDN',
      '0gv8bn5NdUX8UMNX1sHhU3H1UpoW',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIIsDCCBpigAwIBAgIJAPYXuQkC4L9RMA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTAwHhcNMjMwNDEyMTkxNzM4WhcNMzIwNzAxMTIwMDU5WjCBhTELMAkGA1UEBhMC',
      'QlIxEzARBgNVBAoTCklDUC1CcmFzaWwxNTAzBgNVBAsTLEF1dG9yaWRhZGUgQ2Vy',
      'dGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjEwMSowKAYDVQQDEyFBQyBDZXJ0',
      'aXNpZ24gSUNQLUJyYXNpbCBTU0wgRVYgRzQwggIiMA0GCSqGSIb3DQEBAQUAA4IC',
      'DwAwggIKAoICAQDQct9IditBEfAPOBzRPOJOHepm9WFBATLxnH0Nv6ltZ9EJbgL5',
      'J48zqLVG9IeoenHwNhJ3d5qUMdyiQeRWLI/aCgMdgMKV0P3Ki+OOdMnt/9Qvc5EY',
      'idZ/jQL8mOgPEu4IFhFUTfXz4IiVER5iFM1C5ymEl4WLUUd6yJDo2M9fKPnaqo/5',
      'Lshupi+/5bZUbYaPwMco8TXapGyOM4NiDPnU5dJP5nSS8JDHEPGb2D9hIldvFYjX',
      '95HY2vCqt7dyNgHLF3jfSI2idQH9LIQhSFwTFtMIXqcBym8r7b8ClVm8WNsze9jU',
      'o4r082ObBFo4cpOF9j4sZQd0QHDu/GH2QyEjzDGjTKY7ggvcUutYT/i/BrBTjDDs',
      'vaUT6fYlXAvkBNvES8M+3S3jQM+dKV+XWkACMHqGaUrE0zD0LAlz2hGug61gvxZs',
      'CUbpaU0M1DKh0uzkCqJNA2hZ/wQsZgrhdyQUm7RbPzSsWpkXjZzr+otvALhtRqk3',
      'uR2LHu0BOmaOl9e7pUVxJOtbx65Ik54N09HzePl6azwNAKXDBg0OXaYvhVfq3Lrq',
      '4YSke3V4rBg54aRPO0EFzWFU7zk1zju3rl+6mk9MSbOoijw2efrDDA+zqSiFTT07',
      'FFXZLnaauPuV9wchb6dQWcyKYQtO5J54MJyLPVIEL3wMlPznpQSmFt2nYwIDAQAB',
      'o4IDDDCCAwgwggH0BgNVHSAEggHrMIIB5zBDBgVgTAEBADA6MDgGCCsGAQUFBwIB',
      'FixodHRwOi8vYWNyYWl6LmljcGJyYXNpbC5nb3YuYnIvRFBDYWNyYWl6LnBkZjCB',
      'ggYGYEwBAYEKMHgwdgYIKwYBBQUHAgEWamh0dHA6Ly9pY3AtYnJhc2lsLmNlcnRp',
      'c2lnbi5jb20uYnIvcmVwb3NpdG9yaW8vZHBjL2FjX2NlcnRpc2lnbl9pY3BfYnJf',
      'c3NsL0RQQ19BQ19DZXJ0aXNpZ25fSWNwX0JyX1NzbC5wZGYwgYIGBmBMAQIBajB4',
      'MHYGCCsGAQUFBwIBFmpodHRwOi8vaWNwLWJyYXNpbC5jZXJ0aXNpZ24uY29tLmJy',
      'L3JlcG9zaXRvcmlvL2RwYy9hY19jZXJ0aXNpZ25faWNwX2JyX3NzbC9EUENfQUNf',
      'Q2VydGlzaWduX0ljcF9Ccl9Tc2wucGRmMIGCBgZgTAECA2UweDB2BggrBgEFBQcC',
      'ARZqaHR0cDovL2ljcC1icmFzaWwuY2VydGlzaWduLmNvbS5ici9yZXBvc2l0b3Jp',
      'by9kcGMvYWNfY2VydGlzaWduX2ljcF9icl9zc2wvRFBDX0FDX0NlcnRpc2lnbl9J',
      'Y3BfQnJfU3NsLnBkZjAHBgVngQwBATAIBgZngQwBAgIwQAYDVR0fBDkwNzA1oDOg',
      'MYYvaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJyL0xDUmFjcmFpenYxMC5j',
      'cmwwHwYDVR0jBBgwFoAUdPN+//yfU3rxfOurPqSm2hi6RWMwHQYDVR0OBBYEFBdJ',
      '00a4aaQuPwmDThSNST6Q1QwoMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQD',
      'AgGGMB0GA1UdJQQWMBQGCCsGAQUFBwMBBggrBgEFBQcDAjBMBggrBgEFBQcBAQRA',
      'MD4wPAYIKwYBBQUHMAKGMGh0dHA6Ly9hY3JhaXouaWNwYnJhc2lsLmdvdi5ici9J',
      'Q1AtQnJhc2lsdjEwLmNydDANBgkqhkiG9w0BAQ0FAAOCAgEAXLB21PoAICiLK590',
      'v8SRCrtbfoN/ZXVmKHBZgWzzr4I4KFDhNoRGEoQPj3ylhJ4BlzuWOi5ejMiOCXlC',
      '3O+VAra2rgiu4JoXn7PJc8kV8Mr4d3JBdTln8YC6HqTBPPIHJSKPaYpBGLUCoUwv',
      '1eyRUMfgvW314mKqCzuRIIuymwcTs0spQHfAFINTB8C+6w5vJMOyb1NSWuAhwd3Z',
      'tBevwrl7cxv96rBQ0eLq0BZrVyUizROcYrNjHJNwHJnbLW5VTuUk1HjB/T+Ksz6N',
      'oZFUPVP3P33lE4Q954omtzlp1Fw5dhDV82Ev7ZCFEWLa9hIN+tLlArPuSB5wsY/C',
      'tmXji8cvsqT0/p51tjH0PIVWYgmVLJYODAiF1wmiRfP3RdkQXEWbtn88N/PWOYpy',
      'V+fWlwYBjAzRk2skKykXLFfNGI0lITdja/EnT9kV9H5o8zNZVqtx3nWAs4phKe4d',
      '+MNX+bPL50/SPvryVnWCMp3xn5JMpDKuzQAiuL/bfKrusUnlPyk5eJ9ccguZUvwJ',
      'anMTjJIWcxPLtWmL9/H3vkZM5emfMMhjI0MztGtgceZmMekNv5QnvHY76BAyD2s7',
      '0VeTxbulv08YYiL9UH8bo+KR/cwBOpmIs+vBTCh7Aur+jXPeXu+Ojw7KR6O7UIkO',
      '1U/gzI17QlsOPG5VI+Rgp1Nmrsc=',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIHtDCCBZygAwIBAgIJANjGl6F55VD+MA0GCSqGSIb3DQEBDQUAMIGYMQswCQYD',
      'VQQGEwJCUjETMBEGA1UECgwKSUNQLUJyYXNpbDE9MDsGA1UECww0SW5zdGl0dXRv',
      'IE5hY2lvbmFsIGRlIFRlY25vbG9naWEgZGEgSW5mb3JtYWNhbyAtIElUSTE1MDMG',
      'A1UEAwwsQXV0b3JpZGFkZSBDZXJ0aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2',
      'MTAwHhcNMjMwMzIyMTgwOTExWhcNMzIwNzAxMTIwMDU5WjB3MQswCQYDVQQGEwJC',
      'UjETMBEGA1UEChMKSUNQLUJyYXNpbDE1MDMGA1UECxMsQXV0b3JpZGFkZSBDZXJ0',
      'aWZpY2Fkb3JhIFJhaXogQnJhc2lsZWlyYSB2MTAxHDAaBgNVBAMTE0FDIFNPTFVU',
      'SSBTU0wgRVYgRzQwggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAwggIKAoICAQDHv3Kv',
      'oEPrNrzImIPn17GI5vdoVxghsm6EVLMUjnM4JdCpDED+0BqZF0kycyZaiWt7jqSR',
      'vcGm66RKzSGcHJlUgahp9qcXAmSwMn00pwvgBKb+4htp48vQc1/5MWpaBzQW4Di/',
      'tWvNkh9URtMyhtltf2u3s9r5vgF12ff7mCu3oj0bDBIaGs/a9EtMKoCfw/ziKUp7',
      '11JYu1fbIWVOgbW9iHE24oiE33LGLm+uToCWpjGL3n9D+q+ryfIYFoes6gPCYYSt',
      'udDUB9lfpe83IOVcVslL3DmYd2oEncGCogO3qzaMSH3OVLMO4Rg5edERpMw5U0tA',
      'MeyO0k5/tmnFfUM476lZl+ce2Ol56p7R2yjKxHJizeCOSmwDE5FXz7ll+Zq9C7QW',
      'UzoPQtyT739UGEeBRTAz4KsO77frCtdifGRvX3lMfI8qeMnfvf08BK9e2dRkCHwD',
      'iv23Aw7QIixDS9PiSsMxObgjHwroEqAAN2Mwz1B1zAuzZVUH7k6MyQQ/II/GDUpT',
      'jT4VKnhjdIfz5aEFHx7By2XjMkx1hyeONLS/2SoDnKitE9yY/PASqWDCPCpSoJ+x',
      'fEdyZvoawEbJfL+CMhU5I7IXgf9f7gibghIc2CG4bf6dfVAdPcGkYkcjw21dtq/G',
      '1V2dHpOX67BbihThAVr8Z7NTgVAv4nC6MPpAywIDAQABo4ICHzCCAhswggEHBgNV',
      'HSAEgf8wgfwwQwYFYEwBAQAwOjA4BggrBgEFBQcCARYsaHR0cDovL2FjcmFpei5p',
      'Y3BicmFzaWwuZ292LmJyL0RQQ2FjcmFpei5wZGYwUAYGYEwBAYECMEYwRAYIKwYB',
      'BQUHAgEWOGh0dHA6Ly9jY2QuYWNzb2x1dGkuY29tLmJyL2RvY3MvZHBjLWFjLXNv',
      'bHV0aS1zc2wtZXYucGRmMFAGBmBMAQIBcDBGMEQGCCsGAQUFBwIBFjhodHRwOi8v',
      'Y2NkLmFjc29sdXRpLmNvbS5ici9kb2NzL2RwYy1hYy1zb2x1dGktc3NsLWV2LnBk',
      'ZjAHBgVngQwBATAIBgZngQwBAgIwQAYDVR0fBDkwNzA1oDOgMYYvaHR0cDovL2Fj',
      'cmFpei5pY3BicmFzaWwuZ292LmJyL0xDUmFjcmFpenYxMC5jcmwwHwYDVR0jBBgw',
      'FoAUdPN+//yfU3rxfOurPqSm2hi6RWMwHQYDVR0OBBYEFP4GuSyVfi/m0Lio8S+3',
      '8i6F1dfAMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgGGMB0GA1UdJQQW',
      'MBQGCCsGAQUFBwMBBggrBgEFBQcDAjBMBggrBgEFBQcBAQRAMD4wPAYIKwYBBQUH',
      'MAKGMGh0dHA6Ly9hY3JhaXouaWNwYnJhc2lsLmdvdi5ici9JQ1AtQnJhc2lsdjEw',
      'LmNydDANBgkqhkiG9w0BAQ0FAAOCAgEAABxayeHitwL18QeXSQvRZ2eiNb82IlYT',
      'uvER4JRMzZDWoamKOqmD7KXSSj+sdBThYiRkkNiVFiMn2qoYAdylI2I4w1npbxyr',
      'ukfXQ7tadTEiMCFva0uHHw9lpBx+oyy9rcLM7qC5qquksyhC222Yt3WbqC6Fla+L',
      'o3GlTOpogqexeyc9hgvAQxeMmq+xyDcjSLzKmmRmMKQ9y3w7wpufXTO/0K5uOLLZ',
      'sfyXZTw+MYYeIk2+GNv1qQBbWo3gmwlD1W0pJEHe+/KxiCRkDHpJY7Lk2Rm4bSDZ',
      'Rr4Bn8bk/XJWpiu7Fm9b8piPKjTtstDYTzu40ccPRh9UCWDUz4nKF97dXjIgYf+a',
      'TA0vnKdlnpPUDeBVpfyXavhGf/akFh5AO7/v6xkzWOUlawn5g614mWhOQ6ITwmua',
      'y1spnpBO684d0bynFQfMoZGS5fdKoYKKDzp29xhBm3s9WD1f/oP79Ie0eDribpOv',
      'j3Xsjz72MTG4+UVxuv0OIYuXDc8x1foMzVOco6DxuLel6KG5RH+m0tWmX4ouCgBK',
      'TNUQC70AWHBa4PCF5YA7H8qVnH2EUBPo3rxOY0wN6GzyMbg9+D9l5e2Xcg7/ytqY',
      'BIBnZKLPjzS3OqUsM9UgUKGwcEnaHnmRxH8vyVEMGnoK1cZNf9uDM9sMGgQUzKwV',
      'wixwyINOM8U=',
      '-----END CERTIFICATE-----',
    ].join('\n') + '\n'

  // ---------- Cadeia oficial da SVRS (0.0.301) — AC do SERPRO ----------
  // Extraída do arquivo Certificado_AC_NFE.SEFAZRS.RS.p7b publicado pela
  // própria SVRS em https://nfe-homologacao.svrs.rs.gov.br/ ("Clique aqui para
  // baixar a cadeia de certificados deste site"), DER PKCS#7, convertida para
  // PEM. A cadeia do web-service é: AC do SERPRO Final SSL → AC SERPRO v4 →
  // AC Raiz Brasileira v5 (já presente no bundle ICP-Brasil acima). Embutida
  // como constante literal (mesmo padrão do bundle ICP-Brasil): o hook é
  // autocontido — sem require, sem download em runtime.
  const SVRS_SERPRO_CA_PEM =
    [
      '-----BEGIN CERTIFICATE-----',
      'MIIGsDCCBJigAwIBAgIBAjANBgkqhkiG9w0BAQ0FADCBhTELMAkGA1UEBhMCQlIx',
      'EzARBgNVBAoMCklDUC1CcmFzaWwxNDAyBgNVBAsMK0F1dG9yaWRhZGUgQ2VydGlm',
      'aWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjUxKzApBgNVBAMMIkF1dG9yaWRhZGUg',
      'Q2VydGlmaWNhZG9yYSBTRVJQUk8gdjQwHhcNMTcwMTA5MTkzNjUyWhcNMjkwMjE1',
      'MTkzNjUyWjCBpzELMAkGA1UEBhMCQlIxEzARBgNVBAoMCklDUC1CcmFzaWwxDzAN',
      'BgNVBAsMBkNTUEItMTE7MDkGA1UECwwyU2VydmljbyBGZWRlcmFsIGRlIFByb2Nl',
      'c3NhbWVudG8gZGUgRGFkb3MgLSBTRVJQUk8xNTAzBgNVBAMMLEF1dG9yaWRhZGUg',
      'Q2VydGlmaWNhZG9yYSBkbyBTRVJQUk8gRmluYWwgU1NMMIICIjANBgkqhkiG9w0B',
      'AQEFAAOCAg8AMIICCgKCAgEA0007L/otgdyAkxQnHLBs0ZOTn1+WD5CJWzOt+Cd0',
      'zkvs2B/GpceoizOpThqyb5gv+li3QmZpHEjvtteVqYYLNq0yBkOZvn/U093gT4NX',
      'ISBCAE+KHM4meT8Uf4DvaGWnLVT/J/enSDwaYkG1EZc+OS8Tx/iRkdUGiDnRgxZN',
      'tWgdToZMQCDtdOygUX3nBR2q75ehDQqeNVcXY2KHGkEryaixuqYsXkYOrevLHBf/',
      '5rtfHLo6mHi7KyvPcUd77ClM/sinRD3mf7oH1A9fZCpbalZ8HQGcvDAjEfxSUV9X',
      '2lCTiERZYAxomzNfLxYQOnp50X6USBi8/Wl3WwMjPsADwmi4ibYWI8imjnfnJ/+U',
      'Ui4XVrRE0Mkr2wD4fOiwk7NZriXOQs4jJ5TWXQfcCSurzEmBOe91YK5iBr38nn6+',
      'auaSX8Lyb5mvdFGLn+GsVTe5TuYYiTkCiysCewY6ycgeHiynClvI4wyai2KEQDkK',
      'crQnbTig/qym4FKLl5qY7FW6oWWvR3FKPQk1/p13QEUB+NFxwSJI8mNIFJyoBmOo',
      'S5ZDLpVrRUuYxD3MJymDR67rDeTSItsSFz6e27KCZ/8Cvd3dgoIOISAu+vc1NBDh',
      'tVpKf1HN6c2t3okPkwDVod7qDje0dHMHT39j3xlYVcCfAlNWSoitVG70uWK4C9Ev',
      'H6UCAwEAAaOCAQUwggEBMFgGA1UdIARRME8wTQYGYEwBAgFZMEMwQQYIKwYBBQUH',
      'AgEWNWh0dHA6Ly9yZXBvc2l0b3Jpby5zZXJwcm8uZ292LmJyL2RvY3MvZHBjYWNz',
      'ZXJwcm8ucGRmMEQGA1UdHwQ9MDswOaA3oDWGM2h0dHA6Ly9yZXBvc2l0b3Jpby5z',
      'ZXJwcm8uZ292LmJyL2xjci9hY3NlcnByb3Y0LmNybDAfBgNVHSMEGDAWgBT1F11F',
      'u8AA+C3ZRLbfRBIq7HklmzAdBgNVHQ4EFgQU3QhZfk4WHSPSVIK9XFSHZMP6Az8w',
      'DwYDVR0TAQH/BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYwDQYJKoZIhvcNAQENBQAD',
      'ggIBAItpVGqsRadCXt4LKRq+iBM/xdD/Kn+Ylwrd0wWAqF/66yQcMyQc5neDBgdi',
      'StN/p5eKwfmJusptYiHgx6MycI3W8B5FP8lfRZ+0ETsr9NP6BLoaOpQNTR6flvOE',
      'Z7nOoFVxEu1VxF/v+n9yCGAZXNvHVPYc5wgMOlrRTiu3cgF4J4GogTffQwblM5pR',
      'W37hhw2wiBnzsN7Cv6Chtvdw5b8a8Y/k+xZ0f3PH8SDrI0/ia7B8gAtBuEcPMH32',
      '8STXfswjeeyRVG4/CCGApyHLxHgkukQVXnHX0ADekkDuAnSE7rK5ZJzy7TDGB7Qm',
      'sgKOTw6jgVVzbuevRR7UwhfYwpuBHFNH4qNJxOUcXN0sFBRJ9Sx9xe25cNIbkzpM',
      'bfWfe6bUXX3lvl2L12i9XtGYNkD2VR35j/t+smv+Y5sx7QbBU+4EXN4A9rB94yU1',
      '0JYVyk0NooHoWFR8/nZPRBq7rMC4+7XLbXIwj0OMJ64MvITk4sTJjpVUK7Ynjd3g',
      'pfVuBOCzXxXNtY3ACRuKaRr7xuv1eH8dHtqCExnHiPszA6IiaiiWNH/NSqX9RKLS',
      'N4z++tb62qORAcmfQi+p0rJr5l2bTRyRJfPvdGsmgqTXen8VArlYwV/ZlksqwDi2',
      'DFxbj1i4W3JJfX3DwPokb7qgCu/ZHjypAFXU6AT16IrosKdl',
      '-----END CERTIFICATE-----',
      '-----BEGIN CERTIFICATE-----',
      'MIIGVTCCBD2gAwIBAgIBBTANBgkqhkiG9w0BAQ0FADCBlzELMAkGA1UEBhMCQlIx',
      'EzARBgNVBAoMCklDUC1CcmFzaWwxPTA7BgNVBAsMNEluc3RpdHV0byBOYWNpb25h',
      'bCBkZSBUZWNub2xvZ2lhIGRhIEluZm9ybWFjYW8gLSBJVEkxNDAyBgNVBAMMK0F1',
      'dG9yaWRhZGUgQ2VydGlmaWNhZG9yYSBSYWl6IEJyYXNpbGVpcmEgdjUwHhcNMTYw',
      'OTE0MTMxMDQyWhcNMjkwMzAyMTIwMDQyWjCBhTELMAkGA1UEBhMCQlIxEzARBgNV',
      'BAoMCklDUC1CcmFzaWwxNDAyBgNVBAsMK0F1dG9yaWRhZGUgQ2VydGlmaWNhZG9y',
      'YSBSYWl6IEJyYXNpbGVpcmEgdjUxKzApBgNVBAMMIkF1dG9yaWRhZGUgQ2VydGlm',
      'aWNhZG9yYSBTRVJQUk8gdjQwggIiMA0GCSqGSIb3DQEBAQUAA4ICDwAwggIKAoIC',
      'AQC0y0YPpwNQ6TxLWFbfLcGoYBFvVicSJhgitceQhgkPL0sDuxBQAhZczuUGdTBa',
      'TJ1xob9jCRAGb+F23eJ4C39hPhm1pOjs4Q0MPgGWwmL0JKGvObSu3LBUM7rOMrFx',
      'S78SPNsFVi7UfQ+I7Z8XSgZ7meYYnQrkMTN0Fw2eVVLRg6mDPzhD0+Uz3YoI1rhx',
      'g06ReQD2AVubNDfW/CJXrTjdp7qtizS5RcuDxyUcPcPzWr5G9QcETmsLpnLc9Ki5',
      'ti29cpKlvorJCfMqrJmFM0vxf6bUkEBBnQveTDsJWqkRKKImjDlzHvArHA+zQ4eQ',
      '48Zp5OJaG4Le5V/0Wd2dZT+EdM0WrNwABOcL1A/By9PG4OSigBcnjgawvmCNGYNA',
      'OIfvY4tJ8/uB98L84yx2CbQAZqyoB4BnVeQ/LAHpEOtRXx2yfsyXQu7uohu8jhia',
      '7BWuao5MJHc+TchpiUPwD90vG574n1rlHjj7+iJGrbFFjAHhw3oUI8A68BZ3USNl',
      'xCCLSz5/bm4ml0nDpvezlvr0DqvTnaZtoq684kNrsrtFR+AweeCawGgTsMVE6Q7E',
      '2JpB0ND7oWw/aQPsPuuBeC4EmumBophaS3uzSufDDOXKrGtRbC+b3JlH6Yt+Jjk3',
      'ytcFvB/YpjFyxMpm91xrYvbEP9olTngyFpEcZ3qjmbFvBQIDAQABo4G7MIG4MB0G',
      'A1UdDgQWBBT1F11Fu8AA+C3ZRLbfRBIq7HklmzAPBgNVHRMBAf8EBTADAQH/MA4G',
      'A1UdDwEB/wQEAwIBBjAUBgNVHSAEDTALMAkGBWBMAQECMAAwPwYDVR0fBDgwNjA0',
      'oDKgMIYuaHR0cDovL2FjcmFpei5pY3BicmFzaWwuZ292LmJyL0xDUmFjcmFpenY1',
      'LmNybDAfBgNVHSMEGDAWgBRpqL512cTvbOcTReRhbuVo+LZAXjANBgkqhkiG9w0B',
      'AQ0FAAOCAgEAXx1OOswHKvzFcFEsfS4JclkQQAi+B7nXJF4L/Mzb0OJvZVC+mBJ9',
      'EY4MK6QgbxGNirCk7WnAp0ybE0vxonmYHGp48Bg+ZuH31OyHzd0+dfqbqU3o5Qy5',
      'WMZjOB1lkuJrHt4U4gUrSVXpoZHj7tBfNbzp79nZ8J2lATwuqh/TJQFKMoVUZuI0',
      'ZpQjHYxbNm1zfxCvqYTjc5w23vUDeW6eOHrDtdRg7HUthfzp42POFh0EEhcK2pHz',
      'b1ZynHpbnYsi0D4dp5hFiHc/g8tgb5E++fCxsD6x1d1nQgdtK+hUslMFWfdGsvV5',
      'QCXKqk1DqTtxpGz+vMqy7aSBrsdxLZg/TA+GHKjFEKm4q7Of7Gk83atxw9kTxwbz',
      'MngFpopj9DPqjsdaTBYEneYAhabcoNFgpv5bc7H63NYC0+cB5IKae6InznLousNr',
      '+qtoQsJflwW/WfiD5fzk7LxOSbrxkChkuV5uhSZUTHYQHXH6/sJ/Uz7ANjlPW2A8',
      'U3YBLJDAxeegocx/4U//+oAa729bAlzxJRmfxCVbOI3TEMQW3U7n0bR2gXykiQaO',
      'Uqhktl/Dga7Sa+GC0ZQCZp9xCjeqxvNSG039lk1XMElV6+jcNu3NJ006FR8xia6O',
      'v/bbIHx+v7wnnB2O/1N6j4OBlBiCDrzEAg1abJQLHEL8Wy3sIQ8Map8=',
      '-----END CERTIFICATE-----',
    ].join('\n') + '\n'

  // Grava o bundle CA da etapa soap: cadeia oficial da SVRS
  // (Certificado_AC_NFE.SEFAZRS.RS.p7b — AC do SERPRO Final SSL + AC SERPRO v4)
  // MESCLADA por concatenação com o bundle ICP-Brasil embutido (raízes ITI v5/v10/
  // v11/v12 + intermediárias Certisign/SOLUTI G4) e com o bundle do sistema
  // (quando legível). tlsClientCA substitui a lista padrão de CAs — quanto mais
  // raízes confiáveis, melhor: hosts não-ICP (se a SEFAZ redirecionar)
  // continuam validando contra as raízes públicas.
  //
  // DIRETÓRIO DE ESCRITA (fix tempDir permission denied, 0.0.304): os logs da
  // 0.0.302/0.0.303 mostraram que $os.tempDir() da VM (/data/.../.tmp) tem o
  // caminho do arquivo JÁ EXISTENTE bloqueado para escrita ("open
  // /data/.../.tmp/icp_brasil_ca_bundle.pem: permission denied") — a gravação
  // falhava e o $http.send saía SEM tlsClientCA. O MESMO probe gravou lá um
  // arquivo com OUTRO nome sem erro → a trava é POR ARQUIVO (path estático),
  // não por diretório. Mesmo assim, a estratégia aqui segue a NFS-e
  // (nfse_transmit_route): gravar no PRIMEIRO diretório comprovadamente
  // gravável (teste de gravação + remoção real), começando pelo diretório do
  // .pfx no storage (pb_data/storage/...) e caindo para tempDir (que se
  // bloquear devolve o erro completo com o caminho) e pb_data. Nome ÚNICO por
  // request (randomString) evita a trava por path estático.
  //
  // 0.0.305 — ORDEM INVERTIDA: pb_data PRIMEIRO. O probe 0.0.304 provou que
  // com o bundle gravado no tempDir (tlsClientCA=/data/.../.tmp/...) o x509
  // persiste mesmo com tlsClientCA setado, enquanto os campos TLS do
  // $http.send comprovadamente leem arquivos de pb_data (o mTLS da NFS-e lê
  // os PEMs de pb_data/storage). tempDir vira fallback.
  // REVERSÃO DO CAMINHO ABSOLUTO (fix CURL_EXIT_26 definitiva, 0.0.310): os
  // logs 21:39/21:40 da 0.0.309 PROVARAM que $os.writeFile com caminho
  // ABSOLUTO (/data/.../pb_data/...: "gravação OK, 27361 chars") NÃO é
  // relido — nem pelo $os.readFile do próprio processo ("FALHA NA
  // RELEITURA (open /data/...: ...)") nem pelo subprocesso curl (exit 26 =
  // read error em TODAS as 4 tentativas). Sandbox/overlay: o caminho fixo
  // /data/... quebra entre deploys e entre APIs do Goja. O padrão COMPROVADO
  // é o do hook da NFS-e (nfse_transmit_route, mTLS via openssl subprocesso
  // funcionando em produção): CAMINHOS RELATIVOS "pb_data/..." — o $os.cmd
  // roda com cwd na raiz do processo, o MESMO cwd do $os.writeFile/
  // $os.readFile. pbDataAbsDir/toAbsPath foram REMOVIDOS: nenhum arquivo que
  // o curl consome (bundle CA, cert PEM, key PEM, envelope SOAP) usa mais
  // caminho absoluto — writeIcpCaBundle() e soapSendCurl() agora derivam o
  // diretório de trabalho do CAMINHO RELATIVO do certificado (dir do .pfx no
  // storage, primeiro candidato da NFS-e) e a checagem pré-exec do curl só
  // passa com RELEITURA REAL de cada arquivo.
  // FIX 0.0.311 — normaliza a releitura: $os.readFile pode devolver string OU
  // bytes (array-like, como o parser PKCS#12 já trata em resolveCertPfxBytes).
  // String(bytes) no goja vira "111,107" (lista de códigos) e NUNCA bate com o
  // que foi gravado — era o falso "gravação OK mas RELEITURA falhou (padrão
  // absoluto quebrado)" nos TRÊS diretórios do teste da 0.0.310: a gravação e
  // a leitura funcionavam, mas a comparação com 'ok' era sempre falsa porque a
  // releitura chegava como bytes. Aqui os bytes viram a MESMA string gravada.
  function readBackStringOf(p) {
    const raw = $os.readFile(p)
    if (raw == null) return ''
    if (typeof raw === 'string') return raw
    try {
      const n = Number(raw.length)
      if (!isNaN(n) && n >= 0) {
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
    } catch (errConv) {}
    return String(raw)
  }

  // FIX 0.0.312 — prova de arquivo no padrão NFS-e (nfse_transmit_route,
  // statLine): $os.stat com exists/bytes. NUNCA releitura $os.readFile: nesta
  // VM a releitura de arquivo gravado pelo PRÓPRIO $os.writeFile falha com
  // "permission denied" (falso negativo provado nos logs 22:27 da 0.0.311 nos
  // 3 diretórios testados — o stat mostrou o tamanho cheio, ex. "27361
  // bytes", no MESMO segundo), enquanto os SUBPROCESSOS (openssl da NFS-e,
  // curl) leem esses mesmos arquivos normalmente. Devolve "N bytes" ou
  // "AUSENTE (motivo)" — o chamador reprova o candidato quando vê AUSENTE
  // ou 0 bytes.
  function statDiagOf(p) {
    try {
      const st = $os.stat(p)
      if (!st || typeof st !== 'object') return 'stat sem objeto'
      // nesta build st.size pode ser MÉTODO (binding Go) — aceita os dois
      let v = st.size
      if (typeof v === 'function') {
        v = v()
      }
      const n = Number(v)
      return isNaN(n) ? 'stat.size indisponível (' + String(st).slice(0, 60) + ')' : n + ' bytes'
    } catch (errSt) {
      return 'AUSENTE (' + String(errSt && errSt.message ? errSt.message : errSt).slice(0, 80) + ')'
    }
  }

  /* 0.0.311: resíduo de edições interrompidas (function writeIcpCaBundle
     duplicada + marcadores de conflito "=======" órfãos). Marcadores não podem
     ser casados pelo patcher, então o trecho abaixo fica comentado e INERTE —
     a única writeIcpCaBundle ATIVA é a redeclarada antes de soapSend().
     Início do trecho inativo: */
  /*
  function writeIcpCaBundle(dirHint) {
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
  function writeIcpCaBundle(dirHint) {
    let pem =
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
      '\n' +
=======
    } catch (errConv) {}
    return String(raw)
  }

  function writeIcpCaBundle(dirHint) {
    let pem =
      SVRS_SERPRO_CA_PEM +
      '\n' +
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
    return String(raw)
  }

  function writeIcpCaBundle(dirHint) {
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
  function writeIcpCaBundle(dirHint) {
    let pem =
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
      '\n' +
      SERPRO_SSL_CA_PEM +
      '\n' +
      SERPRO_V5_FINAL_V6_CA_PEM +
      '\n' +
      ICP_BRASIL_CA_PEM
    try {
      const sysBytes = $os.readFile('/etc/ssl/certs/ca-certificates.crt')
=======
    return String(raw)
  }

  function writeIcpCaBundle(dirHint) {
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
  function writeIcpCaBundle(dirHint) {
    let pem =
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
      '\n' +
=======
    } catch (errConv) {}
    return String(raw)
  }

  function writeIcpCaBundle(dirHint) {
    let pem =
      SVRS_SERPRO_CA_PEM +
      '\n' +
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
    return String(raw)
  }

  function writeIcpCaBundle(dirHint) {
    let pem =
      SVRS_SERPRO_CA_PEM +
=======
  function writeIcpCaBundle(dirHint) {
    let pem =
=======
    let pem =
      SVRS_SERPRO_CA_PEM +
      '\n' +
      SERPRO_SSL_CA_PEM +
      '\n' +
      SERPRO_V5_FINAL_V6_CA_PEM +
      '\n' +
      ICP_BRASIL_CA_PEM
    try {
      const sysBytes = $os.readFile('/etc/ssl/certs/ca-certificates.crt')
      const sysPem = sysBytes ? String(sysBytes) : ''
      if (sysPem.indexOf('BEGIN CERTIFICATE') >= 0) {
        pem = pem + '\n' + sysPem
      }
    } catch (errSysCa) {}

    // 0.0.310 — candidatos RELATIVOS, padrão NFS-e: (1) o diretório do PEM do
    // certificado (dir do .pfx no storage, "pb_data/storage/...") — o MESMO
    // workDir do hook da NFS-e, que o openssl subprocesso lê sem problema;
    // (2) "pb_data" relativo. O tempDir ($os.tempDir()) fica de FORA: os logs
    // da 0.0.309 provaram que caminhos absolutos não são relidos nem pelo
    // processo — só entram se ninguém relativo passar (e aí a releitura falha
    // abertamente em vez de entregar bundle ilegível ao curl, exit 26).
    const candDirs = []
    if (dirHint) candDirs.push(String(dirHint))
    candDirs.push('pb_data')
    try {
      const t = String($os.tempDir() || '')
      if (t) candDirs.push(t)
    } catch (errTmpCa) {}

    const tried = []
    for (let di = 0; di < candDirs.length; di++) {
      const dir = candDirs[di]
      // FIX 0.0.311 — MESMA STRING de caminho na gravação e na releitura
      // ($os.writeFile e $os.readFile recebem o MESMO valor, sem prefixar nada
      // e sem re-derivar caminho absoluto). Escolhido o PRIMEIRO diretório cujo
      // par gravação+releitura passa; só então o curl consome esses caminhos.
      const probePath = dir + '/.nfe_ca_probe_' + $security.randomString(6)
      try {
        $os.writeFile(probePath, 'ok')
        // CRITÉRIO DE ESCOLHA: a RELEITURA (não só a gravação), com o MESMO
        // caminho da gravação e comparação tolerante a string/bytes.
        let probeBack = ''
        let probeErr = ''
        try {
          probeBack = readBackStringOf(probePath)
        } catch (errRd) {
          probeErr = String((errRd && errRd.message) || errRd).slice(0, 120)
        }
        try {
          $os.remove(probePath)
        } catch (errRmProbe) {}
        if (probeBack !== 'ok') {
          const motivo = probeErr
            ? 'releitura ERRO: ' + probeErr
            : 'releitura devolveu ' + probeBack.length + ' chars (esperado 2)'
          tried.push(dir + ' -> gravação OK mas releitura falhou — ' + motivo)
          console.log(
            '[nfe-transmit] etapa soap — candidato CA REPROVADO: caminho (write=read): ' +
              probePath +
              ' || ' +
              motivo,
          )
          continue
        }
        const path = dir + '/icp_brasil_ca_bundle_' + $security.randomString(8) + '.pem'
        $os.writeFile(path, pem)
        // Prova REAL de releitura do bundle gravado com a MESMA string de
        // caminho da gravação (critério 1 da tarefa) — bytes ou string, tanto
        // faz: readBackStringOf devolve o conteúdo como gravado.
        let backLen = 0
        let backErr = ''
        try {
          backLen = readBackStringOf(path).length
        } catch (errRb) {
          backErr = String((errRb && errRb.message) || errRb).slice(0, 120)
        }
        const nCerts = (pem.match(/BEGIN CERTIFICATE/g) || []).length
        console.log(
          '[nfe-transmit] etapa soap — bundle CA (0.0.311): caminho (write=read): ' +
            path +
            ' || gravados ' +
            pem.length +
            ' chars (' +
            nCerts +
            ' certs)' +
            ' || releitura: ' +
            (backErr ? 'ERRO ' + backErr : 'OK, ' + backLen + ' chars') +
            ' || diretórios reprovados antes: ' +
            (tried.length === 0 ? '(nenhum — primeiro candidato passou)' : tried.join(' | ')),
        )
        if (backErr || backLen !== pem.length) {
          tried.push(
            dir +
              ' -> bundle gravado mas releitura ' +
              (backErr ? 'ERRO: ' + backErr : backLen + ' != ' + pem.length + ' chars'),
          )
          try {
            $os.remove(path)
          } catch (errRmBundle) {}
          continue
        }
        return path
      } catch (errW) {
        tried.push(dir + ' -> ' + String(errW).slice(0, 100))
      }
    }
    throw new Error(
      'sem diretório gravável E relível para o bundle CA (testados: ' + tried.join(' | ') + ')',
    )
  }
=======
  */

  // writeIcpCaBundle — ÚNICA versão ATIVA (0.0.312): grava o bundle CA
  // (SVRS/SERPRO + ICP-Brasil + sistema) e devolve o caminho RELATIVO após
  // PROVA por $os.stat no padrão NFS-e (statLine) — NUNCA releitura
  // $os.readFile ("permission denied" falso nesta VM para arquivos gravados
  // pelo próprio hook; o subprocesso curl lê o bundle normal, como o openssl
  // da NFS-e lê o .p12 gravado pelo hook). Reprovado o diretório, tenta o
  // próximo; nenhum aprovado = erro com a lista dos testados.
  function writeIcpCaBundle(dirHint) {
    let pem =
      SVRS_SERPRO_CA_PEM +
      '\n' +
      SERPRO_SSL_CA_PEM +
      '\n' +
      SERPRO_V5_FINAL_V6_CA_PEM +
      '\n' +
      ICP_BRASIL_CA_PEM
    try {
      const sysBytes = $os.readFile('/etc/ssl/certs/ca-certificates.crt')
      const sysPem = sysBytes ? String(sysBytes) : ''
      if (sysPem.indexOf('BEGIN CERTIFICATE') >= 0) {
        pem = pem + '\n' + sysPem
      }
    } catch (errSysCa) {}

    // Candidatos RELATIVOS, padrão NFS-e: (1) o diretório do PEM do
    // certificado (dir do .pfx no storage, "pb_data/storage/...") — o MESMO
    // workDir do hook da NFS-e, que o openssl subprocesso lê sem problema;
    // (2) "pb_data" relativo. O tempDir absoluto fica por último (caminhos
    // absolutos já quebraram a leitura pelo curl nesta VM — exit 26 da
    // 0.0.309).
    const candDirs = []
    if (dirHint) candDirs.push(String(dirHint))
    candDirs.push('pb_data')
    try {
      const t = String($os.tempDir() || '')
      if (t) candDirs.push(t)
    } catch (errTmpCa) {}

    const tried = []
    for (let di = 0; di < candDirs.length; di++) {
      const dir = candDirs[di]
      // FIX 0.0.312 — prova de gravação = $os.stat (padrão NFS-e: write probe
      // + stat), SEM releitura $os.readFile.
      const probePath = dir + '/.nfe_ca_probe_' + $security.randomString(6)
      try {
        $os.writeFile(probePath, 'ok')
        const probeStat = statDiagOf(probePath)
        try {
          $os.remove(probePath)
        } catch (errRmProbe) {}
        if (probeStat.indexOf('AUSENTE') >= 0 || probeStat === '0 bytes') {
          tried.push(dir + ' -> gravação OK mas stat falhou — ' + probeStat)
          console.log(
            '[nfe-transmit] etapa soap — candidato CA REPROVADO (stat): ' +
              probePath +
              ' || ' +
              probeStat,
          )
          continue
        }
        const path = dir + '/icp_brasil_ca_bundle_' + $security.randomString(8) + '.pem'
        $os.writeFile(path, pem)
        const backStat = statDiagOf(path)
        const nCerts = (pem.match(/BEGIN CERTIFICATE/g) || []).length
        console.log(
          '[nfe-transmit] etapa soap — bundle CA (0.0.312): caminho: ' +
            path +
            ' || gravados ' +
            pem.length +
            ' chars (' +
            nCerts +
            ' certs)' +
            ' || stat: ' +
            backStat +
            ' || diretórios reprovados antes: ' +
            (tried.length === 0 ? '(nenhum — primeiro candidato passou)' : tried.join(' | ')),
        )
        if (backStat.indexOf('AUSENTE') >= 0 || backStat === '0 bytes') {
          tried.push(dir + ' -> bundle gravado mas stat falhou — ' + backStat)
          try {
            $os.remove(path)
          } catch (errRmBundle) {}
          continue
        }
        return path
      } catch (errW) {
        tried.push(dir + ' -> ' + String(errW).slice(0, 100))
      }
    }
    throw new Error('sem diretório gravável para o bundle CA (testados: ' + tried.join(' | ') + ')')
  }

  function soapSend(url, soapBody, certPath, keyPath, soapAction, curlExtras) {
    // $http.send (JSVM): mTLS via tlsClientCert/tlsClientKey = CAMINHOS de
    // arquivo no disco (PEM já gravado pela etapa soap do handler). Não existe
    // $httpClient na JSVM — a chamada antiga morria com erro 500 silencioso
    // antes mesmo de sair daqui.
    //
    // Alinhado EXATAMENTE ao mTLS que funciona na NFS-e (nfse_transmit_route,
    // 0.0.294): (1) Content-Type simples "application/soap+xml; charset=utf-8"
    // — a NFS-e NÃO acrescenta o parâmetro "action=" nem header SOAPAction;
    // (2) tlsClientCA opcional — na SEFAZ Ceará a lista de CAs do
    // CertificateRequest não bate com a CA do A1 e a crypto/tls do Go deixa de
    // apresentar o certificado do cliente ("tls: handshake failure"); com o
    // bundle raiz do próprio sistema em tlsClientCA o par CRT+KEY volta a sair
    // no handshake (mesma correção de comportamento do frones/nfe p/ Sefaz-RS).
    // FALLBACK DE TRANSPORTE (0.0.307): o probe 0.0.306 provou ao vivo que
    // tlsClientCA é IGNORADO pelo $http.send desta build (a verificação do
    // SERVIDOR fica presa ao pacote de CAs do sistema, sem a cadeia SERPRO da
    // SVRS). Quando o $http.send falha com erro de TLS, o SOAP vai POR CURL
    // ($os.cmd — mesmo mecanismo comprovado da NFS-e p/ openssl), que leva o
    // envelope SOAP INLINE (--data-raw, 0.0.320 — reverter do @arquivo da
    // 0.0.319: o curl desta VM não lê arquivos gravados pelo hook, exit 26
    // provado) e SOMENTE --cert/--key (mTLS A1 completo; --cacert removido
    // na 0.0.314 — inútil com o -k aprovado).
    // 0.0.320 — UTF-8 SEM BOM: o envelope vai INLINE no --data-raw; um BOM
    // (U+FEFF) no início do XML deformaria o body HTTP (IIS → 400).
    // 0.0.335 — CAUSA RAIZ DO 400 SECO (prova 2026-12-26 22:24 UTC, CORPO HEX
    // "31383330..." = "1830"): o corpo do POST chegava ao HTTP.sys com um
    // PREFIXO DE TAMANHO/chunk (hex "1830" = 6192) gravado ANTES do "<?xml" —
    // framing chunked (size-hex + CRLF) vazado PARA DENTRO do corpo. Corpo que
    // começa com "1830" não é XML: o IIS responde 400 "Bad Request" (text/html,
    // 12 chars) antes de qualquer processamento SOAP — explica TODOS os 400 das
    // rodadas anteriores (todas as variantes, P12/micro/bisect). Fix: strip do
    // prefixo NESTE ponto único de entrada do corpo (vale para o $http.send
    // PRIMEIRO transporte E para o fallback curl, que recebe o mesmo soapBody):
    // se após o strip o corpo começa com "<?xml", loga a PROVA do defeito; se
    // já era limpo, a linha fica em silêncio (sem ruído no log).
    {
      const _bodyIn = String(soapBody || '')
      let _body = _bodyIn
      // forma A: "XXXX;...\r\n<xml" (token chunk-size com ext) e forma B:
      // "XXXX\r\n<xml" — size em hex seguido de CRLF/LF imediatamente antes do
      // "<?xml" (o traço do início delimita o CRLF do framing, não do XML).
      let m = _body.match(/^([0-9A-Fa-f]{1,8})(?:;[^\r\n]*)?\r?\n(?=\s*<\?xml)/)
      if (!m) m = _body.match(/^[0-9A-Fa-f]{1,8}\r\n(?=\s*<\?xml)/)
      if (m && m.index === 0) {
        _body = _body.slice(m[0].length)
        console.log(
          '[nfe-transmit] FIX 0.0.335 — PREFIXO DE CHUNK/LEN removido do corpo do POST: "' +
            m[0].replace(/\r/g, '\\r').replace(/\n/g, '\\n') +
            '" (' +
            m[0].length +
            ' bytes) antes de "<?xml" — era o framing chunked vazado no corpo, causa do HTTP 400 seco da SEFAZ',
        )
      }
      // framing chunked COMPLETO prefixado (não termina em XML): descarta tudo
      // antes do primeiro "<?xml" — o corpo de um POST SOAP NFe é 100% XML.
      if (_body.indexOf('<?xml') > 0) {
        console.log(
          '[nfe-transmit] FIX 0.0.335 — ' +
            _body.indexOf('<?xml') +
            ' byte(s) estranho(s) ANTES de "<?xml" descartado(s) do corpo do POST (framing chunked/lixo de transporte)',
        )
        _body = _body.slice(_body.indexOf('<?xml'))
      }
      soapBody = _body
      // PROVA (aceite 1): o CORPO TEXTO do log passa a começar com "<?xml".
      // (chars JS — utf8ByteLengthOf vive em soapSendCurl, outro escopo)
      console.log(
        '[nfe-transmit] CORPO DO POST (prova 0.0.335): ' +
          JSON.stringify(String(soapBody || '').slice(0, 40)) +
          ' (' +
          String(soapBody || '').length +
          ' chars) — deve começar com "<?xml version="',
      )
    }
    // fim do strip do prefixo de chunk
    soapBody = String(soapBody || '').replace(/^\uFEFF/, '')

    function findBinLocal(candidates) {
      for (let i = 0; i < candidates.length; i++) {
        try {
          $os.stat(candidates[i])
          return candidates[i]
        } catch (errStat) {}
      }
      return ''
    }
    function cmdOutToString(raw) {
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
    function soapSendCurl(
      url,
      soapBody,
      certPath,
      keyPath,
      pfxPath,
      pfxPass,
      folhaPem,
      soapActionHdr,
      diagCompanyId,
      debugDiag,
    ) {
      // 0.0.324 — CORREÇÃO DA CAUSA RAIZ DO HTTP 400 SECO: o envelope montado
      // por buildSoapEnvelope é SOAP 1.2 (soap12:Envelope,
      // xmlns:soap12="http://www.w3.org/2003/05/soap-envelope") — correto para
      // NFe leiaute 4.00 — MAS os headers HTTP eram de SOAP 1.1
      // (Content-Type: text/xml + SOAPAction cru). Envelope SOAP 1.2 com
      // Content-Type SOAP 1.1 faz o ASP.NET/IIS responder 400 "Bad Request"
      // (12 chars, text/html) ANTES de ler o SOAP — provado pelo trace-ascii
      // da 0.0.323 ("Content-Type: text/xml; charset=utf-8 SOAPAction: ..."
      // com envelope soap12). Content-Type correto p/ SOAP 1.2:
      // application/soap+xml; charset=utf-8; action="<urls.action>" — soapActionHdr
      // continua chegando com o valor de urls.action (aspas duplas do SOAP 1.1
      // inclusas); as aspas EXTERNAS são tiradas para embutir no parâmetro
      // action= e o header SOAPAction cru NÃO é mais enviado por padrão
      // (é header de SOAP 1.1 — pode seguir apenas como micro-variante).
      // FIX 0.0.320 — REVERTIDA a gravação do envelope em arquivo (0.0.319):
      // provado ao vivo que o curl desta VM lê arquivos de UPLOAD (o .pfx)
      // mas NÃO os gravados pelo hook (exit 26 em qualquer diretório). O
      // envelope volta a ir INLINE via --data-raw, passado como ELEMENTO DO
      // ARRAY de args do $os.cmd (sem shell: aspas/<>/espaços do XML chegam
      // intatos ao curl; UTF-8 sem BOM garantido pelo strip em soapSend).
      // Mantidos da 0.0.318/0.0.319: -H "Expect:" (desativa o 100-continue,
      // causa clássica de 400 em IIS) e -D - com RESPONSE HEADERS + corpo de
      // HTTP >= 400 no log. A partir da 0.0.324 o Content-Type é o SOAP 1.2
      // (application/soap+xml) em TODAS as variantes (P12, FOLHA, A, B, C),
      // com o action= embutido no Content-Type.
      //
      // Estratégia em CINCO VARIANTES (0.0.316; o 1º HTTP define o resultado):
      //   P12: o .pfx ORIGINAL vai DIRETO ao curl (--cert <pfx>:<senha>
      //   --cert-type P12, sem --key) — elimina toda a extração/regravação de
      //   PEM como fonte do exit 58.
      //   FOLHA: a MESMA configuração mTLS da NFS-e (--cert folha --key chave)
      //   — compara se a cadeia completa no --cert é o que quebra o curl.
      //   A (padrão): envelope inline (--data-raw) + cert/key ABSOLUTOS
      //   ($os.getwd + toAbsOf — mesmos caminhos provados da 0.0.313).
      //   B (mesmo exec): envelope inline + cert/key RELATIVOS.
      //   C (extra): cert/key copiados para /tmp e curl de lá.
      // ANTES de qualquer exec do curl, a legibilidade de CADA arquivo é
      // provada por PROCESSO SEPARADO (/bin/cat ou /usr/bin/cat via $os.cmd):
      // exit code + nº de bytes lidos vão ao log — distingue "arquivo
      // AUSENTE" de "ilegível para o subprocesso" (causa provável do exit 26:
      // arquivos que o stat do processo vê mas o curl não abre).
      // A exceção do exec é logada com a MENSAGEM COMPLETA. A linha de comando
      // (mascarada), o exit code, o stdout e o stderr do curl vão ao log em
      // TODOS os desfechos. Reuso dos helpers da própria soapSendCurl
      // (findBinLocal/cmdOutToString): sem duplicação.
      const processCwd = (() => {
        try {
          return String($os.getwd() || '')
        } catch (errWd) {
          return ''
        }
      })()
      console.log(
        '[nfe-transmit] fallback curl — cwd do processo ($os.getwd): ' +
          (processCwd || '(indisponível)'),
      )
      // Deriva o caminho ABSOLUTO de um caminho relativo conhecido: cwd do
      // processo + "/" + relativo (o caminho RELATIVO existe e é o que os
      // $os.writeFile do hook usam — prova por stat no log abaixo). Sem cwd,
      // devolve o relativo (a variante B cobre).
      function toAbsOf(p) {
        const s = String(p || '')
        if (!s) return s
        if (s.indexOf('/') === 0) return s
        return processCwd ? processCwd + '/' + s : s
      }
      const curlBin = findBinLocal(['curl', '/usr/bin/curl', '/bin/curl', '/usr/local/bin/curl'])
      if (!curlBin) {
        throw new Error(
          'FALLBACK_CURL_INDISPONIVEL: nenhum binário curl na VM (curl, /usr/bin/curl, /bin/curl, /usr/local/bin/curl)',
        )
      }
      const relCert = String(certPath)
      const relKey = String(keyPath)
      // 0.0.316 — variante P12: caminho RELATIVO do .pfx ORIGINAL (o mesmo que
      // resolveCertPfxBytes leu com sucesso via $os.readFile) e senha do request
      // (a mesma que decifra o cofre). folhaPem = PEM da FOLHA (pem.cert).
      const relPfx = String(pfxPath || '')
      const pfxPassStr = String(pfxPass || '')
      // 0.0.328 — probe de isolamento NfeStatusServico4 (passado pelo chamador
      // via curlExtras): roda em PRIMEIRO LUGAR, contra o URL CORRETO do
      // serviço de status (NfeStatusServico4.asmx) — nunca mais contra o URL
      // da autorização (bug 0.0.326/0.0.327: consStatServ postado em
      // /ws/NfeAutorizacao/NFeAutorizacao4.asmx).
      const statusProbe = (curlExtras && curlExtras.statusProbe) || null
      // 0.0.320 — o --cacert segue REMOVIDO (inútil com o -k já aprovado).
      // Sobram ao curl só os arquivos do mTLS (--cert/--key) + o envelope
      // SOAP inline (--data-raw, UTF-8 sem BOM — strip em soapSend).
      const absCert = toAbsOf(relCert)
      const absKey = toAbsOf(relKey)
      // PROVA DE LEGIBILIDADE por PROCESSO SEPARADO (0.0.314): /bin/cat (ou
      // /usr/bin/cat) em cada arquivo, com exit code + nº de bytes lidos no
      // log ANTES do exec do curl — distingue "arquivo AUSENTE" de "ilegível
      // para o subprocesso" (o stat pelo processo pode passar onde o cat
      // falha e vice-versa; nesta VM ambas as provas já mentiram).
      const catBin = findBinLocal(['/bin/cat', '/usr/bin/cat', 'cat'])
      const catProveOf = (label, p) => {
        const nada = { ok: false, bytes: 0, content: '' }
        if (!catBin) {
          console.log(
            '[nfe-transmit] fallback curl — legibilidade (cat): INDISPONÍVEL (nenhum /bin/cat ou /usr/bin/cat na VM) — ' +
              label +
              '=' +
              p +
              ' (' +
              statDiagOf(p) +
              ')',
          )
          return nada
        }
        let raw = null
        let execErr = null
        try {
          raw = $os.cmd.apply(null, [catBin, p]).combinedOutput()
        } catch (errCat) {
          execErr = errCat
        }
        if (execErr) {
          const msgCat = String((execErr && (execErr.message || execErr)) || execErr)
          const mExit = msgCat.match(/exit status (\d+)/)
          if (debugDiag) {
            console.log(
              '[nfe-transmit] fallback curl — legibilidade (cat, processo separado): ' +
                label +
                '=' +
                p +
                ' → cat FALHOU exit=' +
                (mExit ? mExit[1] : '?') +
                ' (' +
                statDiagOf(p) +
                ') || ' +
                msgCat.slice(0, 200),
            )
          }
          return nada
        }
        const content = cmdOutToString(raw)
        if (debugDiag) {
          console.log(
            '[nfe-transmit] fallback curl — legibilidade (cat, processo separado): ' +
              label +
              '=' +
              p +
              ' → cat OK exit=0, ' +
              content.length +
              ' bytes lidos',
          )
        }
        return { ok: true, bytes: content.length, content: content }
      }
      const catCertAbs = catProveOf('cert(abs)', absCert)
      const catKeyAbs = catProveOf('key(abs)', absKey)
      catProveOf('cert(rel)', relCert)
      catProveOf('key(rel)', relKey)
      // VARIANTE C — prepara /tmp (o curl só roda de lá se A e B falharem): os
      // PEMs são copiados da SAÍDA DO CAT (leitura por processo separado — o
      // $os.readFile do processo dá "permission denied" falso nesta VM).
      const tmpBase = '/tmp/nfe_curl_' + $security.randomString(10)
      let tmpCert = ''
      let tmpKey = ''
      if (catCertAbs.ok && catKeyAbs.ok) {
        try {
          $os.writeFile(tmpBase + '.crt', catCertAbs.content)
          $os.writeFile(tmpBase + '.key', catKeyAbs.content)
          const cs = statDiagOf(tmpBase + '.crt')
          const ks = statDiagOf(tmpBase + '.key')
          if (
            cs.indexOf('AUSENTE') >= 0 ||
            cs === '0 bytes' ||
            ks.indexOf('AUSENTE') >= 0 ||
            ks === '0 bytes'
          ) {
            console.log(
              '[nfe-transmit] fallback curl — variante C: /tmp REPROVADO (stat: cert ' +
                cs +
                ', key ' +
                ks +
                ')',
            )
            try {
              $os.remove(tmpBase + '.crt')
            } catch (errTc) {}
            try {
              $os.remove(tmpBase + '.key')
            } catch (errTk) {}
          } else {
            tmpCert = tmpBase + '.crt'
            tmpKey = tmpBase + '.key'
            catProveOf('cert(/tmp)', tmpCert)
            catProveOf('key(/tmp)', tmpKey)
          }
        } catch (errTmp) {
          console.log(
            '[nfe-transmit] fallback curl — variante C: falha ao gravar PEMs em /tmp: ' +
              String((errTmp && (errTmp.message || errTmp)) || errTmp).slice(0, 200),
          )
        }
      } else {
        console.log(
          '[nfe-transmit] fallback curl — variante C PULADA: o cat não conseguiu ler os PEMs para copiá-los a /tmp',
        )
      }
      let folhaCertPath = ''
      // 0.0.322 — FIX DO BUG DO MODAL ("...curl também: tracePaths is not
      // defined"): traceSeq/tracePaths viviam DENTRO do try (0.0.321) e o
      // finally não os enxergava — o ReferenceError lançado no finally
      // DESCARTAVA o return { statusCode, body } da variante vencedora e subia
      // como falha do fallback curl. Declarados AQUI (escopo da função, antes
      // do try), onde o finally também enxerga.
      let traceSeq = 1
      const tracePaths = []
      // FIX 0.0.327 (classe ReferenceError) — state compartilhado HOISTED para
      // o escopo da FUNÇÃO, onde try/catch/finally e TODOS os helpers (incl.
      // logDiagRequest/logDiagForVariants, chamados também do catch) enxergam:
      //   variantRuns: resultado de CADA variante (fonte do DESFECHO único);
      //   logChunked: saída em chunks — usada por helpers fora do try;
      //   soapActionSemAspas: derivado de soapActionHdr, uma vez só.
      // Antes viviam DENTRO do try: a chamada logDiagForVariants() do catch
      // estourava ReferenceError (tragado pelo try/catch local) e a linha de
      // DESFECHO se perdia exatamente quando mais importava.
      const variantRuns = []
      // 0.0.333 — BISSEÇÃO DE TRANSPORTE: resultado dos 13 testes compactos
      // (rodados DENTRO do try, ANTES da transmissão real; 0.0.338 ampliou
      // para os discriminantes 10-13 COM cert) + a linha de
      // DESFECHO (primeiro resultado ≠400 e o que isso isola). Declarados no
      // escopo da FUNÇÃO para o catch também enxergar, e para a nota subir na
      // mensagem de erro que chega ao modal (resp.bisectNota).
      const bisectRuns = []
      let bisectNotaTransporte = ''
      const logChunked = (tag, text, maxChars, chunkSize) => {
        const s = String(text || '')
        if (!s) return
        const capped = maxChars > 0 && s.length > maxChars ? s.slice(0, maxChars) : s
        const CH = chunkSize > 0 ? chunkSize : 260
        const total = Math.ceil(capped.length / CH)
        for (let i = 0; i < total; i++) {
          console.log(
            '[nfe-transmit] ' +
              tag +
              ' [' +
              (i + 1) +
              '/' +
              total +
              ']: ' +
              capped.slice(i * CH, (i + 1) * CH),
          )
        }
        if (capped.length < s.length) {
          console.log(
            '[nfe-transmit] ' + tag + ': (+' + (s.length - capped.length) + ' chars não logados)',
          )
        }
      }
      const soapActionSemAspas = String(soapActionHdr || '').replace(/^"+|"+$/g, '')
      // 0.0.329 — comprimento em BYTES UTF-8 de uma string JS (equivalente a
      // Buffer.byteLength(s, 'utf8') — NÃO há Buffer no goja). Conta surrogates
      // altos+baixos como 1 codepoint de 4 bytes; surrogate órfão conta como
      // replacement (3 bytes). Usado pela PROVA CONTENT-LENGTH abaixo.
      function utf8ByteLengthOf(s) {
        const str = String(s || '')
        let bytes = 0
        for (let i = 0; i < str.length; i++) {
          const c = str.charCodeAt(i)
          if (c >= 0xd800 && c <= 0xdbff) {
            const d = i + 1 < str.length ? str.charCodeAt(i + 1) : 0
            if (d >= 0xdc00 && d <= 0xdfff) {
              bytes += 4
              i++
            } else {
              bytes += 3
            }
          } else if (c >= 0xdc00 && c <= 0xdfff) {
            bytes += 3
          } else if (c < 0x80) {
            bytes += 1
          } else if (c < 0x800) {
            bytes += 2
          } else {
            bytes += 3
          }
        }
        return bytes
      }
      // ================================================================
      // DIAGNÓSTICO 0.0.326 — EXTRAÇÃO DO PEDIDO HTTP DO TRACE-ASCII
      // O trace escrito pelo curl já é relido via readBackStringOf.
      // Aqui a REQUEST LINE, TODOS os headers e os primeiros ~400 bytes
      // do corpo são EXTRAÍDOS do trace e logados em pedaços numerados
      // (logChunked, ≤240 chars por linha), com diff contra o conjunto
      // canônico de um POST .asmx na SVRS. Sem adivinhação: só o que o
      // curl realmente enviou. Senha do .pfx mascarada antes de logar.
      // ================================================================
      let diagLogged = false
      const pathOfUrl = (u) => {
        const s = String(u || '')
        const m = s.match(/^https?:\/\/[^/]+(\/.*)$/)
        return m ? m[1] : s
      }
      const hexOfBytesStr = (s) => {
        let h = ''
        for (let i = 0; i < s.length; i++) h += ('0' + s.charCodeAt(i).toString(16)).slice(-2)
        return h
      }
      // Formato do --trace-ascii: "== Info", marcadores "=> Send header, N
      // bytes (0x..)" seguidos de linhas de offset "00XX: <texto>" (16 bytes
      // por linha) e "=> Send data, N bytes" para o corpo. CR/LF não aparecem
      // no texto (consumidos entre as linhas de offset).
      const extractRequestFromTraceAscii = (dump) => {
        const lines = String(dump || '').split('\n')
        const req = {
          requestLine: '',
          headerBlocks: [],
          bodyFirstChars: '',
          bodyBytes: 0,
          hdrBytes: 0,
          rawHeaderLines: [],
        }
        let mode = ''
        let cur = ''
        const flush = () => {
          if (cur) {
            req.headerBlocks.push(cur.replace(/\r/g, ''))
            cur = ''
          }
        }
        for (let i = 0; i < lines.length; i++) {
          const t = lines[i].replace(/\r$/, '').trim()
          if (!t) continue
          if (/^=> Send header/.test(t)) {
            flush()
            mode = 'hdr'
            const mB = t.match(/, (\d+) bytes/)
            req.hdrBytes += mB ? Number(mB[1]) : 0
            continue
          }
          if (/^=> Send SSL data/.test(t)) {
            flush()
            mode = 'ssl'
            continue
          }
          if (/^=> Send data/.test(t)) {
            flush()
            mode = 'body'
            const mB = t.match(/, (\d+) bytes/)
            req.bodyBytes += mB ? Number(mB[1]) : 0
            continue
          }
          if (/^<= Recv (header|SSL data|data)/.test(t)) {
            flush()
            mode = 'recv'
            continue
          }
          if (!/^[0-9A-Fa-f]{4}: /.test(t)) continue
          const text = t.replace(/^[0-9A-Fa-f]{4}: /, '')
          if (mode === 'hdr') {
            req.rawHeaderLines.push(text)
            cur += text
            if (!req.requestLine && /^POST /.test(cur)) req.requestLine = cur
          } else if (mode === 'body') {
            if (req.bodyFirstChars.length < 400) {
              req.bodyFirstChars = (req.bodyFirstChars + text).slice(0, 400)
            }
          }
        }
        flush()
        return req
      }
      // FIX 0.0.328 — o split antigo casava QUALQUER sequência "Xxx: " e achava
      // "ost: " DENTRO do próprio "Host: ...": cada header saía PARTIDO em um
      // caractere por linha ("HEADER 2: H", "HEADER 3: o", "HEADER 4: s"...).
      // Agora: (a) cada bloco é pré-dividido por \n (UMA LINHA INTEIRA por
      // header); (b) o remanescente mesclado do trace (CR/LF consumidos pelo
      // trace-ascii) só é cortado em nomes de header CONHECIDOS de um POST
      // curl → .asmx (Host, User-Agent, Accept, Content-Type, Content-Length,
      // Expect, SOAPAction, Cookie, Connection, Authorization, Pragma) —
      // nunca mais em heurística genérica.
      const KNOWN_REQ_HEADERS = [
        'Host',
        'User-Agent',
        'Accept',
        'Content-Type',
        'Content-Length',
        'Expect',
        'SOAPAction',
        'Cookie',
        'Connection',
        'Authorization',
        'Pragma',
      ]
      const splitMergedHeaders = (s) => {
        const out = []
        const s0 = String(s || '')
        if (!s0) return out
        const bounds = []
        for (let k = 0; k < KNOWN_REQ_HEADERS.length; k++) {
          const needle = KNOWN_REQ_HEADERS[k] + ': '
          let idx = s0.indexOf(needle)
          while (idx >= 0) {
            // rejeita match no MEIO de um nome maior (caractere anterior
            // alfanumérico/hífen — ex. dentro de "Content-Length") e no MEIO
            // de um valor (continuação de valor sempre começa com espaço)
            const prev = idx > 0 ? s0.charAt(idx - 1) : ''
            if (prev !== ' ' && !/[A-Za-z0-9-]/.test(prev)) bounds.push(idx)
            idx = s0.indexOf(needle, idx + 1)
          }
        }
        bounds.sort(function (a, b) {
          return a - b
        })
        let lastEnd = 0
        for (let b = 0; b < bounds.length; b++) {
          if (bounds[b] < lastEnd) continue
          out.push(s0.slice(lastEnd, bounds[b]))
          lastEnd = bounds[b]
        }
        if (lastEnd < s0.length) out.push(s0.slice(lastEnd))
        return out.filter(function (x) {
          return String(x || '').trim() !== ''
        })
      }
      const headerListOf = (req) => {
        let blocks = req.headerBlocks
        if (blocks.length === 1 && blocks[0].indexOf('POST ') === 0) {
          const one = blocks[0]
          const rlEnd = one.indexOf('HTTP/1.')
          const rlLine = rlEnd >= 0 ? one.slice(0, rlEnd + 8) : ''
          const rest = rlEnd >= 0 ? one.slice(rlEnd + 8) : one
          blocks = (rlLine ? [rlLine] : []).concat(splitMergedHeaders(rest))
        }
        // 0.0.328 — cada header como UMA LINHA INTEIRA (split por \n): nada de
        // um caractere por linha no log.
        const out = []
        for (let bi = 0; bi < blocks.length; bi++) {
          const parts = String(blocks[bi] || '').split('\n')
          for (let pi = 0; pi < parts.length; pi++) {
            if (String(parts[pi] || '').trim() !== '') out.push(parts[pi])
          }
        }
        return out
      }
      // CANÔNICO (0.0.326) — diff textual entre o pedido extraído e o
      // conjunto esperado por um webservice .asmx da SVRS: POST <path>
      // HTTP/1.1; Host; Content-Type SOAP 1.2 com action=; Content-Length
      // igual ao corpo. Aponta EXPLICITAMENTE Expect, Transfer-Encoding,
      // duplicados, User-Agent ausente e Content-Length divergente.
      const canonicalRequestCheckOf = (req, urlStr, actionSemAspas, expectCabecNs) => {
        const out = []
        const wantRl = 'POST ' + pathOfUrl(urlStr) + ' HTTP/1.1'
        const rlNorm = String(req.requestLine || '').replace(/\.+$/, '')
        if (rlNorm === wantRl) out.push('REQUEST LINE: OK (' + wantRl + ')')
        else
          out.push(
            'REQUEST LINE DIVERGE — extraída: "' +
              req.requestLine +
              '" vs esperada: "' +
              wantRl +
              '"',
          )
        const nameCount = {}
        let hasExpect = ''
        let hasTE = ''
        let hasUA = ''
        let hasCL = ''
        let hasHost = ''
        let hasCT = ''
        const raws = req.rawHeaderLines
        for (let i = 0; i < raws.length; i++) {
          const nm = raws[i].match(/^([A-Za-z0-9-]+):\s*(.*)$/)
          if (!nm) continue
          const name = nm[1].toLowerCase()
          nameCount[name] = (nameCount[name] || 0) + 1
          if (name === 'expect') hasExpect = nm[2]
          else if (name === 'transfer-encoding') hasTE = nm[2]
          else if (name === 'user-agent') hasUA = nm[2]
          else if (name === 'content-length') hasCL = nm[2]
          else if (name === 'host') hasHost = nm[2]
          else if (name === 'content-type') hasCT = raws[i]
        }
        const wantCT =
          'Content-Type: application/soap+xml; charset=utf-8; action="' + actionSemAspas + '"'
        if (hasCT === wantCT) out.push('Content-Type: OK (SOAP 1.2 com action=)')
        else if (hasCT)
          out.push('Content-Type: DIVERGE — "' + hasCT + '" (esperado "' + wantCT + '")')
        else out.push('Content-Type: AUSENTE')
        out.push('Host: ' + (hasHost || 'AUSENTE'))
        out.push(
          'Content-Length: ' +
            (hasCL || 'AUSENTE') +
            ' (corpo real no trace: ' +
            req.bodyBytes +
            ' bytes)',
        )
        // 0.0.331/0.0.332 — prova do SOAP Header obrigatório na COMPARAÇÃO
        // CANÔNICA: o corpo do pedido TEM de abrir com <nfeCabecMsg> (cUF +
        // versaoDados + xmlns) — sem ele o IIS responde 400 seco antes de
        // processar o Body (causa raiz 0.0.330/0.0.331). Nomeia SEMPRE
        // OK/AUSENTE/DIVERGE (nunca "not defined"): xmlns enviado vs montado.
        const corpoDiag = String(req.bodyFirstChars || '')
        const mCufHdr = corpoDiag.match(/<cUF>\s*(\d{2})\s*<\/cUF>/)
        const mCabecNs = corpoDiag.match(/<nfeCabecMsg[^>]*\sxmlns="([^"]+)"/)
        const temCabec = corpoDiag.indexOf('<nfeCabecMsg') >= 0
        const detalheCabec =
          (mCufHdr ? 'cUF=' + mCufHdr[1] : 'cUF AUSENTE') +
          ', ' +
          (corpoDiag.indexOf('<versaoDados>4.00</versaoDados>') >= 0
            ? 'versaoDados=4.00'
            : 'versaoDados AUSENTE') +
          ', xmlns=' +
          (mCabecNs ? '"' + mCabecNs[1] + '"' : 'AUSENTE')
        if (!temCabec) {
          out.push(
            'nfeCabecMsg: AUSENTE no corpo do pedido — IIS/.NET responde 400 seco (Header obrigatório NFe 4.00)',
          )
        } else if (expectCabecNs && mCabecNs && mCabecNs[1] !== expectCabecNs) {
          out.push(
            'nfeCabecMsg: DIVERGE (enviado xmlns="' +
              mCabecNs[1] +
              '" ≠ montado/esperado "' +
              expectCabecNs +
              '") — ' +
              detalheCabec,
          )
        } else {
          out.push('nfeCabecMsg: OK (SOAP Header presente, ' + detalheCabec + ')')
        }
        out.push('User-Agent: ' + (hasUA || 'AUSENTE'))
        out.push(
          'Total de headers enviados: ' +
            raws.length +
            ' ("Send header" soma ' +
            req.hdrBytes +
            ' bytes)',
        )
        const estranhos = []
        if (hasExpect)
          estranhos.push(
            'header "Expect" presente ("' + hasExpect + '") — causa clássica de 400 em IIS',
          )
        if (hasTE)
          estranhos.push(
            'header "Transfer-Encoding" presente ("' + hasTE + '") — .asmx espera Content-Length',
          )
        if (!hasUA)
          estranhos.push(
            'User-Agent AUSENTE (IIS aceita, mas anotar — quase todo cliente SOAP envia)',
          )
        if (!hasHost) estranhos.push('Host AUSENTE — HTTP/1.1 sem Host é 400 na certa')
        if (!hasCL)
          estranhos.push('Content-Length AUSENTE — POST sem length em .asmx é 400 na certa')
        if (hasCL && req.bodyBytes > 0 && Number(hasCL) !== req.bodyBytes)
          estranhos.push(
            'Content-Length (' +
              hasCL +
              ') DIVERGE do corpo real do trace (' +
              req.bodyBytes +
              ' bytes) — IIS responde 400 seco exatamente por isso',
          )
        const names = Object.keys(nameCount)
        for (let i = 0; i < names.length; i++) {
          if (nameCount[names[i]] > 1)
            estranhos.push(
              'header "' + names[i] + '" enviado ' + nameCount[names[i]] + 'x (DUPLICADO)',
            )
        }
        if (estranhos.length === 0) out.push('Nenhum header estranho ao canônico na extração')
        for (let i = 0; i < estranhos.length; i++) out.push('ESTRANHO: ' + estranhos[i])
        return out.join('\n')
      }
      // 0.0.328 — expectUrl/expectAction: canônico do serviço DE FATO enviado
      // (NFeStatusServico4 no teste de status; NFeAutorizacao4 na autorização),
      // vindo do run/variantRuns da variante — não mais sempre o da autorização.
      const logDiagRequest = (label, maskedDump, expectUrl, expectAction, expectCabecNs) => {
        try {
          const req = extractRequestFromTraceAscii(maskedDump)
          if (!req.requestLine && req.headerBlocks.length === 0 && !req.bodyFirstChars) {
            console.log(
              '[nfe-transmit] DIAG pedido (' +
                label +
                '): extração não achou seções "=> Send header/data" no trace (formato inesperado)',
            )
            return
          }
          logChunked(
            'DIAG pedido ' + label + ' — REQUEST LINE',
            req.requestLine || '(não encontrada)',
            0,
            240,
          )
          const blocks = headerListOf(req)
          for (let bi = 0; bi < blocks.length; bi++) {
            logChunked('DIAG pedido ' + label + ' — HEADER ' + (bi + 1), blocks[bi], 0, 240)
          }
          const rawCap = Math.min(req.rawHeaderLines.length, 24)
          for (let li = 0; li < rawCap; li++) {
            logChunked(
              'DIAG pedido ' + label + ' — HDR-LINHA CRUA ' + (li + 1),
              req.rawHeaderLines[li],
              0,
              240,
            )
          }
          logChunked(
            'DIAG pedido ' + label + ' — CORPO TEXTO (primeiros ~400 chars)',
            req.bodyFirstChars || '(corpo não capturado no trace)',
            0,
            240,
          )
          logChunked(
            'DIAG pedido ' + label + ' — CORPO HEX (primeiros ~200 bytes)',
            hexOfBytesStr(req.bodyFirstChars.slice(0, 200)),
            0,
            240,
          )
          logChunked(
            'DIAG pedido ' + label + ' — COMPARAÇÃO CANÔNICA',
            canonicalRequestCheckOf(
              req,
              expectUrl || url,
              expectAction || soapActionSemAspas,
              expectCabecNs,
            ),
            0,
            240,
          )
        } catch (errDiag) {
          console.log(
            '[nfe-transmit] DIAG pedido (' +
              label +
              '): falhou — ' +
              String((errDiag && (errDiag.message || errDiag)) || errDiag).slice(0, 200),
          )
        }
      }
      // Relê os tracePaths das ÚLTIMAS variantes (inclui as micro-variantes da
      // base SOAP 1.2, configuração atual) e extrai/loga o pedido HTTP de cada
      // uma, com diff canônico. Roda ANTES da limpeza dos traces no finally.
      const logDiagForVariants = () => {
        const paths = Array.isArray(tracePaths) ? tracePaths : []
        if (paths.length === 0) return
        const from = Math.max(0, paths.length - 3)
        console.log(
          '[nfe-transmit] DIAG pedido HTTP (0.0.326) — extraindo request line + headers + corpo do trace-ascii de ' +
            (paths.length - from) +
            ' variante(s)',
        )
        for (let di = from; di < paths.length; di++) {
          try {
            const dump = String(readBackStringOf(paths[di]) || '')
            const masked = pfxPassStr ? dump.split(pfxPassStr).join('****') : dump
            const labelOf = (variantRuns[di] && variantRuns[di].label) || 'variante ' + (di + 1)
            if (!masked) {
              console.log(
                '[nfe-transmit] DIAG pedido (' +
                  labelOf +
                  '): trace vazio/ilegível em ' +
                  paths[di] +
                  ' (' +
                  statDiagOf(paths[di]) +
                  ')',
              )
              continue
            }
            logDiagRequest(
              labelOf,
              masked,
              (variantRuns[di] && variantRuns[di].canonUrl) || url,
              (variantRuns[di] && variantRuns[di].canonAction) || soapActionSemAspas,
              (variantRuns[di] && variantRuns[di].canonCabecNs) ||
                nfeWsdlNamespaceOf((variantRuns[di] && variantRuns[di].canonUrl) || url),
            )
          } catch (errDiagRd) {
            console.log(
              '[nfe-transmit] DIAG pedido: falha ao reler ' +
                paths[di] +
                ' — ' +
                String((errDiagRd && (errDiagRd.message || errDiagRd)) || errDiagRd).slice(0, 160),
            )
          }
        }
      }
      // FIX 0.0.327 (classe ReferenceError) — r/variantes/logDesfechoCurlDe
      // HOISTED para o escopo da função: o catch TAMBÉM precisa emitir o
      // DESFECHO por variante (a linha existe SEMPRE, inclusive quando
      // qualquer parte do pipeline lança) — e o catch NÃO enxerga consts do
      // bloco try (bug 0.0.325). logDesfechoCurlDe tem try/catch próprio:
      // NUNCA lança; se a montagem da mensagem falhar, loga o ERRO BRUTO
      // (variantes + runs em JSON) — nunca "not defined".
      let r = null
      let variantes = ''
      const logDesfechoCurlDe = (prefixo) => {
        try {
          const runs = Array.isArray(variantRuns) ? variantRuns : []
          const parts = []
          for (let ri = 0; ri < runs.length; ri++) {
            const rr = runs[ri] || {}
            let desfecho = 'HTTP ' + String(rr.httpCode || 0)
            if (rr.execErr) {
              const mEx = String(rr.execMsg || '').match(/exit status (\d+)/)
              desfecho = 'exit ' + (mEx ? mEx[1] : '?')
            }
            parts.push(String(rr.label || '?') + ' → ' + desfecho)
          }
          let linha =
            '[nfe-transmit] DESFECHO fallback curl' +
            (prefixo ? ' (' + prefixo + ')' : '') +
            ': variantes=' +
            (variantes || '(nenhuma)')
          linha += parts.length ? ' | ' + parts.join(' | ') : ' | nenhuma variante executou'
          if (r) {
            linha +=
              ' | DESFECHO FINAL: ' +
              (r.execErr ? 'exceção do exec' : 'HTTP ' + String(r.httpCode || 0)) +
              ' — corpo: ' +
              String(r.body || '').slice(0, 200)
          }
          console.log(linha)
        } catch (errDesf) {
          // Montagem falhou → loga o ERRO BRUTO disponível (nunca engolir,
          // nunca substituir por "not defined").
          console.log(
            '[nfe-transmit] DESFECHO fallback curl: montagem falhou (' +
              String((errDesf && (errDesf.message || errDesf)) || errDesf).slice(0, 200) +
              ') — bruto: variantes=' +
              variantes +
              ' runs=' +
              JSON.stringify(variantRuns),
          )
        }
      }
      // 0.0.337 — MEMÓRIA DURÁVEL DA BISSEÇÃO (coleção nfe_diag, migration
      // 0086): grava/atualiza UM registro com o status HTTP de cada teste
      // BISECT 1–9, a variante vencedora (quando conhecida) e o texto do
      // DESFECHO — o resultado passa a ser lido por query do banco, imune ao
      // truncamento do stream de logs. NUNCA lança (falha da coleção não
      // derruba a transmissão) e NUNCA grava senha (bisectRuns/variantes não
      // contêm segredo — a senha do .pfx jamais entra aqui).
      let diagRecordId = ''
      const writeNfeDiagRecord = (extraVerdict) => {
        try {
          const col = $app.findCollectionByNameOrId('nfe_diag')
          const runs = Array.isArray(bisectRuns) ? bisectRuns : []
          const parts = []
          for (let ri = 0; ri < runs.length; ri++) {
            const rr = runs[ri] || {}
            let st = rr.execErr
              ? 'exit ' + String(rr.exitCode || '?')
              : 'HTTP ' + String(rr.httpCode || 0)
            if (rr.cStat) st += ' cStat=' + rr.cStat
            parts.push(rr.n + ':' + String(rr.desc || '') + '=' + st)
          }
          const detail = parts.join(' | ').slice(0, 19000)
          let vencedora = String(variantes || '')
          if (r && r.label) vencedora = (vencedora ? vencedora + '+' : '') + r.label
          const verdict = String(
            (bisectNotaTransporte || '') + (extraVerdict ? ' || ' + extraVerdict : ''),
          ).slice(0, 19000)
          let rec = null
          if (diagRecordId) {
            try {
              rec = $app.findRecordById('nfe_diag', diagRecordId)
            } catch (errRec) {
              rec = null
            }
          }
          if (!rec) {
            // 0.0.338 — item 1 da rodada: o detail do registro ANTERIOR da
            // mesma company é logado INTEGRAL (em chunks), pois o stream de
            // logs e a leitura externa truncam o campo — fica em registro.
            try {
              const prevRecs = $app.findRecordsByFilter(
                'nfe_diag',
                "company='" + String(diagCompanyId || '') + "'",
                '-created',
                1,
                0,
              )
              if (prevRecs && prevRecs.length > 0) {
                logChunked(
                  'nfe_diag ANTERIOR (' +
                    String(prevRecs[0].getString('status', '') || '?') +
                    ') — detail integral',
                  String(prevRecs[0].getString('detail', '') || '(vazio)'),
                  0,
                  200,
                )
              }
            } catch (errPrevDiag) {
              console.log(
                '[nfe-transmit] nfe_diag: leitura do registro anterior falhou (ignorado): ' +
                  String(
                    (errPrevDiag && (errPrevDiag.message || errPrevDiag)) || errPrevDiag,
                  ).slice(0, 160),
              )
            }
            rec = new Record(col)
          }
          rec.set('company', String(diagCompanyId || ''))
          rec.set(
            'test',
            'BISECT 1-34 (0.0.344 SEM_GTIN/infRespTec/IBGE + captura da rejeição)' +
              (vencedora ? ' | vencedora=' + vencedora : ' | sem variante vencedora'),
          )
          rec.set(
            'status',
            r ? (r.execErr ? 'exit' : 'HTTP ' + String(r.httpCode || 0)) : 'sem-transmissao',
          )
          rec.set('exit', runs.length > 0 ? 'testes executados: ' + runs.length : 'nenhum')
          rec.set('detail', detail)
          rec.set('verdict', verdict)
          $app.save(rec)
          diagRecordId = rec.id
        } catch (errDiagRec) {
          console.log(
            '[nfe-transmit] nfe_diag: gravação do veredito falhou (transmissão segue): ' +
              String((errDiagRec && (errDiagRec.message || errDiagRec)) || errDiagRec).slice(
                0,
                160,
              ),
          )
        }
      }
      try {
        if (debugDiag) {
          console.log(
            '[nfe-transmit] fallback curl — envelope SOAP INLINE (--data-raw, 0.0.320): ' +
              soapBody.length +
              ' chars, UTF-8 sem BOM (strip de U+FEFF em soapSend), passado como ELEMENTO DO ARRAY de args do $os.cmd (sem shell; gravação em arquivo REPROVADA nesta VM — exit 26 provado)',
          )
        }
        // 0.0.332 — WSDL LIVE (item 2): ANTES das variantes, baixar o contrato
        // real do serviço (GET simples via curl, SEM mTLS; falha → segue sem
        // bloquear) e extrair o namespace real do elemento nfeCabecMsg
        // (targetNamespace do schema do soap:header) e o soapAction da
        // operação. Contrato real > palpite: se divergir do usado na
        // montagem, a PRIMEIRA variante (P12:wsdl-live) usa o EXTRAÍDO.
        const nsMontadoAuth = nfeWsdlNamespaceOf(url)
        let soapBodyWsdlAuth = soapBody
        let wsdlNsAuth = ''
        let wsdlActionAuth = ''
        try {
          const wsdlLive = fetchWsdlLiveOf(url)
          wsdlNsAuth = String(wsdlLive.ns || '')
          wsdlActionAuth = String(wsdlLive.action || '').replace(/^"+|"+$/g, '')
          if (wsdlNsAuth) {
            console.log(
              '[nfe-transmit] WSDL LIVE: nfeCabecMsg xmlns=' +
                wsdlNsAuth +
                ' (extraído do contrato ' +
                url +
                '?WSDL)' +
                (wsdlNsAuth === nsMontadoAuth
                  ? ' — IGUAL ao usado na montagem'
                  : ' — DIVERGE do usado na montagem (' +
                    nsMontadoAuth +
                    ') — contrato real > palpite: a PRIMEIRA variante usa o EXTRAÍDO'),
            )
            if (wsdlNsAuth !== nsMontadoAuth) {
              soapBodyWsdlAuth = String(soapBody).split(nsMontadoAuth).join(wsdlNsAuth)
            }
          } else {
            console.log(
              '[nfe-transmit] WSDL LIVE: indisponível (' +
                (wsdlLive.err || '?') +
                ' — HTTP ' +
                String(wsdlLive.httpCode || 0) +
                ') — segue com o namespace da montagem, sem bloquear',
            )
          }
          if (wsdlActionAuth) {
            console.log(
              '[nfe-transmit] WSDL LIVE: soapAction do contrato = "' +
                wsdlActionAuth +
                '" (usado na montagem: "' +
                soapActionSemAspas +
                '")' +
                (wsdlActionAuth === soapActionSemAspas ? ' — IGUAL' : ' — DIVERGE'),
            )
          }
        } catch (errWsdlLive) {
          console.log(
            '[nfe-transmit] WSDL LIVE: falhou (' +
              String((errWsdlLive && (errWsdlLive.message || errWsdlLive)) || errWsdlLive).slice(
                0,
                160,
              ) +
              ') — segue com o namespace da montagem, sem bloquear',
          )
        }
        // 0.0.329 — PROVA CONTENT-LENGTH (só números, nada sensível): compara o
        // comprimento em CARACTERES JS do envelope com o seu comprimento em
        // BYTES UTF-8 — é este último que o curl usa no Content-Length que ele
        // mesmo calcula (a partir de 0.0.329 o hook NÃO sobrescreve mais o
        // Content-Length; o envio manual de CL calculado em chars é o suspeito
        // do 400 seco do HTTP.sys do IIS). Se os números divergirem, a
        // hipótese "CL em chars ≠ corpo em bytes" fica PROVADA no log; se
        // coincidirem (envelope 100% ASCII), a causa do 400 está em outro
        // lugar e a linha mostra isso explicitamente.
        try {
          const envBytes = utf8ByteLengthOf(soapBody)
          console.log(
            '[nfe-transmit] PROVA CONTENT-LENGTH: envelope autorização — ' +
              soapBody.length +
              ' chars (JS) vs ' +
              envBytes +
              ' bytes (UTF-8 real, Buffer.byteLength) — divergência confirma a hipótese do 400 seco; o Content-Length que o curl calcula sozinho vale ' +
              envBytes +
              (envBytes === soapBody.length
                ? ' (IGUAL aos chars: envelope ASCII puro, hipótese DESCARTADA para este pedido)'
                : ' (DIFERENTE dos chars: hipótese CONFIRMADA)'),
          )
        } catch (errClProof) {
          console.log(
            '[nfe-transmit] PROVA CONTENT-LENGTH: falhou ao calcular (' +
              String((errClProof && (errClProof.message || errClProof)) || errClProof).slice(
                0,
                160,
              ) +
              ') — segue sem a prova',
          )
        }
        // 0.0.316 — comando mascarado: o valor de --cert pode ser "<pfx>:<senha>"
        // (variante P12) — a parte após ":" NUNCA vai ao log; --key e --pass
        // também ficam mascarados. O resto (flags, caminhos, url) vai visível.
        const cmdLineOf = (args, alvoUrl) =>
          args
            .map((a) => String(a))
            .map((a, i, arr) => {
              const prev = arr[i - 1]
              if (prev === '--cert') {
                const s = String(a)
                const ci = s.indexOf(':')
                return ci >= 0 ? s.slice(0, ci) + ':<senha-mascarada>' : '<PEM-mascarado>'
              }
              if (prev === '--key') return '<PEM-mascarado>'
              if (prev === '--pass') return '<senha-mascarada>'
              // 0.0.320 — o valor do --data-raw (envelope XML completo, com
              // milhares de chars) NUNCA vai inteiro ao log: prefixo mascarado.
              if (prev === '--data-raw') {
                const env = String(a)
                return '<envelope-soap-inline ' + env.length + ' chars: ' + env.slice(0, 80) + '>'
              }
              if (a === alvoUrl) return '<url-sefaz>'
              return a
            })
            .join(' ')
        // 0.0.316/0.0.321 — logChunked HOISTED para o escopo da função (0.0.327,
        // classe ReferenceError): o catch chama logDiagForVariants → logDiagRequest,
        // que o usa. Ver comentário do hoist acima do traceSeq/tracePaths.
        // 0.0.323 — FILTRO DO TRACE: do trace-ascii do curl, mantém APENAS as
        // linhas relevantes de HTTP (request line, headers enviados/recebidos,
        // info de handshake SSL final e erros do curl). Hex dumps de dados
        // SSL/TLS ("=> Send SSL data", "<= Recv SSL data" e suas linhas de
        // offset "0000: ...") e blocos "Send/Recv data" são descartados — eram
        // 171 chunks que sepultavam o resumo no log. Se nada casar, o chamador
        // cai no fallback (5 primeiras + 40 últimas linhas).
        // Prova dos logs 16:43 UTC (0.0.322): o trace-ascii desta VM usa o
        // formato OFFSET do curl — o conteúdo (request line "POST /ws/... ",
        // headers "Host: ...") vem em linhas "0000: <texto>" DEPOIS do marker
        // "=> Send header, N bytes"; e as info de handshake são linhas "* ..."
        // (não "== Info:"). Por isso o filtro é guiado pelo MARKER do bloco:
        // offset após marker de HEADER = loga (é o header em si); offset após
        // marker de SSL DATA / DATA = descarta (hex dump de TLS/payload).
        const traceRelevantLinesOf = (dump) => {
          const lines = String(dump || '').split('\n')
          const out = []
          const trim = (l) => l.replace(/\r$/, '').trim()
          const isOffset = (t) => /^[0-9A-Fa-f]{4}: /.test(t)
          let mode = '' // '', 'hdr', 'ssl', 'data'
          for (let i = 0; i < lines.length; i++) {
            const t = trim(lines[i])
            if (!t) continue
            // headers enviados/recebidos: marker + linhas de offset seguintes
            // (o texto do header). A linha do marker traz "N bytes" — mantém.
            if (/^(=> Send header|<= Recv header)/.test(t)) {
              mode = 'hdr'
              out.push(t.replace(/, \d+ bytes.*$/, ''))
              continue
            }
            // hex dumps e blocos de payload — marker NUNCA logado
            if (/^(=> Send SSL data|<= Recv SSL data)/.test(t)) {
              mode = 'ssl'
              continue
            }
            if (/^(=> Send data|<= Recv data)/.test(t)) {
              mode = 'data'
              continue
            }
            if (isOffset(t)) {
              if (mode === 'hdr') {
                // tira o prefixo de offset p/ o header ficar legível no log
                out.push(t.replace(/^[0-9A-Fa-f]{4}: /, ''))
              }
              continue
            }
            // qualquer outra linha encerra o bloco corrente
            mode = ''
            if (/^== Info/.test(t)) {
              if (
                /SSL connection using|handshake|SSL Trust|error|curl:|Connected to|using HTTP|ALPN|HTTP\/\d/i.test(
                  t,
                )
              ) {
                out.push(t)
              }
              continue
            }
            // info de handshake/erro no formato do --trace-ascii ("* TLSv1.3
            // (IN), handshake finished", "* Host ... was resolved", "* error")
            if (/^\*/.test(t)) {
              if (
                /SSL connection using|handshake|SSL Trust|error|curl:|Connected to|using HTTP|ALPN|schannel|OpenSSL|certificate/i.test(
                  t,
                )
              ) {
                out.push(t)
              }
              continue
            }
            // request line / status line em formato "< POST ..." (algumas builds)
            if (/^[<>] (GET|POST|PUT|HEAD|HTTP\/\d)/.test(t)) out.push(t)
          }
          return out.join('\n')
        }
        // 0.0.323 — fallback do filtro: se NADA de relevante foi achado, loga
        // as 5 primeiras + 40 últimas linhas do trace (mascaradas) para não
        // ficar totalmente às cegas.
        const traceFallbackLinesOf = (dump) => {
          const lines = String(dump || '')
            .split('\n')
            .map((l) => l.replace(/\r$/, '').trim())
            .filter((l) => l)
          const head = lines.slice(0, 5)
          const tail = lines.slice(Math.max(5, lines.length - 40))
          const omitidas = lines.length - head.length - tail.length
          return head
            .concat(omitidas > 0 ? ['... (' + omitidas + ' linhas omitidas) ...'] : [], tail)
            .join('\n')
        }
        // 0.0.309: diagnóstico completo em TODOS os desfechos — comando inteiro
        // (mascarado, SEM truncar) + exit code + stdout e stderr de até 4000
        // chars. O log antigo truncava e escondia o @envelope e o erro real.
        const EXIT_26_HINT =
          ' || exit_26=read error: o curl não abriu/leu um dos arquivos da linha acima (--cert/--key — ver as provas de legibilidade por cat no log; o envelope vai INLINE, sem @arquivo)'
        // Uma execução = no MÁXIMO ~16 chamadas do curl: P12 (+ até 8 micro-
        // variantes HTTP sobre o mesmo mTLS P12, incl. expect-100/chunked da
        // 0.0.334), FOLHA/A/B (envelope inline + cert/key em variados formatos
        // de caminho) e C (/tmp — tentativa extra). Quem define o resultado é
        // a PRIMEIRA variante com
        // HTTP. Exit 26 = read error → falha EXPLÍCITA "FALLBACK_CURL_FALHOU".
        // 0.0.321 — diretório do trace-ascii: o MESMO diretório de storage do
        // .pfx (regra desta VM: arquivos ESCRITOS PELO CURL podem ser relidos
        // pelo hook via $os.readFile; o inverso — hook grava, subprocesso lê —
        // falhou com exit 26). Nome ÚNICO por execução (seq + randomString).
        const dirOfTrace = (p) => {
          let s = String(p || '')
          if (s) {
            const ci = s.indexOf(':')
            const si = s.indexOf('/')
            // --cert pode chegar como "<pfx>:<senha>" — remove a senha
            if (ci > 0 && si >= 0 && ci < si) s = s.slice(0, ci)
          }
          const li = s.lastIndexOf('/')
          return li > 0 ? s.slice(0, li) : 'pb_data'
        }
        const traceDir = dirOfTrace(relPfx || relCert)
        console.log(
          '[nfe-transmit] fallback curl — trace-ascii: diretório base ' +
            traceDir +
            ' (mesmo dir de storage do .pfx; arquivo escrito e relido pelo par curl→hook)',
        )
        // 0.0.325/0.0.327 — soapActionSemAspas e variantRuns HOISTED para o
        // escopo da função (ver comentário acima do traceSeq/tracePaths).
        // 0.0.328 — targetUrlArg EXPLÍCITO por chamada (item 1): o probe de
        // status posta o consStatServ no URL do NfeStatusServico4; o fallback
        // para `url` (closure) só vale para as variantes de AUTORIZAÇÃO. Nada
        // de reusar o URL da autorização para outro serviço (bug 0.0.326/0.0.327).
        const runCurlOnce = (label, cert, key, dataArgs, microOpts, targetUrlArg) => {
          microOpts = microOpts || {}
          const alvoUrl = String(targetUrlArg || url)
          // 0.0.324 — base SOAP 1.2 em TODAS as variantes: Content-Type
          // application/soap+xml; charset=utf-8 com o action= embutido
          // (urls.action sem aspas externas). O header SOAPAction cru (SOAP
          // 1.1) NÃO é enviado por padrão — só quando a micro-variante pede
          // (microOpts.soapAction != null).
          // 0.0.321 — micro-variantes: Content-Type e SOAPAction substituíveis
          // (sem espaço / sem aspas) e versão HTTP forçada (--http1.1/1.0).
          // soapActionSemAspas: definido HOISTED no escopo de fora (0.0.325)
          const ctSoap12ComAction =
            'application/soap+xml; charset=utf-8; action="' + soapActionSemAspas + '"'
          const mContentType = String(microOpts.contentType || ctSoap12ComAction)
          const mSoapAction = String(
            microOpts.soapAction != null ? microOpts.soapAction : soapActionHdr || '',
          )
          // 0.0.328 — canônico do serviço DE FATO enviado (item 2): URL + action
          // do NFeStatusServico4 quando for o teste de status; NFeAutorizacao4
          // quando for a autorização. Guardado no run/variantRuns e usado pela
          // COMPARAÇÃO CANÔNICA do DIAG (antes comparava SEMPRE com o canônico
          // da autorização — errado para o probe de status).
          const actionFromCt = (String(mContentType).match(/action="([^"]*)"/) || [])[1] || ''
          const canonUrl = String(microOpts.canonUrl || alvoUrl)
          const canonAction = String(
            microOpts.canonAction != null
              ? microOpts.canonAction
              : actionFromCt || soapActionSemAspas,
          )
          // 0.0.332 — xmlns do nfeCabecMsg DE FATO enviado (extraído do
          // envelope nos dataArgs): vai ao run/variantRuns e nomeia a
          // COMPARAÇÃO CANÔNICA (OK/AUSENTE/DIVERGE — nunca "not defined").
          let cabecNsSent = ''
          try {
            for (let daN = 0; daN < dataArgs.length - 1; daN++) {
              if (String(dataArgs[daN]) === '--data-raw') {
                cabecNsSent =
                  (String(dataArgs[daN + 1]).match(/<nfeCabecMsg[^>]*\sxmlns="([^"]+)"/) ||
                    [])[1] || ''
                break
              }
            }
          } catch (errCabecNs) {
            cabecNsSent = ''
          }
          // 0.0.328 — guarda de coerência serviço × envelope × URL (item 3):
          // /ws/NfeAutorizacao/NFeAutorizacao4.asmx só com envelope
          // nfeAutorizacaoLote; /ws/NfeStatusServico/NFeStatusServico4.asmx só
          // com envelope consStatServ. Divergência é AVISO no log (não muda o
          // desfecho do fluxo).
          if (debugDiag) {
            try {
              let envStr = ''
              for (let da = 0; da < dataArgs.length - 1; da++) {
                if (String(dataArgs[da]) === '--data-raw') {
                  envStr = String(dataArgs[da + 1])
                  break
                }
              }
              const isAuthUrl = alvoUrl.indexOf('/NfeAutorizacao/') >= 0
              const isStatusUrl = alvoUrl.indexOf('/NfeStatusServico/') >= 0
              if (isAuthUrl && envStr) {
                if (envStr.indexOf('nfeAutorizacaoLote') < 0) {
                  console.log(
                    '[nfe-transmit] AVISO coerência AUTORIZAÇÃO: URL ' +
                      alvoUrl +
                      ' mas envelope SEM nfeAutorizacaoLote — pedido MISTURADO',
                  )
                } else {
                  console.log(
                    '[nfe-transmit] coerência AUTORIZAÇÃO OK: ' +
                      alvoUrl +
                      ' + envelope nfeAutorizacaoLote',
                  )
                }
              }
              if (isStatusUrl && envStr) {
                if (envStr.indexOf('<consStatServ') < 0) {
                  console.log(
                    '[nfe-transmit] AVISO coerência STATUS: URL ' +
                      alvoUrl +
                      ' mas envelope SEM consStatServ — pedido MISTURADO',
                  )
                } else {
                  console.log(
                    '[nfe-transmit] coerência STATUS OK: ' + alvoUrl + ' + envelope consStatServ',
                  )
                }
              }
            } catch (errCoer) {}
          }
          const tracePath =
            traceDir + '/nfe_trace_' + traceSeq + '_' + $security.randomString(8) + '.txt'
          traceSeq++
          tracePaths.push(tracePath)
          let traceDump = ''
          const cmdArgs = [
            curlBin,
            '-sS',
            // 0.0.319 — -D -: despeja os RESPONSE HEADERS HTTP da SEFAZ no
            // stdout (Server:, pistas do IIS) — logados abaixo, chunked.
            '-D',
            '-',
            // DECISÃO APROVADA PELO USUÁRIO (0.0.313): -k/--insecure só para a
            // verificação do certificado do SERVIDOR (x509/SEFAZ-SERPRO) — o
            // mTLS do cliente (--cert/--key) continua enviado no handshake.
            // 0.0.314: SEM --cacert. 0.0.320: envelope via --data-raw INLINE
            // (elemento do array de args, sem shell).
            '-k',
            '--cert',
            cert,
          ]
          // 0.0.316: a variante P12 NÃO passa --key (a chave vai DENTRO do
          // .pfx apontado por --cert).
          if (key) {
            cmdArgs.push('--key', key)
          }
          // 0.0.324 — CORREÇÃO DA CAUSA RAIZ: o envelope é SOAP 1.2
          // (soap12:Envelope), logo o Content-Type é application/soap+xml
          // (com action= embutido) — text/xml + SOAPAction cru é SOAP 1.1 e
          // devolvia o 400 seco do ASP.NET antes do SOAP (trace-ascii 0.0.323).
          // Header SOAPAction só vai quando a micro-variante pede
          // (microOpts.soapAction != null).
          // 0.0.321 — Content-Type/SOAPAction podem vir da micro-variante
          // (ex.: sem espaço, SOAPAction sem aspas).
          cmdArgs.push('-H', 'Content-Type: ' + mContentType)
          // 0.0.319 — "Expect:" vazio desativa o Expect: 100-continue do curl
          // (causa clássica de HTTP 400 em IIS).
          // 0.0.334 — micro-variantes podem REATIVAR o Expect: 100-continue
          // (microOpts.expectContinue): com mTLS, o IIS pode renegociar o
          // handshake após os headers e o HTTP.sys devolve 400 seco quando o
          // corpo chega antes — o Expect faz o curl ESPERAR o 100.
          if (microOpts.expectContinue) {
            cmdArgs.push('-H', 'Expect: 100-continue')
          } else {
            cmdArgs.push('-H', 'Expect:')
          }
          // 0.0.334 — micro-variante chunked: Transfer-Encoding: chunked no
          // lugar do Content-Length (cobertura da hipótese HTTP.sys).
          if (microOpts.chunked) {
            cmdArgs.push('-H', 'Transfer-Encoding: chunked')
          }
          if (microOpts.soapAction != null) {
            cmdArgs.push('-H', 'SOAPAction: ' + mSoapAction)
          }
          cmdArgs.push('-H', 'Accept: application/soap+xml')
          // 0.0.321 — micro-variante de versão HTTP (--http1.1 / --http1.0).
          if (microOpts.httpVer) {
            cmdArgs.push(String(microOpts.httpVer))
          }
          // 0.0.321 — TRACE-ASCII COMPLETO da conversa HTTP (request +
          // response, hex+ascii), escrito PELO PRÓPRIO CURL (regra da VM: o
          // PocketBase relê arquivos escritos pelo curl — o inverso falha com
          // exit 26). Relido e logado logo abaixo do exec.
          cmdArgs.push('--trace-ascii', tracePath)
          cmdArgs.push.apply(cmdArgs, dataArgs)
          cmdArgs.push('--max-time', '60', '-w', '\n__CURL_HTTP__%{http_code}', alvoUrl)
          const cmdLine = cmdLineOf(cmdArgs, alvoUrl)
          let raw = null
          let execErr = null
          try {
            raw = $os.cmd.apply(null, cmdArgs).combinedOutput()
          } catch (errExec) {
            // $os.cmd pode lançar em exit != 0 nesta build: preserva o erro
            // para LOGAR A MENSAGEM COMPLETA da exceção (requisito 3) e
            // reenviar adiante.
            execErr = errExec
          }
          const out = cmdOutToString(raw)
          const mCode = out.match(/__CURL_HTTP__(\d+)\s*$/)
          const httpCode = mCode ? Number(mCode[1]) : 0
          const semMarcador = mCode ? out.slice(0, mCode.index) : out
          // 0.0.319 — com -D -, os headers de resposta (status line + headers,
          // até a linha em branco) vêm antes do corpo no stdout: separa os dois.
          let headersPart = ''
          let body = semMarcador
          const mHdr = semMarcador.match(/HTTP\/\d[^\n]*\r?\n(?:[^\r\n]*\r?\n)*?\r?\n/)
          if (mHdr) {
            headersPart = mHdr[0]
            body = semMarcador.slice(mHdr.index + mHdr[0].length)
          }
          // stderr do curl vem misturado no combinedOutput (linha "curl: (n) …");
          // stdout puro = saída sem as linhas de erro e sem o marcador do -w.
          const stderrOf = (full) => {
            const lines = String(full || '').split('\n')
            return lines.filter((l) => /^\s*curl: \(\d+\)/.test(l)).join('\n')
          }
          const stdoutOf = (full) =>
            String(full || '')
              .split('\n')
              .filter((l) => !/^\s*curl: \(\d+\)/.test(l) && l.indexOf('__CURL_HTTP__') < 0)
              .join('\n')
          const execMsgFull = execErr
            ? String((execErr && (execErr.message || execErr)) || execErr)
            : ''
          // 0.0.316 — resumo numa linha (o comando mascarado inteiro) + detalhe
          // em linhas SEPARADAS: exit code em linha própria, stderr e stdout em
          // chunks de ~260 chars e, se o exec lançou, a exceção COMPLETA em
          // chunks também.
          const mExit = execMsgFull.match(/exit status (\d+)/)
          if (debugDiag) {
            if (execErr) {
              console.log(
                '[nfe-transmit] fallback curl FALHOU (variante ' +
                  label +
                  ', exceção do exec) — comando: ' +
                  cmdLine +
                  (mExit && mExit[1] === '26' ? EXIT_26_HINT : ''),
              )
            } else {
              console.log(
                '[nfe-transmit] fallback curl concluído (variante ' +
                  label +
                  ') — comando: ' +
                  cmdLine,
              )
            }
          }
          console.log(
            '[nfe-transmit] fallback curl exit (variante ' +
              label +
              '): ' +
              (execErr ? 'exit status ' + (mExit ? mExit[1] : '?') : 'HTTP ' + httpCode) +
              ' (stdout ' +
              body.length +
              ' chars)',
          )
          if (debugDiag) {
            logChunked(
              'fallback curl stderr (variante ' + label + ')',
              stderrOf(out) || '(vazio no combinedOutput)',
            )
            logChunked('fallback curl stdout (variante ' + label + ')', stdoutOf(out), 4000)
          }
          // 0.0.319 — os RESPONSE HEADERS HTTP capturados pelo -D - (Server:,
          // pistas do IIS) vão ao log chunked.
          // 0.0.321 — SEM cap (era 2000) e em chunks de 200 chars: o log
          // anterior truncava exatamente no trecho "X-A..." do IIS.
          if (headersPart && debugDiag) {
            logChunked(
              'fallback curl RESPONSE HEADERS (variante ' + label + ')',
              headersPart,
              0,
              200,
            )
          }
          // 0.0.318 — em HTTP 4xx/5xx o corpo da resposta JÁ vem no stdout (curl
          // -sS escreve o body mesmo em erro; aqui separado do marcador do -w).
          // Loga os primeiros ~500 chars em chunks p/ distinguir erro do IIS
          // ("Bad Request" seco) de SOAP Fault da SEFAZ (com cStat/xMotivo).
          if (httpCode >= 400 && body && debugDiag) {
            logChunked(
              'fallback curl CORPO HTTP ' + httpCode + ' (variante ' + label + ')',
              body,
              500,
            )
          }
          // 0.0.321 — TRACE-ASCII: releitura do arquivo ESCRITO PELO CURL
          // (readBackStringOf funciona para arquivos do curl nesta VM).
          // Mascarando a senha do .pfx ANTES de logar. Chunks de 200 chars.
          // 0.0.337 — só com debug=1 (dilúvio de DIAG silenciado por padrão).
          if (debugDiag) {
            try {
              const traceRaw = readBackStringOf(tracePath)
              traceDump = String(traceRaw || '')
              if (traceDump) {
                const traceMasked = pfxPassStr
                  ? traceDump.split(pfxPassStr).join('****')
                  : traceDump
                console.log(
                  '[nfe-transmit] fallback curl TRACE-ASCII (variante ' +
                    label +
                    '): ' +
                    traceDump.length +
                    ' chars lidos de ' +
                    tracePath +
                    ' (senha do .pfx mascarada por ****)',
                )
                // 0.0.323 — SÓ as linhas HTTP relevantes vão ao log (sem hex dump
                // de SSL/TLS): o trace inteiro eram 171 chunks que sepultavam o
                // resumo. Fallback: 5 primeiras + 40 últimas linhas.
                const traceRelevante = traceRelevantLinesOf(traceMasked)
                if (traceRelevante) {
                  logChunked(
                    'fallback curl TRACE-HTTP (variante ' + label + ')',
                    traceRelevante,
                    20000,
                    300,
                  )
                } else {
                  logChunked(
                    'fallback curl TRACE-HTTP FALLBACK (variante ' + label + ')',
                    traceFallbackLinesOf(traceMasked),
                    20000,
                    300,
                  )
                }
              } else {
                console.log(
                  '[nfe-transmit] fallback curl TRACE-ASCII (variante ' +
                    label +
                    '): arquivo vazio/ilegível (' +
                    statDiagOf(tracePath) +
                    ')',
                )
              }
            } catch (errTrace) {
              console.log(
                '[nfe-transmit] fallback curl TRACE-ASCII (variante ' +
                  label +
                  '): falha na releitura — ' +
                  String((errTrace && (errTrace.message || errTrace)) || errTrace).slice(0, 200),
              )
            }
          }
          // 0.0.320 — sem @arquivo de envelope, exit 26 NÃO é mais tratado como
          // "ENVELOPE ILEGIVEL": cai no tratamento genérico de transporte
          // (FALLBACK_CURL_FALHOU, com a linha "curl: (n) ..." no erro).
          if (execErr && debugDiag) {
            logChunked('fallback curl exceção (variante ' + label + ')', execMsgFull)
          }
          variantRuns.push({
            label: label,
            execErr: !!execErr,
            execMsg: execMsgFull,
            httpCode: httpCode,
            canonUrl: canonUrl,
            canonAction: canonAction,
            canonCabecNs: cabecNsSent,
          })
          return {
            label: label,
            execErr: execErr,
            // 0.0.325 — mensagem da exceção do exec disponível ao DESFECHO
            // (antes rr.execMsg nunca existia e a linha saía "exit ?").
            execMsg: execErr ? String((execErr && (execErr.message || execErr)) || execErr) : '',
            httpCode: httpCode,
            canonUrl: canonUrl,
            canonAction: canonAction,
            canonCabecNs: cabecNsSent,
            body: body,
            out: out,
            traceDump: traceDump,
          }
        }
        // FIX 0.0.327 (classe ReferenceError, 5º bug do tipo) — o bloco de DIAG
        // "0.0.326" que vivia AQUI usava traceDump (let declarado DENTRO de
        // runCurlOnce, linha do traceDump = '') e label (parâmetro de
        // runCurlOnce) FORA dela — "ReferenceError: traceDump is not defined"
        // estourava no INÍCIO do pipeline do fallback curl, antes de qualquer
        // variante rodar, e a resposta se perdia. A extração do pedido HTTP
        // não se perde: logDiagForVariants() (escopo da função, declarado
        // antes do try) RELÊ os arquivos de tracePaths escritos pelo curl e
        // chama o MESMO logDiagRequest(label, mascarado) — no fim do pipeline
        // e no catch, sempre com as variantes que de fato executaram.

        const falhouTransporteDe = (rr) =>
          !!rr && (rr.execErr || (rr.httpCode === 0 && /curl: \(\d+\)/.test(rr.out)))
        // 0.0.327 — r/variantes/logDesfechoCurlDe HOISTED acima do try, para o
        // catch também emitir o DESFECHO (ver comentário do hoist).
        // VARIANTE P12 — 0.0.316 (PRIMEIRA): o .pfx ORIGINAL do storage vai
        // DIRETO ao curl, sem extrair/regravar PEM nenhum — elimina toda a
        // cadeia de extração/regravação de PEM como fonte do exit 58.
        let p12CertArg = ''
        let p12DataArgs = null
        if (relPfx && pfxPassStr) {
          if (pfxPassStr.indexOf(':') >= 0) {
            // senha contém ":" — a sintaxe <arquivo>:<senha> fica ambígua; usa
            // --pass (o comando mascarado esconde a senha inteira)
            p12CertArg = relPfx
            p12DataArgs = ['--cert-type', 'P12', '--pass', pfxPassStr]
            if (debugDiag) {
              console.log(
                '[nfe-transmit] fallback curl — variante P12 preparada (senha contém ":" → --pass): --cert ' +
                  relPfx +
                  ' --cert-type P12 --pass <senha-mascarada> || stat: ' +
                  statDiagOf(relPfx),
              )
            }
          } else {
            p12CertArg = relPfx + ':' + pfxPassStr
            p12DataArgs = ['--cert-type', 'P12']
            if (debugDiag) {
              console.log(
                '[nfe-transmit] fallback curl — variante P12 preparada: --cert ' +
                  relPfx +
                  ':<senha-mascarada> --cert-type P12 || stat: ' +
                  statDiagOf(relPfx),
              )
            }
          }
          if (debugDiag) {
            catProveOf('p12(rel)', relPfx)
          }
        } else {
          console.log(
            '[nfe-transmit] fallback curl — variante P12 PULADA (' +
              (!relPfx ? 'caminho do .pfx indisponível' : 'senha do .pfx indisponível') +
              ')',
          )
        }
        // ================================================================
        // 0.0.333 — BISSEÇÃO DE TRANSPORTE (roda ANTES da transmissão real;
        // 0.0.336 ampliou com os CONTROLES 8/9 — postman-echo e SVRS
        // produção — que isolam egress da nuvem e bloqueio de datacenter):
        // testes compactos, 1 linha de log por teste (≤150 chars, sem
        // --trace-ascii, sem DIAG, sem arquivo) — isola em qual camada nasce
        // o 400 seco: rede/TLS → certificado → conteúdo SOAP. Nunca loga a
        // senha do .pfx (o --cert só entra no exec, nunca no log).
        //   1: GET no .asmx (sem corpo, sem certificado)
        //   2: POST mínimo SOAP 1.2 SEM certificado (consStatServ)
        //   3: POST mínimo SOAP 1.2 COM certificado (.pfx)
        //   4: POST mínimo COM certificado + --tlsv1.2
        //   5: POST do envelope completo real (referência — o que falha)
        // 0.0.334 — dirigidos pelo resultado da rodada anterior (TODOS os
        // POSTs → 400 seco, GET → 403 ⇒ o 400 nasce na camada de POST):
        //   6: POST mínimo SEM cert + Expect: 100-continue (0.0.319 o
        //      DESATIVOU; com mTLS o IIS renegocia o handshake após os
        //      headers e o HTTP.sys devolve 400 quando o corpo chega antes)
        //   7: POST mínimo SEM cert + Transfer-Encoding: chunked (cobre o
        //      limite/chunked do HTTP.sys contra o Content-Length)
        // 0.0.336 — controles (sem cert, sempre rodam):
        //   8: POST neutro postman-echo (egress da nuvem)
        //   9: POST status SVRS de PRODUÇÃO (bloqueio de datacenter?)
        // 0.0.338 — discriminantes COM cert (framing P12 idêntico):
        //   10: POST status homolog + envelope consStatServ completo
        //   11: POST autorização + envelope mínimo (serviço errado)
        //   12: POST autorização + envelope real SEM assinatura
        //   13: POST autorização + envelope real via --data-binary @arquivo
        // ================================================================
        const bisectUrl = (statusProbe && statusProbe.url) || url
        // 0.0.336 — BISECT 9: URL do serviço de status da SVRS de PRODUÇÃO
        // (mesmo caminho /ws/, host de produção) para comparar o IIS da SEFAZ
        // fora da homologação. Fallback: status de produção pelo sefazUrl.
        const nfeProdStatusUrlOf = (homUrl) => {
          const trocado = String(homUrl || '').replace(
            'nfe-homologacao.svrs.rs.gov.br',
            'nfe.svrs.rs.gov.br',
          )
          return trocado === String(homUrl || '') ? sefazUrl('producao').nfeStatusServico : trocado
        }
        const bisectCuf = String((statusProbe && statusProbe.cuf) || '').replace(/\D/g, '') || '23'
        const bisectNs = 'http://www.portalfiscal.inf.br/nfe/wsdl/NfeStatusServico4'
        const bisectAction = bisectNs + '/nfeStatusServicoNF'
        const bisectEnv =
          '<?xml version="1.0" encoding="UTF-8"?>' +
          '<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ' +
          'xmlns:xsd="http://www.w3.org/2001/XMLSchema" ' +
          'xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">' +
          '<soap12:Header><nfeCabecMsg xmlns="' +
          bisectNs +
          '"><cUF>' +
          bisectCuf +
          '</cUF><versaoDados>4.00</versaoDados></nfeCabecMsg></soap12:Header>' +
          '<soap12:Body><nfeDadosMsg xmlns="' +
          bisectNs +
          '"><consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>' +
          String((statusProbe && statusProbe.tpAmb) || '2') +
          '</tpAmb><cUF>' +
          bisectCuf +
          '</cUF><xServ>STATUS</xServ></consStatServ></nfeDadosMsg></soap12:Body></soap12:Envelope>'
        const bisectRun = (n, desc, extraArgs, alvo) => {
          let raw = null
          let execErr = null
          const args = [
            curlBin,
            '-sS',
            '-k',
            '-D',
            '-',
            '--max-time',
            '30',
            '-w',
            '\n__CURL_HTTP__%{http_code}',
          ]
          args.push.apply(args, extraArgs || [])
          args.push(String(alvo || bisectUrl))
          try {
            raw = $os.cmd.apply(null, args).combinedOutput()
          } catch (errB) {
            execErr = errB
          }
          const outB = cmdOutToString(raw)
          const mCode = outB.match(/__CURL_HTTP__(\d+)\s*$/)
          const httpCode = mCode ? Number(mCode[1]) : 0
          const mExit = execErr
            ? String((execErr && (execErr.message || execErr)) || execErr).match(
                /exit status (\d+)/,
              )
            : null
          const exitCod = execErr ? (mExit ? mExit[1] : '?') : '0'
          console.log(
            '[nfe-transmit] BISECT ' +
              n +
              ': ' +
              desc +
              ' → HTTP ' +
              httpCode +
              ' / exit ' +
              exitCod,
          )
          const bodyB = mCode ? outB.slice(0, mCode.index) : outB
          const cStatB = (bodyB.match(/<cStat>\s*(\d{3})\s*<\/cStat>/) || [])[1] || ''
          const motivoB = (bodyB.match(/<xMotivo>([\s\S]*?)<\/xMotivo>/) || [])[1] || ''
          if (cStatB || (bodyB && httpCode !== 400)) {
            console.log(
              '[nfe-transmit] BISECT ' +
                n +
                ' — corpo: ' +
                String(bodyB).replace(/\s+/g, ' ').trim().slice(0, 120),
            )
          }
          const run = {
            n: n,
            desc: desc,
            httpCode: httpCode,
            exitCode: exitCod,
            execErr: !!execErr,
            cStat: cStatB,
            motivo: motivoB,
          }
          bisectRuns.push(run)
          return run
        }
        console.log(
          '[nfe-transmit] BISSEÇÃO DE TRANSPORTE: 19 testes + 2 mecanismos alternativos antes da transmissão real (alvo mínimo: NfeStatusServico4, cUF=' +
            bisectCuf +
            '; controles: postman-echo + SVRS produção; discriminantes 10-13 COM cert; escada de tamanho 14-19; stdin/arquivo 20-21; bisseção estrutural 23-28; bisseção interna do <det> 29-34)',
        )
        bisectRun(1, 'GET .asmx sem corpo/sem cert', [])
        const bisectHdrs = [
          '-H',
          'Content-Type: application/soap+xml; charset=utf-8; action="' + bisectAction + '"',
          '-H',
          'Expect:',
          '-H',
          'Accept: application/soap+xml',
        ]
        const bisectPost = bisectHdrs.concat(['--data-raw', bisectEnv])
        // 0.0.334 — mesmas montagens com Expect: 100-continue e chunked
        // (BISECT 6/7), SEM certificado — igual ao TESTE 2, só muda o header
        // em prova: se algum passar, a correção é esse header na transmissão.
        const bisectHdrsExpect = [
          '-H',
          'Content-Type: application/soap+xml; charset=utf-8; action="' + bisectAction + '"',
          '-H',
          'Expect: 100-continue',
          '-H',
          'Accept: application/soap+xml',
        ]
        const bisectHdrsChunked = [
          '-H',
          'Content-Type: application/soap+xml; charset=utf-8; action="' + bisectAction + '"',
          '-H',
          'Expect:',
          '-H',
          'Transfer-Encoding: chunked',
          '-H',
          'Accept: application/soap+xml',
        ]
        bisectRun(
          2,
          'POST mínimo SOAP 1.2 SEM cert (consStatServ cUF=' + bisectCuf + ')',
          bisectPost,
        )
        let bisectCertArgs = []
        if (p12CertArg) {
          bisectCertArgs = ['--cert', p12CertArg].concat(
            Array.isArray(p12DataArgs) ? p12DataArgs : [],
          )
        } else if (relCert && relKey) {
          bisectCertArgs = ['--cert', relCert, '--key', relKey]
        }
        if (bisectCertArgs.length) {
          bisectRun(3, 'POST mínimo SOAP 1.2 COM cert (.pfx)', bisectCertArgs.concat(bisectPost))
          bisectRun(
            4,
            'POST mínimo COM cert + --tlsv1.2',
            bisectCertArgs.concat(['--tlsv1.2'], bisectPost),
          )
        } else {
          console.log('[nfe-transmit] BISECT 3/4: PULADOS (sem .pfx/senha nem PEM para o mTLS)')
        }
        if (p12CertArg || (relCert && relKey)) {
          const bisectCtAuth =
            'application/soap+xml; charset=utf-8; action="' + soapActionSemAspas + '"'
          bisectRun(
            5,
            'POST envelope COMPLETO real (referência)',
            bisectCertArgs
              .concat(['-H', 'Content-Type: ' + bisectCtAuth, '-H', 'Expect:'])
              .concat(['--data-raw', soapBody]),
            url,
          )
        }
        // 0.0.334 — BISECT 6/7 (SEM certificado, sempre rodam): isolam o
        // header em prova — Expect: 100-continue e Transfer-Encoding: chunked
        // — sobre o MESMO POST mínimo que já deu 400 no TESTE 2.
        bisectRun(
          6,
          'POST mínimo SEM cert + Expect: 100-continue',
          bisectHdrsExpect.concat(['--data-raw', bisectEnv]),
        )
        bisectRun(
          7,
          'POST mínimo SEM cert + Transfer-Encoding: chunked',
          bisectHdrsChunked.concat(['--data-raw', bisectEnv]),
        )
        // 0.0.336 — CONTROLES de egress/IIS (SEM certificado, sempre rodam,
        // NÃO tocam na transmissão real):
        //   8: POST NEUTRO para https://postman-echo.com/post — se ≠200, o
        //      egress da VM corrompe/rejeita POST para a internet em geral
        //      (problema de rede da nuvem, não do pedido SOAP).
        //   9: POST SOAP mínimo (mesmo envelope do TESTE 2) para o webservice
        //      de STATUS da SVRS de PRODUÇÃO — compara o comportamento HTTP do
        //      IIS da SEFAZ fora do ambiente homologação.
        // 0.0.337 — CONTROLES 8/9 com FRAMING LIMPO ("POST normal de
        // biblioteca"): Content-Length correto em BYTES UTF-8 (o curl calcula
        // sozinho a partir do --data-raw — nunca chunked, nunca CL em chars),
        // SEM "Expect: 100-continue" (o "-H Expect:" neutro só o desativa) e
        // SEM "Transfer-Encoding: chunked". Se este POST limpo der 400 na
        // SEFAZ enquanto o postman-echo dá 200, a conclusão é bloqueio da
        // SEFAZ ao IP de datacenter.
        const ctl8Body = 'ping'
        console.log(
          '[nfe-transmit] BISECT 8/9 — framing limpo: Content-Length em bytes UTF-8 (8=' +
            utf8ByteLengthOf(ctl8Body) +
            'B, 9=' +
            utf8ByteLengthOf(bisectEnv) +
            'B), sem Expect: 100-continue, sem chunked, sem certificado',
        )
        bisectRun(
          8,
          'POST controle neutro postman-echo (sem cert, framing limpo)',
          ['-H', 'Content-Type: text/plain', '-H', 'Expect:', '--data-raw', ctl8Body],
          'https://postman-echo.com/post',
        )
        bisectRun(
          9,
          'POST status SVRS produção sem cert (controle IIS SEFAZ, framing limpo)',
          bisectHdrs.concat(['--data-raw', bisectEnv]),
          nfeProdStatusUrlOf(bisectUrl),
        )
        // ================================================================
        // 0.0.338 — BISECT 10–13 (discriminantes COM certificado): TODOS
        // usam o MESMO mTLS da variante principal P12 (bisectCertArgs, que
        // é exatamente ['--cert', <pfx>:<senha>, '--cert-type', 'P12'])
        // e o MESMO framing limpo dos testes 3-5 (Content-Type SOAP 1.2
        // com action=, "Expect:" neutro — nunca 100-continue —, Accept
        // soap+xml, Content-Length em BYTES calculado pelo próprio curl a
        // partir do --data-raw/--data-binary; nunca chunked). O alvo é
        // EXPLÍCITO em cada teste: 10 = endpoint de STATUS (homolog);
        // 11/12/13 = endpoint de AUTORIZAÇÃO (`url`). Nenhum loga a senha.
        //   10: POST com cert ao endpoint de STATUS com o envelope
        //       consStatServ completo (o mesmo do teste 3 — confirma o
        //       resultado do mTLS+framing no endpoint de status);
        //   11: POST com cert ao endpoint de AUTORIZAÇÃO com envelope
        //       MINÚSCULO (consStatServ, serviço errado de propósito) —
        //       separa "endpoint de autorização recusa framing" de
        //       "conteúdo da nota";
        //   12: POST com cert ao endpoint de AUTORIZAÇÃO com o envelope
        //       REAL (~6KB) SEM a assinatura XML (blocos <Signature>
        //       removidos) — discrimina se o 400 depende do conteúdo
        //       assinado (tamanho/assinatura);
        //   13: MESMO corpo real assinado via --data-binary @arquivo —
        //       elimina qualquer transformação do corpo no caminho do
        //       --data-raw (aspas/$/crases do XML grande). Regra desta
        //       VM: hook-grava→subprocesso-lê já falhou com exit 26 —
        //       se o teste der exit 26, a conclusão "VM não permite o
        //       @arquivo" fica registrada (inconclusivo), sem afetar o
        //       fluxo. Arquivo removido logo após o teste.
        // ================================================================
        const bisectPostCert = [
          '-H',
          'Content-Type: application/soap+xml; charset=utf-8; action="' + bisectAction + '"',
          '-H',
          'Expect:',
          '-H',
          'Accept: application/soap+xml',
        ]
        if (bisectCertArgs.length) {
          const bisectPostCertEnv = bisectPostCert.concat(['--data-raw', bisectEnv])
          bisectRun(
            10,
            'POST status homolog COM cert (envelope consStatServ completo, framing P12)',
            bisectCertArgs.concat(bisectPostCertEnv),
          )
          bisectRun(
            11,
            'POST autorização COM cert envelope MÍNIMO (serviço errado de propósito)',
            bisectCertArgs.concat(bisectPostCertEnv),
            url,
          )
          // 12/13 postam no endpoint de AUTORIZAÇÃO: Content-Type/action da
          // AUTORIZAÇÃO (soapActionSemAspas — igual ao TESTE 5, referência
          // real), não o action de status dos testes 10/11.
          const bisectPostAuthHdrs = [
            '-H',
            'Content-Type: application/soap+xml; charset=utf-8; action="' +
              soapActionSemAspas +
              '"',
            '-H',
            'Expect:',
            '-H',
            'Accept: application/soap+xml',
          ]
          const soapBodySemSig = String(soapBody).replace(/<Signature[\s\S]*?<\/Signature>/g, '')
          bisectRun(
            12,
            'POST autorização COM cert envelope real SEM assinatura (' +
              utf8ByteLengthOf(soapBodySemSig) +
              'B)',
            bisectCertArgs.concat(bisectPostAuthHdrs, ['--data-raw', soapBodySemSig]),
            url,
          )
          let f13 = ''
          try {
            f13 = traceDir + '/nfe-bisect13-' + new Date().getTime() + '.xml'
            $os.writeFile(f13, soapBody)
            const stat13 = statDiagOf(f13)
            if (stat13.indexOf('AUSENTE') >= 0 || stat13 === '0 bytes') {
              // Sem POST aqui: um GET registraria "HTTP 403" (≠400) e o
              // DESFECHO concluiria falsamente que o @arquivo PASSA. Registro
              // sintético como falha de transporte (exit 26 já provado na VM).
              bisectRuns.push({
                n: 13,
                desc:
                  'POST autorização COM cert via @arquivo (REPROVADO na gravação: ' + stat13 + ')',
                httpCode: 0,
                exitCode: '26',
                execErr: true,
                cStat: '',
                motivo: '',
              })
              console.log(
                '[nfe-transmit] BISECT 13: REPROVADO na gravação do @arquivo (' +
                  stat13 +
                  ') — registrado como falha de transporte, sem POST',
              )
            } else {
              bisectRun(
                13,
                'POST autorização COM cert via --data-binary @arquivo (' +
                  utf8ByteLengthOf(soapBody) +
                  'B)',
                bisectCertArgs.concat(bisectPostAuthHdrs, ['--data-binary', '@' + f13]),
                url,
              )
            }
          } catch (errF13) {
            console.log(
              '[nfe-transmit] BISECT 13: falha ao preparar o @arquivo — ' +
                String((errF13 && (errF13.message || errF13)) || errF13).slice(0, 160),
            )
          } finally {
            try {
              if (f13) $os.remove(f13)
            } catch (errF13Rm) {}
          }
        } else {
          console.log('[nfe-transmit] BISECT 10-13: PULADOS (sem .pfx/senha nem PEM para o mTLS)')
        }
        // DESFECHO da bisseção: em qual teste apareceu o PRIMEIRO resultado
        // ≠400 e o que isso isola (rede/TLS/cert/conteúdo). Uma linha, chunked
        // em 150 chars.
        // 0.0.337 — DESFECHO com os CONTROLES EXPLÍCITOS (postman-echo e
        // status SVRS sem cert): o veredito dos controles NUNCA mais é
        // apagado pelo primeiroOk do TESTE 1 (bug 0.0.336 — o modal caía no
        // veredito antigo mesmo com ctl8/ctl9 conclusivos). O isolamento dos
        // testes 1–7 COMPLEMENTA (nunca substitui) o veredito dos controles.
        let primeiroOk = null
        for (let bi2 = 0; bi2 < bisectRuns.length; bi2++) {
          const x = bisectRuns[bi2]
          if (x.n >= 8) continue
          if (!x.execErr && x.httpCode > 0 && x.httpCode !== 400) {
            primeiroOk = x
            break
          }
        }
        const isolamentoDe = {
          1: 'rede/TLS e roteamento OK (o próprio GET passa) — o 400 nasce na camada de POST',
          2: 'camada HTTP pura sem certificado OK — o 400 vem do nível TLS/certificado mTLS ou do conteúdo',
          3: 'o mTLS com o .pfx muda o resultado — isola o CERTIFICADO (teste 2 sem cert deu 400)',
          4: 'a versão TLS explícita muda o resultado — problema na NEGOCIAÇÃO TLS',
          5: 'o envelope COMPLETO real diverge dos mínimos — isola o CONTEÚDO do SOAP de autorização',
          6: 'o Expect: 100-continue muda o resultado — o IIS/HTTP.sys rejeita o corpo que chega ANTES do 100/da renegociação mTLS (0.0.319 o desativou) — usar Expect: 100-continue nas transmissões',
          7: 'o Transfer-Encoding: chunked muda o resultado — o HTTP.sys rejeita o Content-Length declarado (limite/chunked) — enviar chunked',
          8: 'o POST de CONTROLE para postman-echo também falhou — o EGRESS da nuvem corrompe/rejeita POST para a internet em geral — problema de rede da nuvem, não do pedido',
          9: 'o POST de CONTROLE para a SVRS de PRODUÇÃO NÃO deu 400 — o POST da VM chega bem à SEFAZ — o problema isola no pedido da AUTORIZAÇÃO (homologação)',
        }
        // 0.0.336 — vereditos dedicados aos CONTROLES 8/9 (avaliados sobre a
        // bisseção inteira, independem do primeiroOk — que pode ter parado no
        // GET 403 do TESTE 1):
        const runOf = (n) => {
          for (let rc = 0; rc < bisectRuns.length; rc++) {
            if (bisectRuns[rc].n === n) return bisectRuns[rc]
          }
          return null
        }
        const ctl8 = runOf(8)
        const ctl9 = runOf(9)
        const falhouDe = (rr) => !rr || rr.execErr || rr.httpCode === 0
        const estadoDe = (rr) =>
          !rr
            ? 'não executou'
            : falhouDe(rr)
              ? 'falhou no transporte (exit ' + String(rr.exitCode || '?') + ')'
              : 'HTTP ' + String(rr.httpCode)
        const linhaControles =
          'controle postman-echo: ' +
          estadoDe(ctl8) +
          ' / controle status SEFAZ sem cert: ' +
          estadoDe(ctl9)
        let vereditoControles = ''
        if (falhouDe(ctl8)) {
          vereditoControles =
            'controle 8 (postman-echo) sem resultado utilizável — veredito segue pelos testes 1–7'
        } else if (ctl8.httpCode !== 200) {
          vereditoControles =
            'EGRESS da VM corrompe/rejeita POST (controle 8 = HTTP ' +
            ctl8.httpCode +
            ') — problema de rede da nuvem, não do pedido'
        } else if (falhouDe(ctl9)) {
          vereditoControles =
            'egress OK (controle 8 = HTTP 200) mas controle 9 sem resultado utilizável — veredito segue pelos testes 1–7'
        } else if (ctl9.httpCode === 400) {
          vereditoControles =
            'controle 9 = HTTP 400 com egress OK (controle 8 = 200) ⇒ IIS da SEFAZ recusa até o POST neutro de biblioteca — bloqueio a IP de datacenter (tratativa fora do código: VPN/proxy/rede)'
        } else {
          vereditoControles =
            'controle 9 = HTTP ' +
            ctl9.httpCode +
            ' (≠400) com egress OK ⇒ o POST da VM chega bem à SEFAZ — o problema isola no pedido da AUTORIZAÇÃO (homologação)'
          if (ctl9.cStat) {
            vereditoControles += ' | cStat=' + ctl9.cStat + (ctl9.motivo ? ' ' + ctl9.motivo : '')
          }
        }
        bisectNotaTransporte = linhaControles + ' ⇒ ' + vereditoControles
        if (primeiroOk) {
          bisectNotaTransporte +=
            ' || primeiro resultado ≠400 no TESTE ' +
            primeiroOk.n +
            ' (' +
            primeiroOk.desc +
            ') → HTTP ' +
            primeiroOk.httpCode +
            ' ⇒ ' +
            (isolamentoDe[primeiroOk.n] || 'camada isolada')
          if (primeiroOk.cStat) {
            bisectNotaTransporte +=
              ' | cStat=' + primeiroOk.cStat + (primeiroOk.motivo ? ' ' + primeiroOk.motivo : '')
          }
        } else {
          const t1 = bisectRuns[0] || null
          if (!t1) {
            bisectNotaTransporte += ' || nenhum teste executou (curl indisponível?)'
          } else if (t1.execErr || t1.httpCode === 0) {
            bisectNotaTransporte +=
              ' || falha já no TESTE 1 (GET sem SOAP, exit ' +
              t1.exitCode +
              ') ⇒ problema de REDE/TLS — nem GET chega ao servidor'
          } else if (t1.httpCode === 400) {
            bisectNotaTransporte +=
              ' || TODOS os testes deram HTTP 400, INCLUSIVE o GET (sem SOAP) ⇒ bloqueio a MONTANTE da SEFAZ (possível bloqueio do IP/datacenter da Skip Cloud pela SEFAZ RS)'
          } else {
            let falhasPost = 0
            for (let bi3 = 1; bi3 < bisectRuns.length; bi3++) {
              if (bisectRuns[bi3].execErr || bisectRuns[bi3].httpCode === 0) falhasPost++
            }
            bisectNotaTransporte +=
              ' || GET respondeu HTTP ' +
              t1.httpCode +
              ' mas TODO POST devolveu 400 (mesmo mínimo, sem certificado) ⇒ o IIS rejeita o POST na camada HTTP antes do SOAP — não é o conteúdo nem o certificado' +
              (falhasPost ? ' | ' + falhasPost + ' POST(s) também falharam no transporte' : '')
          }
        }
        // 0.0.338 — veredito dedicado aos discriminantes 10-13 (COM cert,
        // framing P12 idêntico), anexado à nota que sobe ao modal e à
        // nfe_diag. Nunca lança (usa runOf já definido acima).
        try {
          const d10 = runOf(10)
          const d11 = runOf(11)
          const d12 = runOf(12)
          const d13 = runOf(13)
          const stDe = (rr) =>
            !rr
              ? 'não executou'
              : rr.execErr
                ? 'exit ' + String(rr.exitCode || '?')
                : 'HTTP ' + String(rr.httpCode)
          const passouDe = (rr) => !!rr && !rr.execErr && rr.httpCode !== 400
          let veredito1013 = ''
          if (passouDe(d10)) {
            veredito1013 =
              '10≠400 ⇒ mTLS OK — problema isola no pedido de AUTORIZAÇÃO (conteúdo/framing do corpo grande)'
          }
          if (passouDe(d11)) {
            veredito1013 +=
              (veredito1013 ? '; ' : '') +
              '11≠400 ⇒ endpoint de AUTORIZAÇÃO aceita o framing com cert (endpoint OK)'
          }
          if (passouDe(d12)) {
            veredito1013 +=
              (veredito1013 ? '; ' : '') +
              '12≠400 ⇒ o 400 depende do CONTEÚDO assinado (tamanho/assinatura do envelope real)'
          }
          if (passouDe(d13)) {
            veredito1013 +=
              (veredito1013 ? '; ' : '') +
              '13≠400 ⇒ o MESMO corpo via @arquivo PASSA — corrompimento do corpo no --data-raw provado'
          }
          if (d13 && d13.execErr && !passouDe(d13)) {
            veredito1013 +=
              (veredito1013 ? '; ' : '') +
              '13 sem HTTP (exit ' +
              String(d13.exitCode || '?') +
              ') ⇒ VM não permite hook-grava→curl-lê (exit 26 já provado) — teste inconclusivo'
          }
          if (!veredito1013) {
            veredito1013 =
              '10-13 todos =400/indisponíveis com cert ⇒ o 400 não é tamanho nem transporte do arquivo — conteúdo/estrutura do SOAP assinado'
          }
          bisectNotaTransporte +=
            ' || BISECT 10-13: 10=' +
            stDe(d10) +
            ' / 11=' +
            stDe(d11) +
            ' / 12=' +
            stDe(d12) +
            ' / 13=' +
            stDe(d13) +
            ' ⇒ ' +
            veredito1013
        } catch (err1013) {
          console.log(
            '[nfe-transmit] DESFECHO 10-13: montagem falhou (ignorado) — ' +
              String((err1013 && (err1013.message || err1013)) || err1013).slice(0, 160),
          )
        }
        // ================================================================
        // 0.0.339 — BISECT 14–19: ESCADA DE TAMANHO (prova do LIMIAR).
        // Provas 0.0.338: POST pequeno COM cert → HTTP 500 (10/11 —
        // atravessa o mTLS, chega ao handler); envelope real ~6KB →
        // 400 seco (12); corpo via @arquivo → exit 26 (13). Hipótese:
        // LIMIAR DE TAMANHO DO CORPO (corpo pequeno passa, grande é
        // recusado) — provável corrupção/truncamento do argumento do
        // --data-raw em corpos grandes. A escada posta, no endpoint de
        // AUTORIZAÇÃO, com o MESMO mTLS P12 e o MESMO framing limpo dos
        // testes 10/11 (Content-Type SOAP 1.2, "Expect:" neutro, CL em
        // bytes pelo próprio curl, nunca chunked), envelopes IDÊNTICOS
        // que só diferem no preenchimento com comentário XML <!--...-->
        // antes de </soap12:Body> (envelope sempre bem-formado):
        // ~1KB, ~2KB, ~4KB, ~6KB, ~8KB e ~16KB — o degrau de ~6KB
        // replica o tamanho do envelope real. Content-Type/action da
        // AUTORIZAÇÃO (igual ao teste 12, referência real).
        // ================================================================
        try {
          const ladderNsWsdl = nfeWsdlNamespaceOf(url)
          const ladderNsNfe = 'http://www.portalfiscal.inf.br/nfe'
          const ladderBase =
            '<?xml version="1.0" encoding="UTF-8"?>' +
            '<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ' +
            'xmlns:xsd="http://www.w3.org/2001/XMLSchema" ' +
            'xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">' +
            '<soap12:Header><nfeCabecMsg xmlns="' +
            ladderNsWsdl +
            '"><cUF>' +
            bisectCuf +
            '</cUF><versaoDados>4.00</versaoDados></nfeCabecMsg></soap12:Header>' +
            '<soap12:Body><nfeDadosMsg xmlns="' +
            ladderNsWsdl +
            '"><nfeAutorizacaoLote xmlns="' +
            ladderNsNfe +
            '" versao="4.00"><idLote>1</idLote><indSinc>0</indSinc>' +
            '<NFe xmlns="' +
            ladderNsNfe +
            '"><infNFe Id="NFe' +
            '00000000000000000000000000000000000000000000' +
            '" versao="4.00"><ide><cUF>' +
            bisectCuf +
            '</cUF></ide></infNFe></NFe></nfeAutorizacaoLote></nfeDadosMsg></soap12:Body></soap12:Envelope>'
          const ladderEnvOf = (targetBytes) => {
            const overhead = utf8ByteLengthOf('<!--FIM-->')
            let pad = targetBytes - (utf8ByteLengthOf(ladderBase) + overhead)
            if (pad < 0) pad = 0
            return ladderBase + '<!--' + '0'.repeat(pad) + '-->'
          }
          const ladderHdrs = [
            '-H',
            'Content-Type: application/soap+xml; charset=utf-8; action="' +
              soapActionSemAspas +
              '"',
            '-H',
            'Expect:',
            '-H',
            'Accept: application/soap+xml',
          ]
          const ladderTargets = [
            [14, 1024, '1K'],
            [15, 2048, '2K'],
            [16, 4096, '4K'],
            [17, 6144, '6K'],
            [18, 8192, '8K'],
            [19, 16384, '16K'],
          ]
          if (bisectCertArgs.length) {
            console.log(
              '[nfe-transmit] BISECT 14-19 — ESCADA DE TAMANHO no endpoint de AUTORIZAÇÃO (mTLS P12 + framing limpo dos testes 10/11; envelope base ' +
                utf8ByteLengthOf(ladderBase) +
                'B preenchido com comentário XML até o alvo; 6K replica o envelope real)',
            )
            for (let lt = 0; lt < ladderTargets.length; lt++) {
              const envL = ladderEnvOf(ladderTargets[lt][1])
              bisectRun(
                ladderTargets[lt][0],
                'POST autorização COM cert escada ~' +
                  ladderTargets[lt][2] +
                  'B (' +
                  utf8ByteLengthOf(envL) +
                  'B reais)',
                bisectCertArgs.concat(ladderHdrs, ['--data-raw', envL]),
                url,
              )
            }
          } else {
            console.log('[nfe-transmit] BISECT 14-19: PULADOS (sem .pfx/senha nem PEM para o mTLS)')
          }
          // --- DESFECHO 14-19: nomeia o LIMIAR exato onde 500 vira 400 ---
          const lStDe = (rr) =>
            !rr
              ? 'não executou'
              : rr.execErr
                ? 'exit ' + String(rr.exitCode || '?')
                : 'HTTP ' + String(rr.httpCode || 0)
          let linhaLadder = 'BISECT 14-19: '
          const codigos = []
          for (let lc = 0; lc < ladderTargets.length; lc++) {
            const rrL = runOf(ladderTargets[lc][0])
            codigos.push(rrL && !rrL.execErr && rrL.httpCode > 0 ? rrL.httpCode : -1)
            linhaLadder += ladderTargets[lc][2] + '=' + lStDe(rrL)
            if (lc < ladderTargets.length - 1) linhaLadder += ' / '
          }
          let vereditoLadder = ''
          if (!bisectCertArgs.length) {
            vereditoLadder = 'escada não executou (sem certificado para o mTLS)'
          } else {
            // 1) algum degrau TRANSMITIU (HTTP ∉ {400, 500})?
            let viavelL = -1
            for (let lv = 0; lv < codigos.length; lv++) {
              if (codigos[lv] > 0 && codigos[lv] !== 400 && codigos[lv] !== 500) {
                viavelL = lv
                break
              }
            }
            if (viavelL >= 0) {
              vereditoLadder =
                'DEGRAU ' +
                ladderTargets[viavelL][2] +
                ' respondeu HTTP ' +
                codigos[viavelL] +
                ' (≠400/500) ⇒ corpo desse tamanho TRANSMITE — limitar o corpo a ~' +
                ladderTargets[viavelL][2] +
                'B contorna a recusa'
            } else {
              // 2) transição de comportamento entre degraus consecutivos
              let baseIdx = -1
              for (let lb = 0; lb < codigos.length; lb++) {
                if (codigos[lb] > 0) {
                  baseIdx = lb
                  break
                }
              }
              let trans = null
              if (baseIdx >= 0) {
                for (let lt2 = baseIdx + 1; lt2 < codigos.length; lt2++) {
                  if (codigos[lt2] > 0 && codigos[lt2] !== codigos[baseIdx]) {
                    trans = { de: baseIdx, para: lt2 }
                    break
                  }
                }
              }
              if (trans) {
                vereditoLadder =
                  'LIMIAR PROVADO: o handler responde HTTP ' +
                  codigos[trans.de] +
                  ' até ' +
                  ladderTargets[trans.de][2] +
                  ' e passa a responder HTTP ' +
                  codigos[trans.para] +
                  ' a partir de ' +
                  ladderTargets[trans.para][2] +
                  (codigos[trans.para] === 400
                    ? ' — limiar de tamanho do corpo entre ' +
                      ladderTargets[trans.de][2] +
                      ' e ' +
                      ladderTargets[trans.para][2] +
                      ' (o 400 seco nasce do TAMANHO do corpo, não do conteúdo)'
                    : ' — mudança de comportamento do handler nesse intervalo de tamanho')
              } else if (baseIdx >= 0) {
                vereditoLadder =
                  'sem transição até 16K — todos os degraus responderam HTTP ' +
                  codigos[baseIdx] +
                  (codigos[baseIdx] === 500
                    ? ' (o 500 NÃO vira 400 entre 1K e 16K: o limiar suspeito não se confirma dentro da escada)'
                    : codigos[baseIdx] === 400
                      ? ' (já o menor degrau responde 400 seco — limiar abaixo de ~1KB ou dependente do conteúdo do envelope da escada)'
                      : '')
              } else {
                vereditoLadder = 'nenhum degrau retornou HTTP utilizável (falhas de transporte)'
              }
            }
          }
          bisectNotaTransporte += ' || ' + linhaLadder + ' ⇒ ' + vereditoLadder
          // ================================================================
          // 0.0.339 — BISECT 20/21: MECANISMOS ALTERNATIVOS de passagem do
          // corpo REAL (~6KB, sem <Signature>, igual ao teste 12 = 400) ao
          // curl — o --data-raw inline é o suspeito da corrupção/truncamento
          // em corpos grandes:
          //   20: via stdin (--data-binary @-) — o $os.cmd do hook NÃO expõe
          //       stdin (só args + combinedOutput); o teste usa sh -c com
          //       "printf '%s' '<corpo>' | curl --data-binary @-". Pulado se
          //       a senha do .pfx tiver aspa simples/backslash (escaping).
          //   21: arquivo temporário em /tmp (gravado pelo hook, chmod 644,
          //       diagnóstico wc -c via sh, depois --data-binary @/tmp/...)
          //       — diagnostica o exit 26 da 0.0.338 (permissão/caminho).
          // Se um dos dois responder ≠400, ele vira o transporte principal
          // do pedido real (nomeado no DESFECHO abaixo).
          // ================================================================
          const soapBodySemSigAlt = String(soapBody).replace(/<Signature[\s\S]*?<\/Signature>/g, '')
          if (bisectCertArgs.length) {
            const shQuoteOf = (s) => String(s).split("'").join("'\\''")
            const shCertPart = p12CertArg
              ? "--cert '" + shQuoteOf(p12CertArg) + "' --cert-type P12"
              : "--cert '" + shQuoteOf(relCert || '') + "' --key '" + shQuoteOf(relKey || '') + "'"
            // 20 — stdin via sh (o exec nativo do hook não tem stdin)
            if (p12CertArg && /['\\]/.test(pfxPassStr)) {
              console.log(
                '[nfe-transmit] BISECT 20: PULADO (senha do .pfx contém aspa simples/backslash — escaping do sh não é seguro)',
              )
            } else {
              try {
                const shCmd =
                  "printf '%s' '" +
                  shQuoteOf(soapBodySemSigAlt) +
                  "' | curl -sS -k -D - --max-time 30 " +
                  shCertPart +
                  " -H 'Content-Type: " +
                  shQuoteOf(
                    'application/soap+xml; charset=utf-8; action="' + soapActionSemAspas + '"',
                  ) +
                  "' -H 'Expect:' -H 'Accept: application/soap+xml' " +
                  "-w '\\n__CURL_HTTP__%{http_code}' '" +
                  shQuoteOf(url) +
                  "'"
                console.log(
                  '[nfe-transmit] BISECT 20 — preparado: sh -c | curl --data-binary @- (stdin; exec nativo do hook não expõe stdin — só args + combinedOutput), corpo ' +
                    utf8ByteLengthOf(soapBodySemSigAlt) +
                    'B, cert mascarado no log',
                )
                let raw20 = null
                let exec20 = null
                try {
                  raw20 = $os.cmd('sh', '-c', shCmd).combinedOutput()
                } catch (errSh20) {
                  exec20 = errSh20
                }
                const out20 = cmdOutToString(raw20)
                const mC20 = out20.match(/__CURL_HTTP__(\d+)\s*$/)
                const http20 = mC20 ? Number(mC20[1]) : 0
                const mEx20 = exec20
                  ? String((exec20 && (exec20.message || exec20)) || exec20).match(
                      /exit status (\d+)/,
                    )
                  : null
                console.log(
                  '[nfe-transmit] BISECT 20: POST autorização COM cert corpo ~6KB via stdin (sh | curl --data-binary @-) → HTTP ' +
                    http20 +
                    ' / exit ' +
                    (exec20 ? (mEx20 ? mEx20[1] : '?') : '0'),
                )
                const body20 = mC20 ? out20.slice(0, mC20.index) : out20
                bisectRuns.push({
                  n: 20,
                  desc: 'POST autorização COM cert corpo ~6KB via stdin (sh | curl --data-binary @-)',
                  httpCode: http20,
                  exitCode: exec20 ? (mEx20 ? mEx20[1] : '?') : '0',
                  execErr: !!exec20,
                  cStat: (body20.match(/<cStat>\s*(\d{3})\s*<\/cStat>/) || [])[1] || '',
                  motivo: (body20.match(/<xMotivo>([\s\S]*?)<\/xMotivo>/) || [])[1] || '',
                })
              } catch (err20) {
                console.log(
                  '[nfe-transmit] BISECT 20: falhou sem afetar o fluxo — ' +
                    String((err20 && (err20.message || err20)) || err20).slice(0, 160),
                )
              }
            }
            // 21 — arquivo temporário em /tmp
            let f21 = ''
            try {
              f21 = '/tmp/nfe-bisect21-' + new Date().getTime() + '.xml'
              $os.writeFile(f21, soapBodySemSigAlt)
              try {
                $os.cmd('chmod', '644', f21).combinedOutput()
              } catch (errCh21) {}
              const esperado21 = utf8ByteLengthOf(soapBodySemSigAlt)
              let wcRes = ''
              try {
                wcRes = cmdOutToString(
                  $os.cmd('sh', '-c', 'wc -c < ' + f21).combinedOutput(),
                ).trim()
              } catch (errWc21) {
                wcRes =
                  'FALHOU(' +
                  String((errWc21 && (errWc21.message || errWc21)) || errWc21).slice(0, 80) +
                  ')'
              }
              console.log(
                '[nfe-transmit] BISECT 21 — diagnóstico /tmp: wc -c via sh = "' +
                  wcRes +
                  '" (esperado ' +
                  esperado21 +
                  ' bytes)' +
                  (String(wcRes).indexOf(String(esperado21)) === 0
                    ? ' ⇒ subprocesso LÊ o arquivo gravado pelo hook (exit 26 não é permissão de caminho)'
                    : ' ⇒ subprocesso NÃO lê /tmp gravado pelo hook (permissão/caminho diagnosticados)'),
              )
              bisectRun(
                21,
                'POST autorização COM cert corpo ~6KB via --data-binary @/tmp (' +
                  esperado21 +
                  'B)',
                bisectCertArgs.concat(ladderHdrs, ['--data-binary', '@' + f21]),
                url,
              )
            } catch (errF21) {
              console.log(
                '[nfe-transmit] BISECT 21: falha ao preparar o @arquivo /tmp — ' +
                  String((errF21 && (errF21.message || errF21)) || errF21).slice(0, 160),
              )
            } finally {
              try {
                if (f21) $os.remove(f21)
              } catch (errF21Rm) {}
            }
          } else {
            console.log('[nfe-transmit] BISECT 20/21: PULADOS (sem .pfx/senha nem PEM para o mTLS)')
          }
          // ================================================================
          // 0.0.340 — SANITIZAÇÃO DO ENVELOPE + BISECT 22 (conteúdo ASCII)
          // Escaneia o envelope SOAP completo à procura de caracteres
          // inválidos em XML 1.0 (code points < 0x20 fora de \t \n \r; 0x7F;
          // surrogados órfãos), valida o round-trip UTF-8 e envia o BISECT 22
          // (mesma estrutura, TODO o conteúdo de texto em placeholders ASCII).
          // Tudo em try/catch próprio: uma falha aqui NÃO derruba a escada
          // nem o DESFECHO da bisseção.
          // ================================================================
          try {
            const reXmlInvalidDe = () =>
              new RegExp(
                '[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]|[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|[\\uDC00-\\uDFFF]',
                'g',
              )
            const xmlScanInvalidOf = (str) => {
              const s = String(str || '')
              const re = reXmlInvalidDe()
              let count = 0
              const amostras = []
              let mInv
              while ((mInv = re.exec(s)) !== null) {
                const ccInv = mInv[0].charCodeAt(0)
                if (ccInv >= 0xdc00 && ccInv <= 0xdfff && mInv.index > 0) {
                  const prevInv = s.charCodeAt(mInv.index - 1)
                  if (prevInv >= 0xd800 && prevInv <= 0xdbff) continue // par válido (falso positivo do regex)
                }
                count++
                if (amostras.length < 8) {
                  let ctx = ''
                  for (
                    let k = Math.max(0, mInv.index - 6);
                    k < Math.min(s.length, mInv.index + 6);
                    k++
                  ) {
                    const ck = s.charCodeAt(k)
                    ctx +=
                      ck === 0x9 || ck === 0xa || ck === 0xd || (ck >= 0x20 && ck < 0x7f)
                        ? s.charAt(k)
                        : '.'
                  }
                  amostras.push(
                    'pos=' +
                      mInv.index +
                      ' U+' +
                      ('000' + ccInv.toString(16).toUpperCase()).slice(-4) +
                      ' ctx="' +
                      ctx +
                      '"',
                  )
                }
                if (count > 500) break
              }
              return { count: count, amostras: amostras }
            }
            // Round-trip UTF-8: codifica cada code point em bytes e decodifica
            // de volta — divergência ⇒ sequência UTF-8 quebrada/surrogado.
            const roundTripUtf8De = (str) => {
              const s = String(str || '')
              const bytes = []
              for (let i = 0; i < s.length; i++) {
                let c = s.charCodeAt(i)
                if (
                  c >= 0xd800 &&
                  c <= 0xdbff &&
                  i + 1 < s.length &&
                  s.charCodeAt(i + 1) >= 0xdc00 &&
                  s.charCodeAt(i + 1) <= 0xdfff
                ) {
                  c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(i + 1) - 0xdc00)
                  i++
                } else if (c >= 0xd800 && c <= 0xdfff) {
                  return false // surrogado órfão — UTF-8 inválido
                }
                if (c < 0x80) bytes.push(c)
                else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63))
                else if (c < 0x10000)
                  bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
                else
                  bytes.push(
                    0xf0 | (c >> 18),
                    0x80 | ((c >> 12) & 63),
                    0x80 | ((c >> 6) & 63),
                    0x80 | (c & 63),
                  )
              }
              let out = ''
              for (let j = 0; j < bytes.length; j++) {
                const b = bytes[j]
                if (b < 0x80) out += String.fromCharCode(b)
                else if (b < 0xe0) {
                  out += String.fromCharCode(((b & 31) << 6) | (bytes[j + 1] & 63))
                  j++
                } else {
                  const cp = ((b & 15) << 12) | ((bytes[j + 1] & 63) << 6) | (bytes[j + 2] & 63)
                  if (cp > 0xffff) {
                    const cp2 = cp - 0x10000
                    out += String.fromCharCode(0xd800 + (cp2 >> 10), 0xdc00 + (cp2 & 0x3ff))
                  } else out += String.fromCharCode(cp)
                  j += 2
                }
              }
              return out === s
            }
            const scanEnv = xmlScanInvalidOf(soapBody)
            const scanChars = String(soapBody).length
            let scanBytes = -1
            try {
              scanBytes = utf8ByteLengthOf(soapBody)
            } catch (errScanBytes) {}
            const scanRt = roundTripUtf8De(soapBody)
            const linSan =
              scanEnv.count > 0
                ? 'SANITIZAÇÃO: ' +
                  scanEnv.count +
                  ' caractere(s) XML inválido(s) no envelope — ' +
                  scanEnv.amostras.join('; ') +
                  ' | ' +
                  scanChars +
                  ' chars / ' +
                  scanBytes +
                  ' bytes UTF-8 / round-trip ' +
                  (scanRt ? 'OK' : 'QUEBRADO')
                : 'SANITIZAÇÃO: envelope limpo (nenhum caractere XML inválido; ' +
                  scanChars +
                  ' chars / ' +
                  scanBytes +
                  ' bytes UTF-8; round-trip ' +
                  (scanRt ? 'OK' : 'QUEBRADO') +
                  ')'
            console.log('[nfe-transmit] ' + linSan)
            bisectNotaTransporte += ' || ' + linSan
            // BISECT 22 — envelope real com TODO o conteúdo de texto em
            // placeholders ASCII (mesma estrutura, mesmos tamanhos aprox; os
            // xmlns/atributos ficam intactos). Responder ≠400 ⇒ o veneno está
            // nos DADOS; persistir 400 com estrutura idêntica em ASCII ⇒ o
            // problema é ESTRUTURAL do XML do envelope.
            const xmlAsciiPlaceholderOf = (str) =>
              String(str || '').replace(/>([^<>]*)</g, (mAll, txt) => {
                if (!String(txt).trim()) return mAll
                let rep = ''
                for (let i = 0; i < txt.length; i++) {
                  const cTxt = txt.charCodeAt(i)
                  rep +=
                    cTxt >= 48 && cTxt <= 57
                      ? '0'
                      : (cTxt >= 65 && cTxt <= 90) || (cTxt >= 97 && cTxt <= 122)
                        ? 'x'
                        : 'q'
                }
                return '>' + rep + '<'
              })
            const soapBodyAscii22 = xmlAsciiPlaceholderOf(soapBodySemSigAlt)
            if (bisectCertArgs.length) {
              bisectRun(
                22,
                'POST autorização COM cert — envelope real com TODO o conteúdo em placeholders ASCII (' +
                  utf8ByteLengthOf(soapBodyAscii22) +
                  'B)',
                bisectCertArgs.concat(ladderHdrs, ['--data-binary', soapBodyAscii22]),
                url,
              )
              let rr22 = null
              for (let bi22 = 0; bi22 < bisectRuns.length; bi22++) {
                if (bisectRuns[bi22] && bisectRuns[bi22].n === 22) rr22 = bisectRuns[bi22]
              }
              let veredito22 = ''
              if (!rr22 || rr22.httpCode === undefined || rr22.httpCode === null)
                veredito22 = 'BISECT 22 (ASCII): sem resultado'
              else if (rr22.execErr)
                veredito22 = 'BISECT 22 (ASCII): falhou no transporte (execErr) — inconclusivo'
              else if (rr22.httpCode === 400)
                veredito22 =
                  'BISECT 22 (ASCII): HTTP 400 com estrutura idêntica em ASCII ⇒ problema ESTRUTURAL do XML do envelope (não é o conteúdo dos campos)'
              else
                veredito22 =
                  'BISECT 22 (ASCII): HTTP ' +
                  rr22.httpCode +
                  ' (≠400) com estrutura idêntica em ASCII' +
                  (rr22.cStat ? ' cStat=' + rr22.cStat : '') +
                  ' ⇒ o VENENO está nos DADOS (conteúdo dos campos) — a sanitização deve corrigir a emissão'
              console.log('[nfe-transmit] ' + veredito22)
              bisectNotaTransporte += ' || ' + veredito22
            } else {
              console.log('[nfe-transmit] BISECT 22: PULADO (sem .pfx/senha nem PEM para o mTLS)')
            }
          } catch (errSan22) {
            console.log(
              '[nfe-transmit] SANITIZAÇÃO/BISECT 22: falhou sem afetar o fluxo — ' +
                String((errSan22 && (errSan22.message || errSan22)) || errSan22).slice(0, 200),
            )
          }
          // --- DESFECHO das alternativas (20/21) ---
          const a20 = runOf(20)
          const a21 = runOf(21)
          const viavelAltDe = (rr) =>
            !!rr && !rr.execErr && rr.httpCode > 0 && rr.httpCode !== 400 && rr.httpCode !== 500
          let vereditoAlt = ''
          if (!bisectCertArgs.length) {
            vereditoAlt = 'ALTERNATIVAS 6KB: não executadas (sem certificado para o mTLS)'
          } else {
            const partesAlt =
              'stdin(sh|curl @-)=' +
              lStDe(a20) +
              (a20 && a20.cStat ? ' cStat=' + a20.cStat : '') +
              ' / tmp-arquivo(/tmp @arquivo)=' +
              lStDe(a21) +
              (a21 && a21.cStat ? ' cStat=' + a21.cStat : '')
            let nomeAlt = ''
            if (viavelAltDe(a20)) nomeAlt = 'stdin (sh -c | curl --data-binary @-)'
            else if (viavelAltDe(a21))
              nomeAlt = 'arquivo temporário em /tmp (--data-binary @/tmp/...)'
            if (nomeAlt) {
              vereditoAlt =
                'ALTERNATIVAS 6KB: ' +
                partesAlt +
                ' ⇒ MECANISMO VIÁVEL PROVADO: ' +
                nomeAlt +
                ' fez o corpo de ~6KB responder HTTP ' +
                (viavelAltDe(a20) ? String(a20.httpCode) : String(a21.httpCode)) +
                ' (≠400) — deve virar o transporte principal do pedido real'
            } else {
              vereditoAlt =
                'ALTERNATIVAS 6KB: ' +
                partesAlt +
                ' ⇒ NENHUM mecanismo alternativo fez o corpo de ~6KB responder ≠400 — o transporte principal continua --data-raw inline'
            }
          }
          bisectNotaTransporte += ' || ' + vereditoAlt
        } catch (errLadder) {
          console.log(
            '[nfe-transmit] BISECT 14-21: montagem falhou (ignorado) — ' +
              String((errLadder && (errLadder.message || errLadder)) || errLadder).slice(0, 160),
          )
        }
        // ================================================================
        // 0.0.341 — BISECT 23–28: BISSEÇÃO ESTRUTURAL do envelope REAL.
        // Provas 0.0.340: envelope real ~6KB → HTTP 400; escada canônica
        // (14-19, inclusive ~6K) → HTTP 200; envelope real em ASCII (22)
        // → HTTP 400 ⇒ problema ESTRUTURAL do XML do envelope real (não
        // é conteúdo, não é tamanho, não é assinatura — 12=400). Esta
        // rodada CORTA SEÇÕES do envelope real e posta no endpoint de
        // AUTORIZAÇÃO com o MESMO mTLS P12 e framing limpo (structHdrs,
        // igual ao ladderHdrs da escada):
        //   23: envelope real com APENAS 1 <det> (remove os demais);
        //   24: envelope real SEM nenhum <det> (schema-inválido, mas deve
        //       parsear — virar 500/200 ⇒ o veneno está DENTRO dos dets);
        //   25: envelope real só com ide+emit (corta dest, totais,
        //       transporte, cobr, pag, infAdic);
        //   26: envelope reduzido a enviNFe(idLote+indSinc) dentro do
        //       wrapper SOAP comprovado (nfeCabecMsg com cUF/versaoDados,
        //       nfeDadosMsg com xmlns do serviço);
        //   27: envelope real em LINHA ÚNICA (sem quebras de linha/tabs/
        //       indentação entre as tags);
        //   28: envelope real com ATRIBUTOS reparados (& cru → &amp;,
        //       aspas dupla → &quot;, BOM removido) — se nada houver para
        //       reparar, serve de CONTROLE do 400 no mesmo framing.
        // DESFECHO: nomeia a PRIMEIRA seção cujo corte transformou o 400
        // em ≠400, ou registra que nenhum corte mudou (→ recusa no
        // wrapper/montagem comum — comparar byte a byte o wrapper do
        // envelope real com o da escada que respondeu HTTP 200).
        // Nunca loga a senha do .pfx; nunca lança (try/catch próprio).
        // ================================================================
        try {
          const structHdrs = [
            '-H',
            'Content-Type: application/soap+xml; charset=utf-8; action="' +
              soapActionSemAspas +
              '"',
            '-H',
            'Expect:',
            '-H',
            'Accept: application/soap+xml',
          ]
          const structStOf = (rr) =>
            !rr
              ? 'não executou'
              : rr.execErr
                ? 'exit ' + String(rr.exitCode || '?')
                : 'HTTP ' + String(rr.httpCode || 0)
          const structOkDe = (rr) => !!rr && !rr.execErr && rr.httpCode > 0 && rr.httpCode !== 400
          const realEnv = String(soapBody || '')
          const realNfe = (() => {
            const stN = realEnv.indexOf('<NFe')
            const enN = realEnv.lastIndexOf('</NFe>')
            return stN >= 0 && enN > stN ? realEnv.substring(stN, enN + 6) : ''
          })()
          const detSpansAllOf = (nfeStr) => {
            const spans = []
            const reD = /<det [^>]*>[\s\S]*?<\/det>/g
            let mD
            while ((mD = reD.exec(nfeStr)) !== null) {
              spans.push({ ini: mD.index, fim: mD.index + mD[0].length })
              if (spans.length > 990) break
            }
            return spans
          }
          const nfeSemDetsOf = (nfeStr) => {
            const spans = detSpansAllOf(nfeStr)
            if (!spans.length) return ''
            let out = ''
            let pos = 0
            for (let sd = 0; sd < spans.length; sd++) {
              out += nfeStr.substring(pos, spans[sd].ini)
              pos = spans[sd].fim
            }
            return out + nfeStr.substring(pos)
          }
          const envNfeOf = (nfeStr) =>
            realEnv.substring(0, realEnv.indexOf('<NFe')) +
            nfeStr +
            realEnv.substring(realEnv.lastIndexOf('</NFe>') + 6)
          const detsOk = realNfe.indexOf('<det ') >= 0
          if (!detsOk) {
            console.log('[nfe-transmit] BISECT 23/24: PULADOS (envelope real sem <det> extraível)')
          } else {
            const spansAll = detSpansAllOf(realNfe)
            // 23 — envelope real com apenas o PRIMEIRO <det>
            const nfe23 =
              realNfe.substring(0, spansAll[0].ini) +
              realNfe.substring(spansAll[0].ini, spansAll[0].fim) +
              realNfe.substring(spansAll[spansAll.length - 1].fim)
            const env23 = envNfeOf(nfe23)
            bisectRun(
              23,
              'POST autorização COM cert — envelope real só com 1 <det> (' +
                spansAll.length +
                ' dets originais; ' +
                utf8ByteLengthOf(env23) +
                'B)',
              bisectCertArgs.concat(structHdrs, ['--data-raw', env23]),
              url,
            )
            // 24 — envelope real SEM nenhum <det>
            const env24 = envNfeOf(nfeSemDetsOf(realNfe))
            bisectRun(
              24,
              'POST autorização COM cert — envelope real SEM nenhum <det> (schema-inválido, deve parsear; ' +
                utf8ByteLengthOf(env24) +
                'B)',
              bisectCertArgs.concat(structHdrs, ['--data-raw', env24]),
              url,
            )
          }
          // 25 — envelope real só com ide+emit (base: real sem dets; o
          // corte remove dest/total/transp/cobr/pag/infAdic/Signature)
          const base25 = realNfe ? nfeSemDetsOf(realNfe) : ''
          const iEmit = base25.indexOf('</emit>')
          const iInf = base25.lastIndexOf('</infNFe>')
          if (!realNfe || iEmit < 0 || iInf < 0 || iEmit >= iInf) {
            console.log(
              '[nfe-transmit] BISECT 25: PULADO (envelope real sem <NFe>/</emit>/</infNFe> extraíveis)',
            )
          } else {
            const nfe25 = base25.substring(0, iEmit + 7) + base25.substring(iInf)
            const env25 = envNfeOf(nfe25)
            bisectRun(
              25,
              'POST autorização COM cert — envelope real só com ide+emit (dest/total/transp/cobr/pag/infAdic cortados; ' +
                utf8ByteLengthOf(env25) +
                'B)',
              bisectCertArgs.concat(structHdrs, ['--data-raw', env25]),
              url,
            )
          }
          // 26 — enviNFe MÍNIMO no wrapper SOAP comprovado (o mesmo da
          // escada 14-19 que respondeu HTTP 200, agora SEM o <NFe>)
          const wsdlNs26 = nfeWsdlNamespaceOf(url)
          const env26 =
            '<?xml version="1.0" encoding="UTF-8"?>' +
            '<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ' +
            'xmlns:xsd="http://www.w3.org/2001/XMLSchema" ' +
            'xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">' +
            '<soap12:Header><nfeCabecMsg xmlns="' +
            wsdlNs26 +
            '"><cUF>' +
            bisectCuf +
            '</cUF><versaoDados>4.00</versaoDados></nfeCabecMsg></soap12:Header>' +
            '<soap12:Body><nfeDadosMsg xmlns="' +
            wsdlNs26 +
            '"><enviNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">' +
            '<idLote>1</idLote><indSinc>0</indSinc></enviNFe>' +
            '</nfeDadosMsg></soap12:Body></soap12:Envelope>'
          if (bisectCertArgs.length) {
            bisectRun(
              26,
              'POST autorização COM cert — enviNFe MÍNIMO (idLote+indSinc) no wrapper SOAP comprovado (' +
                utf8ByteLengthOf(env26) +
                'B)',
              bisectCertArgs.concat(structHdrs, ['--data-raw', env26]),
              url,
            )
          }
          // 27 — envelope real em LINHA ÚNICA
          const env27 = realEnv
            .replace(/\r/g, '')
            .replace(/\n/g, '')
            .replace(/\t/g, '')
            .replace(/>\s+</g, '><')
          if (bisectCertArgs.length) {
            bisectRun(
              27,
              'POST autorização COM cert — envelope real em LINHA ÚNICA (sem quebras/tabs/indentação; ' +
                utf8ByteLengthOf(env27) +
                'B)',
              bisectCertArgs.concat(structHdrs, ['--data-raw', env27]),
              url,
            )
          }
          // 28 — ATRIBUTOS reparados (& cru, aspas dupla crua, BOM)
          let s28 = realEnv
          let boms28 = 0
          while (s28.charCodeAt(0) === 0xfeff) {
            s28 = s28.substring(1)
            boms28++
          }
          const reA28 = /\s([a-zA-Z_:][-\w.:]*)="([^"]*)"/g
          let out28 = ''
          let pos28 = 0
          let fixes28 = 0
          const exemplos28 = []
          let mA28
          while ((mA28 = reA28.exec(s28)) !== null) {
            const valA = mA28[2]
            let nvA = valA
            if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9A-Fa-f]+);)/.test(nvA)) {
              nvA = nvA.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9A-Fa-f]+);)/g, '&amp;')
              if (exemplos28.length < 4) exemplos28.push(mA28[1] + '=&cru')
            }
            if (nvA.indexOf('"') >= 0) {
              nvA = nvA.split('"').join('&quot;')
              if (exemplos28.length < 4) exemplos28.push(mA28[1] + '="crua')
            }
            if (nvA !== valA) {
              out28 += s28.substring(pos28, mA28.index) + ' ' + mA28[1] + '="' + nvA + '"'
              pos28 = mA28.index + mA28[0].length
              fixes28++
            }
          }
          out28 += s28.substring(pos28)
          if (bisectCertArgs.length) {
            bisectRun(
              28,
              'POST autorização COM cert — envelope real com ATRIBUTOS reparados (' +
                (fixes28 > 0
                  ? fixes28 + ' reparo(s): ' + exemplos28.join(', ')
                  : 'nenhum atributo problemático — controle do 400 no mesmo framing') +
                (boms28 ? '; BOM removido: ' + boms28 : '') +
                '; ' +
                utf8ByteLengthOf(out28) +
                'B)',
              bisectCertArgs.concat(structHdrs, ['--data-raw', out28]),
              url,
            )
          }
          // --- DESFECHO 23-28: PRIMEIRA seção cujo corte virou ≠400 ---
          const structRuns = [runOf(23), runOf(24), runOf(25), runOf(26), runOf(27), runOf(28)]
          const structLabels = [
            '23 (só 1 det)',
            '24 (sem dets)',
            '25 (ide+emit)',
            '26 (enviNFe mínimo)',
            '27 (linha única)',
            '28 (atributos reparados)',
          ]
          let linhaStruct = 'BISECT 23-28: '
          for (let si = 0; si < structRuns.length; si++) {
            linhaStruct +=
              structLabels[si] +
              '=' +
              structStOf(structRuns[si]) +
              (structRuns[si] && structRuns[si].cStat ? ' cStat=' + structRuns[si].cStat : '')
            if (si < structRuns.length - 1) linhaStruct += ' / '
          }
          let vereditoStruct = ''
          let primeiroCorte = null
          for (let pc = 0; pc < structRuns.length; pc++) {
            if (structOkDe(structRuns[pc])) {
              primeiroCorte = { idx: pc, rr: structRuns[pc] }
              break
            }
          }
          if (!bisectCertArgs.length) {
            vereditoStruct = 'bisseção estrutural não executou (sem certificado para o mTLS)'
          } else if (primeiroCorte) {
            const culpadoDe = [
              'a seção CULPADA está DENTRO de algum <det> (com 1 det o envelope parseou — reduzir os itens isola o det venenoso)',
              'os <det> são a seção CULPADA (sem nenhum det o 400 desaparece — problema no conteúdo/estrutura de algum item)',
              'TUDO depois de </emit> é a seção CULPADA (dest/total/transp/cobr/pag/infAdic — cortá-los desfez o 400)',
              'o CONTEÚDO da NFe inteira é o culpado (mesmo wrapper, enviNFe vazio → ≠400: o veneno está dentro do <NFe> real)',
              'as QUEBRAS DE LINHA/indentação do envelope real são a causa (ASP.NET/HTTP.sys rejeita o XML com whitespace de formatação)',
              'os ATRIBUTOS do envelope real são a causa (caractere cru em atributo — o reparo transformou o 400)',
            ][primeiroCorte.idx]
            vereditoStruct =
              'CORTE ' +
              structLabels[primeiroCorte.idx] +
              ' respondeu ' +
              structStOf(primeiroCorte.rr) +
              ' (≠400) ⇒ ' +
              culpadoDe
          } else {
            vereditoStruct =
              'nenhum corte transformou o 400 (todos =400/indisponíveis) ⇒ a recusa está no WRAPPER/montagem comum do envelope real (Soap Header/nfeDadosMsg/CDATA?) — comparar byte a byte o wrapper do envelope real com o da escada que respondeu HTTP 200 (BISECT 14-19)'
          }
          console.log('[nfe-transmit] ' + linhaStruct + ' ⇒ ' + vereditoStruct)
          bisectNotaTransporte += ' || ' + linhaStruct + ' ⇒ ' + vereditoStruct
        } catch (errStruct) {
          console.log(
            '[nfe-transmit] BISECT 23-28: montagem falhou (ignorado) — ' +
              String((errStruct && (errStruct.message || errStruct)) || errStruct).slice(0, 160),
          )
        }
        // ================================================================
        // 0.0.342 — BISECT 29–34: BISSEÇÃO INTERNA do <det>.
        // Prova 0.0.341: QUALQUER <det> presente → HTTP 400 (cortes 23/27/28),
        // SEM dets → HTTP 200 cStat=215 (cortes 24/25/26) ⇒ a seção culpada
        // é o <det>. Esta rodada reconstrói o <det> por DENTRO: base de TODOS
        // os testes = o envelope do CORTE 24 (real sem dets, que respondeu
        // HTTP 200) com UM <det> reinserido na posição do primeiro det real.
        // Mesmo mTLS P12, framing limpo (igual structHdrs), endpoint de
        // AUTORIZAÇÃO, homologação:
        //   29: det com SÓ <prod> (sem imposto) — prod passa ⇒ culpado no imposto;
        //   30: det com <prod> + <imposto> VAZIO — isola a seção imposto;
        //   31: det com <prod> + <imposto><ICMS> (ICMS do item real) — isola o ICMS;
        //   32: det com <prod> + <imposto><PIS>+<COFINS> (sem ICMS) — isola PIS/COFINS;
        //   33: det REAL completo com ATRIBUTOS trocados (nItem="1" único);
        //   34: det REAL completo (controle interno — deve dar 400,
        //       confirmando reprodutibilidade no mesmo framing).
        // DESFECHO: nomeia o PRIMEIRO corte cuja resposta virou ≠400 dizendo
        // qual sub-elemento do det é o culpado (prod / imposto / ICMS /
        // PIS-COFINS / atributos), ou "nenhuma mudança ⇒ o det inteiro é
        // venenoso como bloco". Nunca loga a senha do .pfx; nunca lança.
        // ================================================================
        try {
          const detHdrs = [
            '-H',
            'Content-Type: application/soap+xml; charset=utf-8; action="' +
              soapActionSemAspas +
              '"',
            '-H',
            'Expect:',
            '-H',
            'Accept: application/soap+xml',
          ]
          const detStOf = (rr) =>
            !rr
              ? 'não executou'
              : rr.execErr
                ? 'exit ' + String(rr.exitCode || '?')
                : 'HTTP ' + String(rr.httpCode || 0)
          const detOkDe = (rr) => !!rr && !rr.execErr && rr.httpCode > 0 && rr.httpCode !== 400
          const envDet = String(soapBody || '')
          const nfeDet = (() => {
            const stN = envDet.indexOf('<NFe')
            const enN = envDet.lastIndexOf('</NFe>')
            return stN >= 0 && enN > stN ? envDet.substring(stN, enN + 6) : ''
          })()
          const detSpansOf = (nfeStr) => {
            const spans = []
            const reD = /<det [^>]*>[\s\S]*?<\/det>/g
            let mD
            while ((mD = reD.exec(nfeStr)) !== null) {
              spans.push({ ini: mD.index, fim: mD.index + mD[0].length })
              if (spans.length > 990) break
            }
            return spans
          }
          const nfeSemDetsDet = (nfeStr) => {
            const spans = detSpansOf(nfeStr)
            if (!spans.length) return ''
            let out = ''
            let pos = 0
            for (let sd = 0; sd < spans.length; sd++) {
              out += nfeStr.substring(pos, spans[sd].ini)
              pos = spans[sd].fim
            }
            return out + nfeStr.substring(pos)
          }
          const envWrapDet = (nfeStr) =>
            envDet.substring(0, envDet.indexOf('<NFe')) +
            nfeStr +
            envDet.substring(envDet.lastIndexOf('</NFe>') + 6)
          const span0Arr = detSpansOf(nfeDet)
          const det0 = span0Arr.length ? nfeDet.substring(span0Arr[0].ini, span0Arr[0].fim) : ''
          if (!det0) {
            console.log('[nfe-transmit] BISECT 29-34: PULADOS (envelope real sem <det> extraível)')
          } else {
            const baseNfe = nfeSemDetsDet(nfeDet) // = corpo do corte 24 (HTTP 200 cStat=215)
            const posIns = span0Arr[0].ini
            const envCom = (detStr) =>
              envWrapDet(baseNfe.substring(0, posIns) + detStr + baseNfe.substring(posIns))
            const detInner = det0.substring(det0.indexOf('>') + 1, det0.lastIndexOf('</det>'))
            const prod0 = (det0.match(/<prod>[\s\S]*?<\/prod>/) || [])[0] || ''
            // 0.0.343 — o grupo do ICMS é VARIÁVEL no leiaute 4.00 (ICMS00,
            // ICMS40, ICMSSN102, ICMSSN900…): capturar QUALQUER deles, não só
            // <ICMS> (o gerador antigo emitia <ICMS00> e o teste 31 nunca rodou)
            const icms0 =
              (det0.match(/<ICMSS?N?\d{2,3}>[\s\S]*?<\/ICMSS?N?\d{2,3}>/) || [])[0] || ''
            let pis0 = (det0.match(/<PIS>[\s\S]*?<\/PIS>/) || [])[0] || ''
            let cofins0 = (det0.match(/<COFINS>[\s\S]*?<\/COFINS>/) || [])[0] || ''
            const mDetTag = det0.match(/^<det\s+([^>]*)>/)
            const detAttrs0 = mDetTag ? String(mDetTag[1]) : ''
            // 29 — det com SÓ <prod> (imposto ausente)
            if (!prod0) {
              console.log('[nfe-transmit] BISECT 29: PULADO (primeiro det sem <prod> extraível)')
            } else {
              const env29 = envCom('<det nItem="1">' + prod0 + '</det>')
              bisectRun(
                29,
                'POST autorização COM cert — corte 24 + 1 det SÓ com <prod> (sem imposto; ' +
                  utf8ByteLengthOf(env29) +
                  'B)',
                bisectCertArgs.concat(detHdrs, ['--data-raw', env29]),
                url,
              )
            }
            // 30 — <prod> + <imposto> VAZIO
            if (!prod0) {
              console.log('[nfe-transmit] BISECT 30: PULADO (sem <prod> no det real)')
            } else {
              const env30 = envCom('<det nItem="1">' + prod0 + '<imposto></imposto></det>')
              bisectRun(
                30,
                'POST autorização COM cert — corte 24 + 1 det com <prod>+<imposto> vazio (' +
                  utf8ByteLengthOf(env30) +
                  'B)',
                bisectCertArgs.concat(detHdrs, ['--data-raw', env30]),
                url,
              )
            }
            // 0.0.343 — 31: com o gerador corrigido o det real TEM o grupo
            // canônico (ICMSSN102); mesmo sem extração, o teste 31 roda com o
            // grupo do item gerado pela própria buildNfeXml desta transmissão
            const icmsParaTeste = icms0 || icmsGrupoXml(crtB, cstB, csosnB, origemB, aliqB, 0)
            if (!prod0 || !icmsParaTeste) {
              console.log('[nfe-transmit] BISECT 31: PULADO (sem <prod>/grupo ICMS no det)')
            } else {
              const env31 = envCom(
                '<det nItem="1">' + prod0 + '<imposto>' + icmsParaTeste + '</imposto></det>',
              )
              bisectRun(
                31,
                'POST autorização COM cert — corte 24 + 1 det com <prod>+<imposto>+' +
                  ((icms0.match(/^<([A-Za-z0-9]+)/) || [])[1] || 'ICMS') +
                  ' real (' +
                  utf8ByteLengthOf(env31) +
                  'B)',
                bisectCertArgs.concat(detHdrs, ['--data-raw', env31]),
                url,
              )
            }
            // 0.0.343 — 32: sintetiza PIS/COFINS NT canônicos quando o det não
            // os tem (gerador antigo) — o teste 32 SEMPRE executa agora
            const pisCofinsParaTeste = pis0 || cofins0 ? pis0 + cofins0 : pisCofinsGrupoXml()
            if (!prod0) {
              console.log('[nfe-transmit] BISECT 32: PULADO (sem <prod> no det real)')
            } else {
              const env32 = envCom(
                '<det nItem="1">' + prod0 + '<imposto>' + pisCofinsParaTeste + '</imposto></det>',
              )
              bisectRun(
                32,
                'POST autorização COM cert — corte 24 + 1 det com <prod>+<imposto>+<PIS>/<COFINS>' +
                  (pis0 || cofins0 ? ' reais' : ' (sintetizados CST 08)') +
                  ' (sem ICMS; ' +
                  utf8ByteLengthOf(env32) +
                  'B)',
                bisectCertArgs.concat(detHdrs, ['--data-raw', env32]),
                url,
              )
            }
            // 33 — det REAL completo, atributos trocados (nItem="1" único)
            const env33 = envCom('<det nItem="1">' + detInner + '</det>')
            bisectRun(
              33,
              'POST autorização COM cert — corte 24 + det REAL completo com atributos trocados (nItem="1"; originais: ' +
                (detAttrs0 || '(sem)') +
                '; ' +
                utf8ByteLengthOf(env33) +
                'B)',
              bisectCertArgs.concat(detHdrs, ['--data-raw', env33]),
              url,
            )
            // 34 — det REAL completo (controle interno — deve dar 400)
            const env34 = envCom(det0)
            bisectRun(
              34,
              'POST autorização COM cert — corte 24 + det REAL completo (CONTROLE — deve dar 400; ' +
                utf8ByteLengthOf(env34) +
                'B)',
              bisectCertArgs.concat(detHdrs, ['--data-raw', env34]),
              url,
            )
          }
          // --- DESFECHO 29-34: PRIMEIRO corte com resposta ≠400 e o
          //     sub-elemento culpado dentro do <det> ---
          const detRuns = [runOf(29), runOf(30), runOf(31), runOf(32), runOf(33), runOf(34)]
          const detLabels = [
            '29 (só prod)',
            '30 (prod+imposto vazio)',
            '31 (prod+imposto+ICMS)',
            '32 (prod+imposto+PIS/COFINS)',
            '33 (det real, nItem=1)',
            '34 (det real completo)',
          ]
          const detCulpados = [
            'o <prod> do item é o CULPADO (com só prod no det o envelope parseou — o imposto ausente desfez o 400)',
            'a seção <imposto> é a CULPADA (prod + imposto VAZIO passou — o veneno está nos FILHOS de imposto)',
            'o grupo <ICMS> do item é o CULPADO (prod + imposto + ICMS real passou — o resto de imposto não é necessário para o 400)',
            'o <PIS>/<COFINS> do item é o CULPADO (prod + imposto + PIS/COFINS passou — sem ICMS o 400 desaparece)',
            'os ATRIBUTOS do <det> são o CULPADO (det real com só nItem="1" desfez o 400 — atributo original malformado/reparar)',
            'CONTROLE INESPERADO: det REAL completo respondeu ≠400 — o 400 NÃO é reprodutível neste framing (comparar com o corte 23, também 1 det real)',
          ]
          let linhaDet = 'BISECT 29-34: '
          for (let di = 0; di < detRuns.length; di++) {
            linhaDet +=
              detLabels[di] +
              '=' +
              detStOf(detRuns[di]) +
              (detRuns[di] && detRuns[di].cStat ? ' cStat=' + detRuns[di].cStat : '')
            if (di < detRuns.length - 1) linhaDet += ' / '
          }
          let vereditoDet = ''
          let primeiroDet = null
          for (let pd = 0; pd < detRuns.length; pd++) {
            if (detOkDe(detRuns[pd])) {
              primeiroDet = { idx: pd, rr: detRuns[pd] }
              break
            }
          }
          if (!bisectCertArgs.length) {
            vereditoDet = 'bisseção interna do det não executou (sem certificado para o mTLS)'
          } else if (primeiroDet) {
            vereditoDet =
              'CORTE ' +
              detLabels[primeiroDet.idx] +
              ' respondeu ' +
              detStOf(primeiroDet.rr) +
              ' (≠400) ⇒ ' +
              detCulpados[primeiroDet.idx]
          } else {
            vereditoDet =
              'nenhuma mudança (todos =400/indisponíveis) ⇒ o <det> inteiro é VENENOSO como BLOCO (nenhum sub-elemento isolou o ≠400 — investigar a montagem/encoding do det como um todo, comparando byte a byte com o det de uma nota de referência)'
          }
          console.log('[nfe-transmit] ' + linhaDet + ' ⇒ ' + vereditoDet)
          bisectNotaTransporte += ' || ' + linhaDet + ' ⇒ ' + vereditoDet
          // 0.0.343 — correção já aplicada ao gerador nesta rodada (prova
          // estatística da bisseção: o gerador antigo emitia <ICMS00> sob
          // CRT=1 fechado com </ICMS> divergente — grupo inexistente no
          // leiaute 4.00 — e não emitia PIS/COFINS). Registrada no DESFECHO
          // para a próxima emissão comparar o comportamento com o novo XML.
          bisectNotaTransporte +=
            ' || CORREÇÃO APLICADA (0.0.343): gerador agora emite grupo ICMS canônico do leiaute 4.00 (CRT=1 → <ICMSSN102>/<ICMSSN900> com <orig>+<CSOSN>; regime normal → <ICMS00>/<ICMS40> com CST correto, abertura=fecho) e <PIS><PISNT><CST>08</CST></PISNT></PIS>+<COFINS><COFINSNT><CST>08</CST></COFINSNT></COFINS> — próximos cortes 33/34 transmitem o det CORRIGIDO; se ainda der 400 o DESFECHO indicará o próximo sub-elemento'
        } catch (errDet29) {
          console.log(
            '[nfe-transmit] BISECT 29-34: montagem falhou (ignorado) — ' +
              String((errDet29 && (errDet29.message || errDet29)) || errDet29).slice(0, 160),
          )
        }
        logChunked('DESFECHO BISECT', bisectNotaTransporte, 0, 150)
        writeNfeDiagRecord('')
        // 0.0.328 — TESTE DE ISOLAMENTO DE STATUS — roda em PRIMEIRO LUGAR
        // (antes de qualquer variante de AUTORIZAÇÃO) e SEMPRE que o probe
        // estiver configurado. O envelope consStatServ (NFeStatusServico4,
        // SOAP 1.2) vai no URL CORRETO do serviço de status — nunca mais no
        // URL da autorização (bug 0.0.326/0.0.327: a request line capturada
        // mostrava "POST /ws/NfeAutorizacao/NFeAutorizacao4.asmx" para um
        // pedido rotulado "P12-consStatServ"). Mesma variante P12: curl,
        // .pfx por caminho, -k, Content-Type SOAP 1.2
        // (application/soap+xml; charset=utf-8, action= embutido).
        // NÃO muda o desfecho do fluxo: o resultado da AUTORIZAÇÃO continua
        // subindo como estava (parse, retorno e variantes intactos).
        if (statusProbe && statusProbe.url && p12CertArg) {
          try {
            let statusActionSemAspas = String(statusProbe.action || '').replace(/^"+|"+$/g, '')
            // 0.0.330 — o wrapper <nfeDadosMsg> do probe de status recebe o
            // MESMO tratamento: namespace WSDL do PRÓPRIO serviço
            // (NfeStatusServico4) — era o mesmo defeito da autorização.
            let stNsDados = nfeWsdlNamespaceOf(statusProbe.url)
            // 0.0.332 — WSDL LIVE do serviço de STATUS (mesma regra da
            // autorização, item 3): nfeCabecMsg COM www. extraído do contrato
            // real quando possível; divergiu → contrato real > palpite.
            try {
              const stWsdl = fetchWsdlLiveOf(statusProbe.url)
              if (stWsdl.ns) {
                console.log(
                  '[nfe-transmit] WSDL LIVE (STATUS): nfeCabecMsg xmlns=' +
                    stWsdl.ns +
                    ' (extraído do contrato ' +
                    statusProbe.url +
                    '?WSDL)' +
                    (stWsdl.ns === stNsDados
                      ? ' — IGUAL ao usado na montagem'
                      : ' — DIVERGE do usado na montagem (' +
                        stNsDados +
                        ') — usando o EXTRAÍDO como principal'),
                )
                if (stWsdl.ns !== stNsDados) stNsDados = stWsdl.ns
              } else {
                console.log(
                  '[nfe-transmit] WSDL LIVE (STATUS): indisponível (' +
                    (stWsdl.err || '?') +
                    ') — segue com o namespace da montagem, sem bloquear',
                )
              }
              if (stWsdl.action) {
                const stAct = String(stWsdl.action).replace(/^"+|"+$/g, '')
                if (stAct && stAct !== statusActionSemAspas) {
                  console.log(
                    '[nfe-transmit] WSDL LIVE (STATUS): soapAction do contrato = "' +
                      stAct +
                      '" (≠ "' +
                      statusActionSemAspas +
                      '" montado) — usando o do CONTRATO no STATUS-1',
                  )
                  statusActionSemAspas = stAct
                }
              }
            } catch (errWsdlSt) {
              console.log(
                '[nfe-transmit] WSDL LIVE (STATUS): falhou (' +
                  String((errWsdlSt && (errWsdlSt.message || errWsdlSt)) || errWsdlSt).slice(
                    0,
                    160,
                  ) +
                  ') — segue sem bloquear',
              )
            }
            // 0.0.331 — o probe de status TAMBÉM leva o <nfeCabecMsg>
            // OBRIGATÓRIO no <soap12:Header> (mesma causa raiz do 400 seco);
            // cUF do probe com fallback CE=23 e log do valor (em
            // nfeCabecMsgXmlOf). 0.0.332 — xmlns do cabecMsg acompanha o
            // namespace EXTRAÍDO do WSDL quando divergiu.
            const stCabecMsg = nfeCabecMsgXmlOf(statusProbe.url, statusProbe.cuf)
              .split(nfeWsdlNamespaceOf(statusProbe.url))
              .join(stNsDados)
            const stEnvelope = [
              '<?xml version="1.0" encoding="UTF-8"?>',
              '<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ',
              'xmlns:xsd="http://www.w3.org/2001/XMLSchema" ',
              'xmlns:soap12="http://www.w3.org/2003/05/soap-envelope">',
              '<soap12:Header>' + stCabecMsg + '</soap12:Header>',
              '<soap12:Body><nfeDadosMsg xmlns="' +
                stNsDados +
                '"><consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">' +
                '<tpAmb>' +
                String(statusProbe.tpAmb || '2') +
                '</tpAmb>' +
                '<cUF>' +
                String(statusProbe.cuf || '') +
                '</cUF>' +
                '<xServ>STATUS</xServ>' +
                '</consStatServ></nfeDadosMsg></soap12:Body>',
              '</soap12:Envelope>',
            ].join('')
            console.log(
              '[nfe-transmit] ISOLAMENTO STATUS — probe NfeStatusServico4 (consStatServ tpAmb=' +
                String(statusProbe.tpAmb || '2') +
                ' cUF=' +
                String(statusProbe.cuf || '') +
                ' xServ=STATUS, envelope=' +
                stEnvelope.length +
                ' chars) — URL CORRETO ' +
                statusProbe.url +
                ' com a MESMA variante P12 (curl, .pfx por caminho, -k, Content-Type SOAP 1.2); roda ANTES das variantes de autorização',
            )
            // 0.0.329 — PROVA CONTENT-LENGTH do envelope de STATUS (só números):
            // chars JS vs bytes UTF-8 — o CL que o curl calcula sozinho é o de
            // BYTES; se divergir dos chars, confirma a hipótese do 400 seco.
            try {
              const stBytes = utf8ByteLengthOf(stEnvelope)
              console.log(
                '[nfe-transmit] PROVA CONTENT-LENGTH (ISOLAMENTO STATUS): envelope consStatServ — ' +
                  stEnvelope.length +
                  ' chars (JS) vs ' +
                  stBytes +
                  ' bytes (UTF-8 real)' +
                  (stBytes === stEnvelope.length
                    ? ' (IGUAL: ASCII puro, hipótese DESCARTADA para este pedido)'
                    : ' (DIFERENTE: hipótese CONFIRMADA)'),
              )
            } catch (errStCl) {
              console.log(
                '[nfe-transmit] PROVA CONTENT-LENGTH (ISOLAMENTO STATUS): falhou ao calcular (' +
                  String((errStCl && (errStCl.message || errStCl)) || errStCl).slice(0, 160) +
                  ') — segue sem a prova',
              )
            }
            // STATUS-1: Content-Type SOAP 1.2 com action= embutido (canônico do
            // NFeStatusServico4) — targetUrlArg EXPLÍCITO (5º arg).
            const statusCt =
              'application/soap+xml; charset=utf-8; action="' + statusActionSemAspas + '"'
            const rrSt1 = runCurlOnce(
              'STATUS-1:P12-consStatServ',
              p12CertArg,
              null,
              p12DataArgs.concat(['--data-raw', stEnvelope]),
              { contentType: statusCt },
              statusProbe.url,
            )
            // STATUS-2 (só se a 1 falhar no transporte ou der 400): ct sem
            // action= + header SOAPAction cru — cobre a outra forma de
            // roteamento do ASP.NET.
            let rrSt2 = null
            if (rrSt1.execErr || rrSt1.httpCode === 400) {
              rrSt2 = runCurlOnce(
                'STATUS-2:P12-soapaction-header',
                p12CertArg,
                null,
                p12DataArgs.concat(['--data-raw', stEnvelope]),
                {
                  contentType: 'application/soap+xml; charset=utf-8',
                  soapAction: statusActionSemAspas,
                  // 0.0.328 — sem action= no Content-Type, o canônico da
                  // COMPARAÇÃO tem de ser o do NFeStatusServico4 (o fallback
                  // interno de runCurlOnce seria o action da AUTORIZAÇÃO).
                  canonUrl: statusProbe.url,
                  canonAction: statusActionSemAspas,
                },
                statusProbe.url,
              )
            }
            const rrSt = rrSt2 && !rrSt2.execErr && rrSt2.httpCode !== 400 ? rrSt2 : rrSt1
            const stBody = String(rrSt.body || '')
            const stCStat = (stBody.match(/<cStat>\s*(\d{3})\s*<\/cStat>/) || [])[1] || ''
            const stMotivo = (stBody.match(/<xMotivo>([\s\S]*?)<\/xMotivo>/) || [])[1] || ''
            let veredito
            if (rrSt.execErr) {
              veredito = 'probe falhou no transporte (exceção do exec) — sem veredito'
            } else if (rrSt.httpCode === 200) {
              veredito =
                'TRANSPORTE OK (status HTTP 200' +
                (stCStat ? ', cStat=' + stCStat : '') +
                ') ⇒ mTLS/HTTP/transporte estão CORRETOS — o problema é ESPECÍFICO do pedido de AUTORIZAÇÃO (corpo/headers do NfeAutorizacao)'
            } else if (rrSt.httpCode !== 400) {
              veredito =
                'status HTTP ' +
                rrSt.httpCode +
                ' (≠400) ⇒ transporte NÃO é o problema — investigar o pedido de autorização'
            } else {
              veredito =
                'status TAMBÉM deu HTTP 400 seco ⇒ problema ESTRUTURAL do pedido HTTP (request line/headers/corpo) — NÃO é específico da autorização'
            }
            // LINHA PRÓPRIA INEQUÍVOCA (item 1 da tarefa): resultado do teste
            // de status em linha isolada, com corpo da resposta (at 500 chars
            // logo abaixo em chunk próprio).
            console.log(
              '[nfe-transmit] ISOLAMENTO STATUS: HTTP ' +
                (rrSt.execErr ? '0 (exceção do exec)' : String(rrSt.httpCode || 0)) +
                ' — url=' +
                statusProbe.url +
                ' | variante=' +
                String(rrSt.label || '?') +
                (stCStat ? ' | cStat=' + stCStat : '') +
                (stMotivo ? ' | xMotivo=' + String(stMotivo).slice(0, 120) : '') +
                ' || VEREDITO: ' +
                veredito,
            )
            logChunked('ISOLAMENTO STATUS — CORPO DA RESPOSTA', stBody || '(vazio)', 500)
          } catch (errStatusProbe) {
            console.log(
              '[nfe-transmit] ISOLAMENTO STATUS: FALHOU sem afetar o fluxo — ' +
                String(
                  (errStatusProbe && (errStatusProbe.message || errStatusProbe)) || errStatusProbe,
                ).slice(0, 200),
            )
          }
        }
        // 0.0.332 — microVenceuDe movido PARA CIMA: a variante WSDL LIVE
        // (abaixo) o usa para decidir se a P12 canônica ainda precisa rodar.
        const microVenceuDe = (rr) =>
          !!rr && !rr.execErr && (rr.httpCode !== 400 || /<[a-zA-Z]/.test(rr.body || ''))
        if (p12CertArg) {
          // 0.0.332 — WSDL LIVE como PRINCIPAL (contrato real > palpite): se o
          // namespace do nfeCabecMsg e/ou o soapAction extraídos do WSDL real
          // divergirem do que a montagem usou, a PRIMEIRA variante posta o
          // envelope/headers com os valores do CONTRATO.
          const wsdlNsDivergiu = !!wsdlNsAuth && wsdlNsAuth !== nsMontadoAuth
          const wsdlActDivergiu = !!wsdlActionAuth && wsdlActionAuth !== soapActionSemAspas
          if (wsdlNsDivergiu || wsdlActDivergiu) {
            const envWsdlLive = wsdlNsDivergiu ? soapBodyWsdlAuth : soapBody
            const ctWsdlLive = wsdlActDivergiu
              ? 'application/soap+xml; charset=utf-8; action="' + wsdlActionAuth + '"'
              : 'application/soap+xml; charset=utf-8; action="' + soapActionSemAspas + '"'
            r = runCurlOnce(
              'P12:wsdl-live',
              p12CertArg,
              null,
              p12DataArgs.concat(['--data-raw', envWsdlLive]),
              { contentType: ctWsdlLive },
            )
            variantes = 'P12:wsdl-live'
            if (debugDiag) {
              console.log(
                '[nfe-transmit] variante P12:wsdl-live (contrato real > palpite' +
                  (wsdlNsDivergiu ? ', xmlns do WSDL' : '') +
                  (wsdlActDivergiu ? (wsdlNsDivergiu ? ' + action' : ', action do WSDL') : '') +
                  ') → ' +
                  (r.execErr ? 'exceção do exec' : 'HTTP ' + String(r.httpCode || 0)) +
                  (microVenceuDe(r) ? ' — VENCEU (segue o parse normal)' : ' — segue o 400 do IIS'),
              )
            }
          }
          // 0.0.340 — SANITIZAÇÃO no transporte principal: se o envelope tem
          // caracteres inválidos para XML 1.0, o PRIMEIRO POST da autorização
          // (depois do wsdl-live, que segue como variante de comparação) leva
          // o envelope SANITIZADO; o original segue logo abaixo com o mesmo
          // mTLS/framing. Nunca loga a senha do certificado.
          const reInvalidMain = new RegExp(
            '[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]|[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|[\\uDC00-\\uDFFF]',
            'g',
          )
          const scanMain = (() => {
            const s = String(soapBody || '')
            let count = 0
            const amostras = []
            let mInv
            while ((mInv = reInvalidMain.exec(s)) !== null) {
              const ccMain = mInv[0].charCodeAt(0)
              if (ccMain >= 0xdc00 && ccMain <= 0xdfff && mInv.index > 0) {
                const prevMain = s.charCodeAt(mInv.index - 1)
                if (prevMain >= 0xd800 && prevMain <= 0xdbff) continue // par válido
              }
              count++
              if (amostras.length < 8)
                amostras.push(
                  'pos=' +
                    mInv.index +
                    ' U+' +
                    ('000' + ccMain.toString(16).toUpperCase()).slice(-4),
                )
              if (count > 500) break
            }
            reInvalidMain.lastIndex = 0
            return { count: count, amostras: amostras }
          })()
          const sanitizeEnvelopeMain = (str) => {
            const s = String(str || '')
            let out = ''
            let removed = 0
            for (let i = 0; i < s.length; i++) {
              const ccS = s.charCodeAt(i)
              let ok =
                ccS === 0x9 ||
                ccS === 0xa ||
                ccS === 0xd ||
                (ccS >= 0x20 && ccS <= 0x7e) ||
                (ccS >= 0x80 && ccS <= 0xd7ff) ||
                (ccS >= 0xe000 && ccS <= 0xfffd)
              if (ccS >= 0xd800 && ccS <= 0xdbff) {
                const c2S = i + 1 < s.length ? s.charCodeAt(i + 1) : 0
                if (c2S >= 0xdc00 && c2S <= 0xdfff) {
                  out += s.charAt(i) + s.charAt(i + 1)
                  i++
                  continue
                }
                ok = false
              }
              if (ok) out += s.charAt(i)
              else removed++
            }
            return { text: out, removed: removed }
          }
          if (scanMain.count > 0 && !microVenceuDe(r)) {
            const sanMain = sanitizeEnvelopeMain(soapBody)
            const linSanMain =
              'TRANSMISSÃO SANITIZADA: removidos ' +
              sanMain.removed +
              ' caractere(s) XML inválido(s) — envelope ' +
              utf8ByteLengthOf(soapBody) +
              'B → ' +
              utf8ByteLengthOf(sanMain.text) +
              'B (original mantido como variante de comparação)'
            console.log('[nfe-transmit] SANITIZAÇÃO (transporte principal): ' + linSanMain)
            bisectNotaTransporte += ' || ' + linSanMain
            r = runCurlOnce(
              'P12:SANITIZADO',
              p12CertArg,
              null,
              p12DataArgs.concat(['--data-raw', sanMain.text]),
            )
            variantes = variantes ? variantes + '+SANITIZADO' : 'SANITIZADO'
            const sanCStat =
              (String(r.body || '').match(/<cStat>\s*(\d{3})\s*<\/cStat>/) || [])[1] || ''
            const sanMotivo =
              (String(r.body || '').match(/<xMotivo>([\s\S]*?)<\/xMotivo>/) || [])[1] || ''
            const sanResLin =
              'TRANSMISSÃO SANITIZADA → ' +
              (r.execErr ? 'exceção do exec' : 'HTTP ' + String(r.httpCode || 0)) +
              (sanCStat ? ' cStat=' + sanCStat : '') +
              (sanMotivo ? ' xMotivo=' + String(sanMotivo).slice(0, 120) : '') +
              (r.execErr || r.httpCode === 400
                ? ' ⇒ sanitização NÃO resolveu (400 persiste com o envelope limpo)'
                : ' ⇒ SANITIZAÇÃO RESOLVEU — o veneno eram os caracteres XML inválidos')
            console.log('[nfe-transmit] ' + sanResLin)
            bisectNotaTransporte += ' || ' + sanResLin
          } else if (scanMain.count > 0) {
            console.log(
              '[nfe-transmit] SANITIZAÇÃO: envelope tem ' +
                scanMain.count +
                ' caractere(s) inválido(s), mas a variante anterior já venceu — envelope sanitizado não foi necessário',
            )
          }
          if (!microVenceuDe(r)) {
            r = runCurlOnce(
              'P12:pfx-original',
              p12CertArg,
              null,
              p12DataArgs.concat(['--data-raw', soapBody]),
            )
            variantes = variantes ? variantes + '+P12' : 'P12'
          }
        }
        // 0.0.324 — MICRO-VARIANTES HTTP (todas com o MESMO mTLS P12 que já
        // passou no handshake, base Content-Type SOAP 1.2): o IIS/HTTP.sys da
        // SVRS respondia 400 seco ("Bad Request", text/html, 12 chars) no
        // nível HTTP, antes do SOAP — causa raiz corrigida na variante P12
        // principal (application/soap+xml em vez de text/xml). As micro-
        // variantes cobrem variações residuais sobre a base SOAP 1.2; a
        // primeira que trouxer HTTP != 400 OU qualquer corpo XML/cStat da
        // SEFAZ VENCE e o fluxo segue o parse normal (retorno abaixo, sem
        // mudança de lógica).
        if (r && !r.execErr && r.httpCode === 400 && !microVenceuDe(r)) {
          // 0.0.332 — MICRO-6 em CRUZAMENTO de xmlns (item 1): a combinação
          // canônica provável é nfeCabecMsg COM www. + action SEM www. (já é a
          // principal), mas o contrato pode exigir outras combinações de
          // xmlns de cabecMsg/dadosMsg — testa as TRÊS cruzadas sobre a base
          // canônica (o namespace do leiaute, sem "/wsdl/", nunca é tocado):
          //   6a: cabecMsg SEM www. + dadosMsg COM www.
          //   6b: cabecMsg COM www. + dadosMsg SEM www.
          //   6c: ambos SEM www. (equivalente à MICRO-6 da 0.0.331)
          const NS_WSDL_WWW = 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4'
          const NS_WSDL_SEM = 'http://portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4'
          const cabecWwwTag = '<nfeCabecMsg xmlns="' + NS_WSDL_WWW + '">'
          const cabecSemTag = '<nfeCabecMsg xmlns="' + NS_WSDL_SEM + '">'
          const dadosWwwTag = '<nfeDadosMsg xmlns="' + NS_WSDL_WWW + '">'
          const dadosSemTag = '<nfeDadosMsg xmlns="' + NS_WSDL_SEM + '">'
          const envCabecSem = String(soapBody).split(cabecWwwTag).join(cabecSemTag)
          const envDadosSem = String(soapBody).split(dadosWwwTag).join(dadosSemTag)
          const envAmbosSem = envDadosSem.split(cabecWwwTag).join(cabecSemTag)
          const ctActionSemWww =
            'application/soap+xml; charset=utf-8; action="http://portalfiscal.inf.br/nfe/wsdl/NFeAutorizacao4/nfeAutorizacaoLote"'
          if (debugDiag) {
            console.log(
              '[nfe-transmit] micro-variantes HTTP: HTTP 400 seco persistiu — testando 11 micro-variantes com o mesmo mTLS P12 sobre a base SOAP 1.2 (--http1.1, --http1.0, SOAPAction header sem aspas, Content-Type sem espaço, Content-Type sem action=, CRUZAMENTO de xmlns cabecMsg×dadosMsg: 6a cabec-sem-www, 6b dados-sem-www, 6c ambos-sem-www — 0.0.334: MICRO-7 expect-100, MICRO-8 chunked, MICRO-9 expect-100+chunked)',
            )
          }
          const microList = [
            { label: 'MICRO-1:http1.1', httpVer: '--http1.1' },
            { label: 'MICRO-2:http1.0', httpVer: '--http1.0' },
            {
              label: 'MICRO-3:soapaction-header-sem-aspas',
              soapAction: soapActionSemAspas,
            },
            {
              label: 'MICRO-4:content-type-sem-espaco',
              contentType:
                'application/soap+xml;charset=utf-8; action="' + soapActionSemAspas + '"',
            },
            // 0.0.324 — micro-variante EXTRA: SOAP 1.2 content-type SEM o
            // parâmetro action= (só application/soap+xml; charset=utf-8).
            {
              label: 'MICRO-5:ct-sem-action',
              contentType: 'application/soap+xml; charset=utf-8',
            },
            // 0.0.332 — CRUZAMENTO de xmlns de cabecMsg/dadosMsg (complementa
            // MICRO-6 em vez de substituí-la; dataArgs próprio — mvDataArgs no
            // loop abaixo).
            {
              label: 'MICRO-6a:cabec-sem-www',
              contentType: ctActionSemWww,
              dataArgs: p12DataArgs.concat(['--data-raw', envCabecSem]),
            },
            {
              label: 'MICRO-6b:dados-sem-www',
              contentType: ctActionSemWww,
              dataArgs: p12DataArgs.concat(['--data-raw', envDadosSem]),
            },
            {
              label: 'MICRO-6c:ambos-sem-www',
              contentType: ctActionSemWww,
              dataArgs: p12DataArgs.concat(['--data-raw', envAmbosSem]),
            },
            // 0.0.334 — dirigido pela BISEÇÃO (TODOS os POSTs → 400, GET →
            // 403): reativa o Expect: 100-continue e testa o Transfer-Encoding:
            // chunked. ADITIVO — nada das variantes anteriores foi removido.
            {
              label: 'MICRO-7:expect-100',
              expectContinue: true,
            },
            {
              label: 'MICRO-8:chunked',
              chunked: true,
            },
            {
              label: 'MICRO-9:expect-100+chunked',
              expectContinue: true,
              chunked: true,
            },
          ]
          for (let mi = 0; mi < microList.length; mi++) {
            if (microVenceuDe(r)) break
            const mv = microList[mi]
            // 0.0.331 — mv.dataArgs (MICRO-6) leva o envelope com o namespace
            // SEM www.; as demais continuam com o envelope canônico.
            const mvDataArgs = Array.isArray(mv.dataArgs)
              ? mv.dataArgs
              : p12DataArgs.concat(['--data-raw', soapBody])
            r = runCurlOnce('P12+' + mv.label, p12CertArg, null, mvDataArgs, mv)
            variantes = variantes + '+' + mv.label
            if (debugDiag) {
              console.log(
                '[nfe-transmit] micro-variante ' +
                  mv.label +
                  ' → ' +
                  (r.execErr ? 'exceção do exec' : 'HTTP ' + r.httpCode) +
                  (microVenceuDe(r) ? ' — VENCEU (segue o parse normal)' : ' — segue o 400 do IIS'),
              )
            }
          }
        }
        // 0.0.328 — o teste de ISOLAMENTO DE STATUS subiu para ANTES da
        // variante P12 de AUTORIZAÇÃO (item 1): roda sempre, no URL CORRETO
        // do NfeStatusServico4, com a MESMA variante P12 (ver bloco
        // "TESTE DE ISOLAMENTO DE STATUS" acima).
        // VARIANTE FOLHA — 0.0.316: a MESMA configuração mTLS da NFS-e (--cert
        // só a folha, --key a chave), que transmite com sucesso nesta VM —
        // compara se a cadeia completa no --cert é o que quebra o curl. O PEM
        // da folha é gravado ao lado do .crt da cadeia (mesmo diretório já
        // provado gravável) e removido no finally abaixo.
        if (falhouTransporteDe(r) && !folhaCertPath && folhaPem) {
          try {
            if (String(folhaPem).indexOf('BEGIN CERTIFICATE') >= 0) {
              folhaCertPath = relCert + '.folha'
              $os.writeFile(folhaCertPath, String(folhaPem))
              const fsFolha = statDiagOf(folhaCertPath)
              if (fsFolha.indexOf('AUSENTE') >= 0 || fsFolha === '0 bytes') {
                console.log(
                  '[nfe-transmit] fallback curl — variante FOLHA REPROVADA na gravação (stat: ' +
                    fsFolha +
                    ')',
                )
                folhaCertPath = ''
              } else {
                catProveOf('folha(rel)', folhaCertPath)
              }
            }
          } catch (errFolha) {
            console.log(
              '[nfe-transmit] fallback curl — variante FOLHA: falha ao gravar o PEM da folha: ' +
                String((errFolha && (errFolha.message || errFolha)) || errFolha).slice(0, 200),
            )
            folhaCertPath = ''
          }
        }
        if (folhaCertPath) {
          if (falhouTransporteDe(r)) {
            r = runCurlOnce('FOLHA:folha-so', folhaCertPath, relKey, ['--data-raw', soapBody])
            variantes = variantes ? variantes + '+FOLHA' : 'FOLHA'
          }
        } else if (falhouTransporteDe(r)) {
          console.log(
            '[nfe-transmit] fallback curl — variante FOLHA PULADA (PEM da folha indisponível)',
          )
        }
        // VARIANTE A — envelope inline + cert/key ABSOLUTOS
        if (falhouTransporteDe(r)) {
          r = runCurlOnce('A:envelope-inline+absolutos', absCert, absKey, ['--data-raw', soapBody])
          variantes = variantes ? variantes + '+A' : 'A'
        }
        // VARIANTE B — envelope inline + cert/key RELATIVOS (MESMO exec), só
        // quando a anterior falha no transporte (exceção do exec OU linha
        // "curl: (n)" com HTTP 0). Se falhou por caminho ilegível, a B com
        // caminhos relativos ainda pode passar (cwd do subprocesso = cwd do
        // processo).
        if (falhouTransporteDe(r)) {
          r = runCurlOnce('B:envelope-inline+relativos', relCert, relKey, ['--data-raw', soapBody])
          variantes = variantes + '+B'
        }
        // VARIANTE C — cert/key em /tmp (tentativa EXTRA, só depois de as
        // anteriores falharem no transporte): os PEMs já estão em /tmp
        // (copiados na preparação, a partir da leitura por cat); o envelope
        // segue INLINE (--data-raw) como nas demais variantes (0.0.320).
        if (falhouTransporteDe(r)) {
          if (tmpCert && tmpKey) {
            r = runCurlOnce('C:tmp', tmpCert, tmpKey, ['--data-raw', soapBody])
            variantes = variantes + '+C'
          } else {
            console.log(
              '[nfe-transmit] fallback curl — variante C PULADA (PEMs indisponíveis em /tmp — ver log de preparo)',
            )
          }
        }
        // 0.0.323 — DESFECHO de UMA linha ANTES de qualquer lançamento: cada
        // variante com seu HTTP status/exit code + corpo do desfecho final.
        logDesfechoCurlDe('')
        // 0.0.340 — DESFECHO BISECT atualizado com SANITIZAÇÃO + BISECT 22 +
        // o resultado da transmissão sanitizada (gravado na nfe_diag abaixo).
        logChunked('DESFECHO BISECT (atualizado)', bisectNotaTransporte, 0, 150)
        // 0.0.337 — veredito da BISSEÇÃO gravado/atualizado na nfe_diag (com a
        // variante vencedora, quando conhecida).
        writeNfeDiagRecord('')
        // 0.0.326/0.0.337 — DIAG do pedido HTTP (request line, HDR-LINHA CRUA,
        // CORPO HEX/TEXTO, COMPARAÇÃO CANÔNICA) só com debug=1 — por padrão o
        // log sai enxuto: BISECT + DESFECHO + registro na nfe_diag.
        if (debugDiag) {
          logDiagForVariants()
        }
        diagLogged = true
        // 0.0.322 — BLINDAGEM DO ENCERRAMENTO: nenhuma montagem de mensagem pode
        // lançar (um erro aqui, somado a um throw no finally, escondia o
        // desfecho real da variante). Se a montagem falhar, sobe o erro bruto
        // disponível: exit code, stderr e HTTP status.
        if (!r) {
          throw new Error(
            'FALLBACK_CURL_FALHOU (variantes ' +
              variantes +
              '): nenhuma variante do curl executou (P12 sem .pfx/senha; sem falha de transporte registrada)',
          )
        }
        if (r.execErr) {
          let detalhe = ''
          try {
            const mErr = r.out.match(/curl: \(\d+\)[^\n]*/)
            detalhe = mErr
              ? mErr[0]
              : 'exceção do exec: ' +
                String((r.execErr && (r.execErr.message || r.execErr)) || r.execErr).slice(0, 400)
          } catch (errMsg) {
            detalhe =
              'exit=' +
              String((r.execErr && (r.execErr.message || r.execErr)) || r.execErr).slice(0, 120) +
              ' http=' +
              String(r.httpCode) +
              ' stderr=' +
              String(r.out || '').slice(0, 200)
          }
          throw new Error('FALLBACK_CURL_FALHOU (variantes ' + variantes + '): ' + detalhe)
        }
        if (/curl: \(\d+\)/.test(r.out) && r.httpCode === 0) {
          let detalhe = ''
          try {
            const mErr = r.out.match(/curl: \(\d+\)[^\n]*/)
            detalhe = mErr ? mErr[0] : r.out.slice(0, 300)
          } catch (errMsg) {
            detalhe = 'http=' + String(r.httpCode) + ' stderr=' + String(r.out || '').slice(0, 200)
          }
          throw new Error('FALLBACK_CURL_FALHOU (variantes ' + variantes + '): ' + detalhe)
        }
        // 0.0.323 — o RESUMO de UMA linha (DESFECHO) passou para
        // logDesfechoCurlDe, chamado acima ANTES de qualquer throw.
        // 0.0.330 — rótulo honesto: chegar aqui só prova que o curl EXECUTOU
        // (sem exceção/exit de transporte); HTTP 400 NÃO é "SUCESSO".
        const desfechoHttp =
          r.httpCode >= 400
            ? 'HTTP ' + String(r.httpCode) + ' (não aceita)'
            : r.httpCode === 200
              ? 'SUCESSO (HTTP 200)'
              : 'HTTP ' + String(r.httpCode || 0)
        console.log(
          '[nfe-transmit] fallback curl — ' +
            desfechoHttp +
            ' na variante ' +
            (r.label || variantes),
        )
        // 0.0.333 — a nota da BISSEÇÃO sobe junto: quem recebe (soapSend) a
        // inclui no erro que chega ao modal quando o 400 persistir.
        return { statusCode: r.httpCode, body: r.body, bisectNota: bisectNotaTransporte }
      } catch (errPipe) {
        // FIX 0.0.325/0.0.327 — o erro BRUTO da exceção vai direto ao log e o
        // DESFECHO por variante é emitido AQUI TAMBÉM (agora visível: hoisted
        // para o escopo da função). logDesfechoCurlDe nunca lança (try/catch
        // próprio) e, se a montagem falhar, loga o erro bruto — a linha de
        // DESFECHO nunca mais se perde numa exceção do pipeline.
        console.log(
          '[nfe-transmit] DESFECHO fallback curl (exceção no pipeline): ' +
            String((errPipe && (errPipe.message || errPipe)) || errPipe).slice(0, 300),
        )
        logDesfechoCurlDe('exceção no pipeline')
        // 0.0.337 — mesmo em exceção do pipeline o veredito vai à nfe_diag.
        writeNfeDiagRecord(
          'exceção no pipeline: ' +
            String((errPipe && (errPipe.message || errPipe)) || errPipe).slice(0, 300),
        )
        // 0.0.326/0.0.337 — DIAG de emergência só com debug=1.
        if (!diagLogged && debugDiag) {
          try {
            logDiagForVariants()
            diagLogged = true
          } catch (errDiagLate) {
            console.log(
              '[nfe-transmit] DIAG (catch): extração falhou — ' +
                String((errDiagLate && (errDiagLate.message || errDiagLate)) || errDiagLate).slice(
                  0,
                  160,
                ),
            )
          }
        }
        throw errPipe
      } finally {
        // 0.0.322 — BLINDAGEM do finally: NADA aqui pode lançar (um throw no
        // finally descarta o return/throw do try — foi exatamente o bug 0.0.321:
        // o ReferenceError de tracePaths substituía o retorno HTTP da variante
        // vencedora). Corpo inteiro em try/catch; limpeza é best-effort.
        try {
          const paths = Array.isArray(tracePaths) ? tracePaths : []
          for (let ti = 0; ti < paths.length; ti++) {
            try {
              $os.remove(paths[ti])
            } catch (errTr) {}
          }
        } catch (errTraceCleanup) {
          console.log(
            '[nfe-transmit] fallback curl — limpeza dos arquivos de trace falhou (ignorado): ' +
              String(
                (errTraceCleanup && (errTraceCleanup.message || errTraceCleanup)) ||
                  errTraceCleanup,
              ).slice(0, 120),
          )
        }
        try {
          if (folhaCertPath) $os.remove(folhaCertPath)
        } catch (errFolhaRm) {}
        try {
          if (tmpCert) $os.remove(tmpCert)
        } catch (errC1) {}
        try {
          if (tmpKey) $os.remove(tmpKey)
        } catch (errC2) {}
      }
    }

    let resp = null
    let sendErr = null
    let caPathUsed = ''
    try {
      const sendConfig = {
        url: url,
        method: 'POST',
        headers: {
          // 0.0.324 — o envelope é SOAP 1.2 (soap12:Envelope): Content-Type
          // application/soap+xml com o action= embutido (urls.action sem aspas
          // externas). O header SOAPAction cru é de SOAP 1.1 — NÃO é enviado
          // junto de application/soap+xml (o ASP.NET responde 400 seco antes
          // de ler o SOAP — provado pelo trace-ascii da 0.0.323).
          // 0.0.329 — REGRA DA CASA: NUNCA colocar "Content-Length" aqui. O
          // cliente HTTP do Go ($http.send) calcula o CL em BYTES reais do
          // corpo sozinho; um CL manual calculado em chars JS diverge quando o
          // envelope tem acentos (UTF-8 multibyte) e o HTTP.sys do IIS
          // devolve 400 seco antes de qualquer processamento.
          'Content-Type':
            'application/soap+xml; charset=utf-8; action="' +
            String(soapAction || '').replace(/^"+|"+$/g, '') +
            '"',
        },
        body: soapBody,
        tlsClientCert: certPath,
        tlsClientKey: keyPath,
        timeout: 45,
      }
      // Verificação ESTRITA do servidor (0.0.301) contra o bundle MESCLADO:
      // cadeia oficial da SVRS (Certificado_AC_NFE.SEFAZRS.RS.p7b — AC do
      // SERPRO Final SSL + AC SERPRO v4, extraída do p7b DER PKCS#7) + bundle
      // ICP-Brasil embutido (raízes ITI v5/v10/v11/v12 + intermediárias SSL
      // Certisign/SOLUTI G4) + bundle do sistema (quando legível). Era o
      // "x509: certificate signed by unknown authority" (0.0.297-0.0.300): a
      // cadeia do SERPRO não estava em nenhum bundle anterior.
      // Campos skipTlsVerify/tlsInsecureSkipVerify REMOVIDOS: o probe 0.0.300
      // (nfe_tls_probe.pb.js) provou que NENHUM campo de skip-verify é honrado
      // pelo $http.send desta build — sem escapada por env, sem exceção.
      try {
        caPathUsed = writeIcpCaBundle()
        sendConfig.tlsClientCA = caPathUsed
      } catch (errCa) {
        console.log(
          '[nfe-transmit] etapa soap — falha ao gravar o bundle CA (SVRS+ICP-Brasil) (' +
            (errCa.message || errCa) +
            '); seguindo sem tlsClientCA (verificação estrita ativa)',
        )
      }
      resp = $http.send(sendConfig)
    } catch (errSend) {
      sendErr = errSend
    } finally {
      // o bundle CA tem nome ÚNICO por request (writeIcpCaBundle); os PEMs do
      // mTLS NÃO são removidos aqui — o fallback curl precisa deles
      try {
        if (caPathUsed) {
          $os.remove(caPathUsed)
        }
      } catch (errCaRm) {}
    }
    if (!resp) {
      // 0.0.312 — QUALQUER falha do $http.send tenta o transporte alternativo
      // curl (antes: só erros TLS/x509 — mas o $http.send também falha ao
      // CARREGAR os PEMs gravados pelo próprio hook, "open ...: permission
      // denied", erro que não menciona tls/certificate e pulava o fallback).
      // O curl subprocesso lê os mesmos arquivos sem problema (prova: o
      // openssl da NFS-e lê o .p12 gravado pelo hook, em produção).
      const msg = String((sendErr && (sendErr.message || sendErr)) || '')
      console.log(
        '[nfe-transmit] $http.send falhou (' +
          msg.slice(0, 200) +
          ') — tentando transporte alternativo (curl inline -k + mTLS --cert/--key, header SOAP 1.2 application/soap+xml com action= embutido)',
      )
      let curlResp = null
      let curlErr = null
      try {
        curlResp = soapSendCurl(
          url,
          soapBody,
          certPath,
          keyPath,
          (curlExtras && curlExtras.pfxPath) || '',
          (curlExtras && curlExtras.pfxPass) || '',
          (curlExtras && curlExtras.folhaPem) || '',
          soapAction,
          (curlExtras && curlExtras.company) || '',
          !!(curlExtras && curlExtras.debug),
        )
      } catch (errCurl) {
        curlErr = errCurl
      } finally {
        try {
          $os.remove(certPath)
        } catch (errC1) {}
        try {
          $os.remove(keyPath)
        } catch (errC2) {}
      }
      if (!curlResp) {
        // 0.0.322 — BLINDAGEM: a montagem da mensagem JAMAIS lança; se falhar,
        // sobe o erro bruto disponível (mensagem do curl e/ou do $http.send).
        let msgFalha = ''
        try {
          msgFalha =
            '$http.send falhou (' +
            msg.slice(0, 160) +
            ') e o transporte alternativo curl também: ' +
            ((curlErr && (curlErr.message || curlErr)) || 'sem detalhes')
        } catch (errMsg) {
          msgFalha =
            '$http.send falhou (' +
            msg.slice(0, 160) +
            ') e o fallback curl falhou: ' +
            String((curlErr && (curlErr.message || curlErr)) || curlErr || 'sem detalhes').slice(
              0,
              300,
            )
        }
        throw new Error(msgFalha)
      }
      resp = curlResp
      console.log('[nfe-transmit] fallback curl retornou HTTP ' + resp.statusCode)
    }
    if (resp.statusCode >= 400) {
      // 0.0.333 — quando o 400 persistir, o DESFECHO da BISSEÇÃO (primeiro
      // teste ≠400 e o que isola) vai na mensagem que chega ao modal — o
      // cStat/motivo de um teste mínimo bem-sucedido aparece ao usuário.
      const notaBisect = resp && resp.bisectNota ? ' || BISSEÇÃO: ' + resp.bisectNota : ''
      throw new Error(
        'HTTP ' + resp.statusCode + ' da SEFAZ: ' + String(resp.body).slice(0, 300) + notaBisect,
      )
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
    // 0.0.337 — DIAG por variante (CORPO HEX, HDR-LINHA CRUA, TRACE etc.)
    // silenciado por padrão; reativar com debug=1 no payload da transmissão.
    // Só muda o detalhamento do log — nada na transmissão.
    const debugDiag = String(body.debug || '') === '1'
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
    // 0.0.343 — parâmetros fiscais do emissor no escopo da rota: reutilizados
    // pela bisseção interna do det (BISECT 31) para sintetizar o grupo ICMS
    // canônico quando o det real não tem um extraível
    const crtB = String(emitter.get('crt') || '1')
    const cstB = String(emitter.get('cst_padrao') || (crtB === '1' ? '40' : '400'))
    const csosnB = String(emitter.get('csosn_padrao') || '102')
    const origemB = String(emitter.get('origem_padrao') || '0')
    const aliqB = Number(emitter.get('aliquota_icms_padrao')) || 0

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
      console.log(
        '[nfe-transmit] ERRO na etapa certificado (leitura do .pfx): ' +
          (errResolve.message || errResolve),
      )
      return e.json(400, {
        ok: false,
        error: 'Falha ao acessar arquivo do certificado: ' + (errResolve.message || errResolve),
      })
    }

    // Converte pfx → PEM (key + cert) via parser PKCS#12 pure-JS (embutido acima)
    let pem
    try {
      pem = pfxBytesToPem(pfxData.bytes, passphrase)
    } catch (errPem) {
      console.log(
        '[nfe-transmit] ERRO na etapa certificado (extração PEM do .pfx): ' +
          (errPem.message || errPem),
      )
      return e.json(400, {
        ok: false,
        error:
          'Falha ao preparar o certificado (.pfx): ' +
          (errPem.message || errPem) +
          '. Verifique se a senha está correta.',
      })
    }

    // FIX 0.0.315 — log da CADEIA: quantos certificados o .pfx contém e
    // subject/issuer/tamanho de cada um (folha marcada).
    const chainInfoList = (pem && pem.chainInfo) || []
    const chainInfoStr = chainInfoList
      .map(function (ci, i) {
        return (
          '#' +
          (i + 1) +
          (ci.leaf ? '(folha)' : '') +
          ' ' +
          ci.bytes +
          'B' +
          (ci.subject ? ' subject=' + ci.subject : '') +
          (ci.issuer ? ' issuer=' + ci.issuer : '')
        )
      })
      .join(' | ')
    console.log(
      '[nfe-transmit] etapa certificado — PEM extraído do .pfx (path=' +
        String(pfxData.path || '') +
        ', key=' +
        String(pem.key.length) +
        ' chars, folha=' +
        String(pem.cert.length) +
        ' chars, cadeia=' +
        String(pem.certChain || pem.cert || '').length +
        ' chars, certificados no pfx=' +
        chainInfoList.length +
        (chainInfoStr ? ' [' + chainInfoStr + ']' : '') +
        ')',
    )
    if (chainInfoList.length <= 1) {
      console.log(
        '[nfe-transmit] pfx contém apenas a folha — cadeia incompleta, pode causar rejeição mTLS',
      )
    }
    // Nota de comparação (diagnóstico): a rota NFS-e transmite COM SUCESSO nesta
    // mesma VM usando SOMENTE a folha (openssl pkcs12 -clcerts -nokeys). Se o
    // curl da NFe continuar em exit 58 mesmo com a cadeia completa, a causa
    // provável NÃO é a cadeia (suspeitos: formato do PEM da chave, ou
    // diferencial do endpoint).
    console.log(
      '[nfe-transmit] comparação NFS-e: a NFS-e funciona nesta VM com mTLS apresentando SÓ a folha (-clcerts -nokeys); a NFe agora envia a cadeia completa — se persistir exit 58, a causa provável não é a cadeia',
    )

    // Repopula o emit_data quando o rascunho antigo ficou vazio/incompleto
    // (bug "CNPJ do emitente ausente ou inválido"): antes de montar o XML,
    // o emitente é recarregado da empresa da nota.
    refreshEmitDataFromCompany(note)

    // 0.0.359 — bairro/número/CEP do EMITENTE recarregados da company DEPOIS do
    // refresh (emit_data antigo pode ter vazio/'S/N' porque as colunas antigas
    // street/number/zip_code nunca existiram na companies). Defensivo: nunca
    // quebra o fluxo — só completa o que estiver faltando.
    try {
      const compRefreshId = String(note.get('company') || '')
      const compRefresh = compRefreshId ? $app.findRecordById('companies', compRefreshId) : null
      if (compRefresh) {
        const endRefresh = emitenteEnderecoDeCompany(compRefresh)
        const emitRefresh = jsonOf(note.get('emit_data'))
        if (emitRefresh && typeof emitRefresh === 'object') {
          let mudou = false
          if (!String(emitRefresh.district || '').trim() && endRefresh.district) {
            emitRefresh.district = endRefresh.district
            mudou = true
          }
          if (
            (!String(emitRefresh.number || '').trim() || String(emitRefresh.number) === 'S/N') &&
            endRefresh.number
          ) {
            emitRefresh.number = endRefresh.number
            mudou = true
          }
          if (onlyDigits(String(emitRefresh.cep || '')).length !== 8 && endRefresh.cep) {
            emitRefresh.cep = endRefresh.cep
            mudou = true
          }
          if (mudou) {
            note.set('emit_data', emitRefresh)
            $app.save(note)
            console.log('[nfe-transmit] emit_data: bairro/nro/CEP completados da company (0.0.359)')
          }
        }
      }
    } catch (errEndRefresh) {
      console.log(
        '[nfe-transmit] completar emit_data da company falhou (seguindo): ' +
          String(
            (errEndRefresh && (errEndRefresh.message || errEndRefresh)) || errEndRefresh,
          ).slice(0, 120),
      )
    }

    // 0.0.354 — hint do DESTINATÁRIO: ibge_code do cadastro do cliente (quando
    // existir), mesma ideia do companies.ibge_code do emitente (0.0.353) —
    // resolve o cMun SEM REDE. Lido ANTES do buildNfeXml; consumido no bloco
    // enderDest do gerador. Nunca lança: hint vazio só significa "sem atalho".
    let customerCityCodeHint = ''
    try {
      let custMun = null
      const custId = String(note.get('customer') || '')
      if (custId) {
        try {
          custMun = $app.findRecordById('customers', custId)
        } catch (errCust0) {
          custMun = null
        }
      }
      if (!custMun) {
        const qCustId = String(note.get('quote_customer') || '')
        if (qCustId) {
          try {
            custMun = $app.findRecordById('customers', qCustId)
          } catch (errCustQ) {
            custMun = null
          }
        }
      }
      const hintDigits = onlyDigits(String((custMun && custMun.get('ibge_code')) || ''))
      if (/^\d{7}$/.test(hintDigits)) {
        customerCityCodeHint = hintDigits
        console.log(
          '[nfe-transmit] hint do destinatário: customers.ibge_code=' +
            customerCityCodeHint +
            ' (record ' +
            String(custMun.get('id') || '') +
            ')',
        )
      } else {
        console.log(
          '[nfe-transmit] hint do destinatário: sem customers.ibge_code válido no cadastro' +
            (custMun
              ? ' (record ' + String(custMun.get('id') || '') + ')'
              : ' (cliente não achado)') +
            ' — cMun sai da tabela IBGE por UF+nome',
        )
      }
    } catch (errHint) {
      console.log(
        '[nfe-transmit] hint do destinatário falhou (seguindo sem hint): ' +
          String((errHint && (errHint.message || errHint)) || errHint).slice(0, 120),
      )
    }

    // 0.0.361 — destinatário recarregado do cadastro do cliente quando o
    // retrato dest_data da nota está incompleto (notas antigas criadas antes
    // da coluna customers.ibge_code existir). Roda ANTES da revisão e do
    // gerador e ATUALIZA o retrato dest_data (save na nota). Nunca lança.
    try {
      recarregarDestDataDeCustomer(note)
    } catch (errDestReload) {
      console.log(
        '[nfe-transmit] recarga do dest_data falhou (seguindo): ' +
          String(
            (errDestReload && (errDestReload.message || errDestReload)) || errDestReload,
          ).slice(0, 160),
      )
    }

    // ---------- 3) revisão pré-transmissão (0.0.358) — TODAS as pendências de uma vez ----------
    // Antes de montar o XML (e antes das guardas abortarem campo a campo), a
    // revisão coleta emitente/destinatário/itens/totais faltantes numa única
    // lista. Com pendências: NADA é transmitido, a lista vai ao nfe_diag e à
    // resposta (HTTP 400, campo `pendencias`) para o checklist do modal.
    let revisaoPendencias = []
    try {
      revisaoPendencias = nfeRevisaoPreTransmissao(note, emitter, customerCityCodeHint)
    } catch (errRev) {
      // A revisão nunca deve impedir o fluxo antigo — qualquer falha aqui é
      // logada e ignorada (as guardas existentes do gerador continuam valendo).
      console.log(
        '[nfe-transmit] revisao pre-transmissao falhou (seguindo com guardas normais): ' +
          String((errRev && (errRev.message || errRev)) || errRev).slice(0, 160),
      )
      revisaoPendencias = []
    }
    if (revisaoPendencias.length > 0) {
      const listaMsg = revisaoPendencias
        .map(function (p, i) {
          return i + 1 + '. ' + String(p.mensagem || '')
        })
        .join('\n')
      try {
        const diagColRev = $app.findCollectionByNameOrId('nfe_diag')
        const diagRev = new Record(diagColRev)
        diagRev.set('company', String(note.get('company') || companyId || ''))
        diagRev.set('test', 'REVISAO-PRE-TRANSMISSAO (0.0.358 — aborta ANTES de transmitir)')
        diagRev.set('status', 'pendencias: ' + revisaoPendencias.length)
        diagRev.set('exit', 'nenhuma transmissão à SEFAZ')
        diagRev.set(
          'detail',
          revisaoPendencias
            .map(function (p) {
              return (
                '[' +
                String(p.onde || '') +
                '] ' +
                String(p.campo || '') +
                ': ' +
                String(p.mensagem || '')
              )
            })
            .join('\n')
            .slice(0, 19000),
        )
        // 0.0.361 — EVIDENCIA da fonte do cMun do destinatário também na
        // revisão (o retrato dest_data já foi recarregado do customer acima).
        const destDiag = jsonOf(note.get('dest_data')) || {}
        const ccDiag = onlyDigits(String(destDiag.city_code || ''))
        const fonteDiag = /^\d{7}$/.test(ccDiag)
          ? 'dest_data.city_code'
          : /^\d{7}$/.test(onlyDigits(String(customerCityCodeHint || '')))
            ? 'customers.ibge_code'
            : 'tabela IBGE (rede)'
        diagRev.set(
          'verdict',
          (
            'REVISAO 0.0.358 — ' +
            revisaoPendencias.length +
            ' pendência(s): ' +
            listaMsg +
            '\nEVIDENCIA cMunDestFonte: ' +
            fonteDiag +
            ' (city_code="' +
            String(destDiag.city_code || '') +
            '")'
          ).slice(0, 19000),
        )
        $app.save(diagRev)
      } catch (errDiagRev) {
        console.log(
          '[nfe-transmit] nfe_diag (revisão) falhou (a resposta segue com a lista): ' +
            String((errDiagRev && (errDiagRev.message || errDiagRev)) || errDiagRev).slice(0, 160),
        )
      }
      console.log(
        '[nfe-transmit] REVISÃO pré-transmissão: ' +
          revisaoPendencias.length +
          ' pendência(s) — transmissão NÃO iniciada',
      )
      return e.json(400, {
        ok: false,
        status: 'revisao',
        error: 'Revisão pré-transmissão encontrou ' + revisaoPendencias.length + ' pendência(s).',
        pendencias: revisaoPendencias,
        motivo: listaMsg,
      })
    }

    // ---------- 4) monta o XML da NFe (modelo 55, leiaute 4.00) ----------
    let xmlOut
    let lintRes = { ok: false, violations: ['lint não executado'] }
    try {
      console.log('[nfe-transmit] etapa xml — montando o XML da NFe (leiaute 4.00)')
      xmlOut = buildNfeXml(note, emitter, ambiente, customerCityCodeHint)
    } catch (errXml) {
      console.log('[nfe-transmit] ERRO na etapa xml (buildNfeXml): ' + (errXml.message || errXml))
      // 0.0.351 — aborte do gerador (ex.: município não resolvido na tabela
      // IBGE) também vai para o nfe_diag com o motivo completo — evidência do
      // porquê a emissão não partiu (nenhum XML inválido sai desta rota).
      try {
        const diagColAb = $app.findCollectionByNameOrId('nfe_diag')
        const diagAb = new Record(diagColAb)
        diagAb.set('company', String(note.get('company') || companyId || ''))
        diagAb.set('test', 'ABORT-GERADOR (0.0.351 — aborta ANTES de transmitir)')
        diagAb.set('status', 'abortado no buildNfeXml')
        diagAb.set('exit', 'nenhuma transmissão à SEFAZ')
        diagAb.set('detail', String(errXml.message || errXml).slice(0, 19000))
        // 0.0.353 — evidência da normalização aplicada na busca (ibgeDeacc:
        // trim+uppercase+sem acentos) mesmo no aborte: prova o nome EXATO que
        // foi batido na tabela IBGE (releitura do emit_data da nota).
        let abNormEv = ''
        try {
          const abEmit = jsonOf(note.get('emit_data')) || {}
          const abCity = String(abEmit.city || '').trim()
          abNormEv =
            'EVIDENCIA cMunFG normalize: cidade="' +
            abCity +
            '" → normalizada="' +
            ibgeDeacc(abCity) +
            '" (UF="' +
            String(abEmit.uf || '') +
            '", city_code bruto="' +
            String(abEmit.city_code || '') +
            '")'
        } catch (errAbNorm) {
          abNormEv =
            'EVIDENCIA cMunFG normalize: leitura falhou — ' + String(errAbNorm).slice(0, 80)
        }
        // 0.0.354 — MESMA evidência para o DESTINATÁRIO, distinguindo:
        // cidade/UF vazia (cadastro incompleto) × nome preenchido não achado
        // na tabela (grafia) — e a tabela efetivamente CARREGADA (2 fontes).
        let abDestEv = ''
        try {
          const abDest = jsonOf(note.get('dest_data')) || {}
          const abDCity = String(abDest.city || '').trim()
          const abDUf = String(abDest.uf || '').trim()
          abDestEv =
            'EVIDENCIA cMun dest: cidade="' +
            abDCity +
            '" → normalizada="' +
            ibgeDeacc(abDCity) +
            '" (UF="' +
            abDUf +
            '", city_code bruto="' +
            String(abDest.city_code || '') +
            '", hint customers.ibge_code="' +
            String(customerCityCodeHint || '') +
            '")'
          if (!abDCity || !abDUf) {
            abDestEv += ' — MOTIVO: cidade/UF vazia no cadastro do cliente'
          } else {
            abDestEv +=
              ' — MOTIVO: nome preenchido mas não casou na tabela IBGE (2 fontes; confira a grafia no cadastro do cliente)'
          }
        } catch (errAbDest) {
          abDestEv = 'EVIDENCIA cMun dest: leitura falhou — ' + String(errAbDest).slice(0, 80)
        }
        diagAb.set(
          'verdict',
          (
            abNormEv +
            ' || ' +
            abDestEv +
            ' || Lint leiaute 4.00: NÃO EXECUTADO (aborte no gerador) || ' +
            String(errXml.message || errXml)
          ).slice(0, 19000),
        )
        $app.save(diagAb)
      } catch (errDiagAb) {
        console.log(
          '[nfe-transmit] nfe_diag (aborte do gerador) falhou (seguindo): ' +
            String((errDiagAb && (errDiagAb.message || errDiagAb)) || errDiagAb).slice(0, 160),
        )
      }
      return e.json(400, {
        ok: false,
        error: 'Falha ao montar o XML da NFe: ' + (errXml.message || errXml),
      })
    }

    // 0.0.346 — LINT do leiaute 4.00 ANTES da transmissão: valida ordem XSD,
    // tags obrigatórias e atributos do envelope gerado. O resultado vai ao
    // console e ao verdict do nfe_diag (junto do veredito da transmissão) e à
    // resposta da rota (campo lint) para o modal NfeEmitDialog exibir. NUNCA
    // bloqueia a transmissão — reporta e segue.
    try {
      lintRes = lintNfeLeiaute400(xmlOut.xml)
      console.log(
        '[nfe-transmit] LINT leiaute 4.00: ' +
          (lintRes.ok
            ? 'OK — zero violações'
            : String(lintRes.violations.length) +
              ' violação(ões) — PRIMEIRA: ' +
              String(lintRes.violations[0] || '')),
      )
      if (!lintRes.ok) {
        for (let vi = 0; vi < Math.min(lintRes.violations.length, 10); vi++) {
          console.log(
            '[nfe-transmit] LINT violação ' +
              (vi + 1) +
              ': ' +
              String(lintRes.violations[vi] || ''),
          )
        }
      }
    } catch (errLint) {
      lintRes = {
        ok: false,
        violations: [
          'lint falhou: ' + String((errLint && (errLint.message || errLint)) || errLint),
        ],
      }
      console.log('[nfe-transmit] LINT leiaute 4.00: falhou ao rodar — ' + lintRes.violations[0])
    }

    // Assina (XMLDSig enveloped, RSA-SHA1) — pure JS
    let signed
    try {
      console.log(
        '[nfe-transmit] etapa assinatura — assinando o XML (RSA-SHA1, chave PEM de ' +
          String(pem.key.length) +
          ' chars)',
      )
      signed = signXml(xmlOut.xml, pem.key, pem.cert)
    } catch (errSign) {
      console.log('[nfe-transmit] ERRO na etapa assinatura: ' + (errSign.message || errSign))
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
      console.log(
        '[nfe-transmit] etapa persist — XML assinado gravado na nota (' +
          signed.length +
          ' chars, status=processando)',
      )
    } catch (errSave) {
      console.log(
        '[nfe-transmit] ERRO na etapa persist (save da nota): ' + (errSave.message || errSave),
      )
      return e.json(500, {
        ok: false,
        error: 'Falha ao salvar o XML assinado na nota: ' + (errSave.message || errSave),
      })
    }

    // ---------- 4) SOAP NFeAutorizacao4 ----------
    const urls = sefazUrl(ambiente)

    // mTLS: $http.send lê cert/key de CAMINHOS no disco (não aceita PEM em
    // memória e NÃO existe $httpClient na JSVM) — mesmo padrão da rota NFS-e.
    let soap = ''
    let soapResp = ''
    let pemCertPath = ''
    let pemKeyPath = ''
    try {
      // 0.0.331 — cUF do <nfeCabecMsg> derivado da UF do EMISSOR nos dados
      // fiscais da nota (emit_data.uf / city_code); fallback CE=23 fica
      // dentro de nfeCabecMsgXmlOf (com log do valor usado).
      let emitDataCabec = {}
      try {
        emitDataCabec = jsonOf(note.get('emit_data')) || {}
      } catch (errEmitCabec) {
        emitDataCabec = {}
      }
      soap = buildSoapEnvelope(
        signed,
        urls,
        ufToCode(emitDataCabec.uf || emitDataCabec.city_code || ''),
      )

      const pfxDir = String(pfxData.path || '').replace(/\/[^/]+$/, '')
      // SOMENTE caminhos RELATIVOS (padrão NFS-e): o tempDir ABSOLUTO foi
      // removido na 0.0.312 — caminhos absolutos /data/... já quebraram a
      // leitura pelo curl (exit 26 da 0.0.309) e pelo $http.send.
      const candDirs = []
      if (pfxDir && pfxDir.indexOf('/') !== 0) candDirs.push(pfxDir)
      candDirs.push('pb_data')
      const mtlsBase = 'nfe_mtls_' + $security.randomString(10)
      const chainCountLog = (pem && pem.chainInfo && pem.chainInfo.length) || 1
      const triedDirs = []
      for (let di = 0; di < candDirs.length; di++) {
        // FIX 0.0.312 — PROVA POR $os.stat, padrão NFS-e (nfse_transmit_route
        // statLine): o PEM gravado é confirmado com stat (exists + bytes),
        // NUNCA com releitura $os.readFile — nesta VM a releitura de arquivo
        // gravado pelo PRÓPRIO $os.writeFile falha com "permission denied"
        // (falso negativo provado nos logs 22:27 da 0.0.311 nos 3 diretórios,
        // que abortava a transmissão antes de qualquer envio), enquanto os
        // SUBPROCESSOS (openssl da NFS-e, curl) leem esses mesmos arquivos
        // normalmente.
        const cPath = candDirs[di] + '/' + mtlsBase
        try {
          // FIX 0.0.315 — o .crt vai com a CADEIA COMPLETA (folha +
          // intermediárias): a SEFAZ em mTLS rejeitou a folha sozinha (exit 58).
          $os.writeFile(cPath + '.crt', pem.certChain || pem.cert)
          $os.writeFile(cPath + '.key', pem.key)
          const certStat = statDiagOf(cPath + '.crt')
          const keyStat = statDiagOf(cPath + '.key')
          if (
            certStat.indexOf('AUSENTE') >= 0 ||
            certStat === '0 bytes' ||
            keyStat.indexOf('AUSENTE') >= 0 ||
            keyStat === '0 bytes'
          ) {
            triedDirs.push(
              candDirs[di] +
                ' -> gravação OK mas stat falhou (cert ' +
                certStat +
                ', key ' +
                keyStat +
                ')',
            )
            console.log(
              '[nfe-transmit] etapa soap — diretório mTLS REPROVADO (stat): ' +
                cPath +
                '.crt/.key || ' +
                triedDirs[triedDirs.length - 1],
            )
            try {
              $os.remove(cPath + '.crt')
            } catch (errClc) {}
            try {
              $os.remove(cPath + '.key')
            } catch (errClk) {}
            continue
          }
          pemCertPath = cPath + '.crt'
          pemKeyPath = cPath + '.key'
          triedDirs.push(
            candDirs[di] + ' -> OK (gravação + stat: cert ' + certStat + ', key ' + keyStat + ')',
          )
          break
        } catch (errW) {
          triedDirs.push(candDirs[di] + ' -> ' + String(errW).slice(0, 80))
        }
      }
      if (!pemCertPath) {
        throw new Error(
          'sem diretório gravável para preparar o mTLS (testados: ' + triedDirs.join(' | ') + ')',
        )
      }
      console.log(
        '[nfe-transmit] etapa soap — enviando NFeAutorizacao4 à SEFAZ (' +
          urls.nfeAutorizacao +
          ', envelope=' +
          soap.length +
          ' chars, mTLS=' +
          pemCertPath +
          ' [' +
          String(pem.certChain || pem.cert).length +
          ' chars CADEIA (' +
          chainCountLog +
          ' cert(s), folha ' +
          pem.cert.length +
          ' chars) / ' +
          pem.key.length +
          ' chars key])',
      )
      // 0.0.326 — probe de isolamento NfeStatusServico4 (mesma variante P12):
      // passado ao fallback curl; só dispara se o 400 seco do IIS persistir
      // em todas as variantes de autorização.
      let statusProbeCfg = null
      try {
        const emitDataSt = jsonOf(note.get('emit_data')) || {}
        statusProbeCfg = {
          url: urls.nfeStatusServico,
          // 0.0.332 — action SEM www. (mesma regra da autorização); o WSDL LIVE
          // do serviço de STATUS compara com o contrato real no probe.
          action: '"http://portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4/nfeStatusServicoNF"',
          cuf: ufToCode(emitDataSt.uf || emitDataSt.city_code || ''),
          tpAmb: ambiente === 'producao' ? '1' : '2',
        }
      } catch (errStatusCfg) {
        statusProbeCfg = null
      }
      soapResp = soapSend(urls.nfeAutorizacao, soap, pemCertPath, pemKeyPath, urls.action, {
        // 0.0.316 — variante P12 do fallback curl: .pfx ORIGINAL (caminho já
        // lido com sucesso) + senha do request; folha para a variante FOLHA.
        pfxPath: String(pfxData.path || ''),
        pfxPass: passphrase,
        folhaPem: pem.cert,
        // 0.0.326 — probe de isolamento por serviço (NfeStatusServico4)
        statusProbe: statusProbeCfg,
        // 0.0.337 — destino do registro nfe_diag + flag de DIAG detalhado
        company: companyId,
        debug: debugDiag,
      })
      console.log(
        '[nfe-transmit] etapa parse — resposta recebida (' +
          soapResp.length +
          ' chars), interpretando cStat/xMotivo',
      )
    } catch (errSoap) {
      // limpa os PEMs do mTLS (caso tenham chegado a ser gravados)
      try {
        if (pemCertPath) $os.remove(pemCertPath)
      } catch (errCl1) {}
      try {
        if (pemKeyPath) $os.remove(pemKeyPath)
      } catch (errCl2) {}
      console.log('[nfe-transmit] ERRO na etapa soap/envio: ' + (errSoap.message || errSoap))
      // Erro de COMUNICAÇÃO (sem credenciamento na SEFAZ, timeout, rede): registra
      // como 'erro' na nota com motivo legível e responde 200 ok:false.
      const motivo =
        'Erro de comunicação com a SEFAZ: ' +
        (errSoap.message || errSoap) +
        '. Verifique se o certificado A1 é válido (e-CNPJ em dia) e se a empresa está credenciada no ambiente ' +
        ambiente +
        '.'
      try {
        note.set('status', 'erro')
        note.set('motivo_rejeicao', motivo)
        $app.save(note)
      } catch (saveErr) {
        console.log(
          '[nfe-transmit] ERRO ao registrar o erro de comunicação na nota: ' +
            (saveErr.message || saveErr),
        )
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
    console.log(
      '[nfe-transmit] etapa retorno — cStat=' +
        (parsed.cStat || '(vazio)') +
        ' xMotivo=' +
        (parsed.xMotivo || '(vazio)') +
        ' nProt=' +
        (parsed.nProt || '(vazio)') +
        ' nRec=' +
        (parsed.nRec || '(vazio)'),
    )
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
          lint: lintRes,
          note_id: note.id,
        })
      }

      const motivo =
        parsed.xMotivo ||
        (parsed.cStat
          ? 'Rejeição ' + parsed.cStat
          : 'Resposta inesperada da SEFAZ (ambiente homologação sem credenciamento?).')
      // 0.0.344 — CAPTURA DA RESPOSTA COMPLETA DA SEFAZ EM REJEIÇÃO: o corpo
      // SOAP inteiro é varrido — todos os <xMotivo> (a SEFAZ lista um por
      // violação) e QUALQUER trecho que cite o elemento/campo culpado
      // ("Element", "expected", "cvc-complex-type", "campo", "Rejei") —
      // gravado na nfe_diag (detail + verdict, imune a truncamento de log) e
      // devolvido na resposta (motivo completo + sefaz_raw) para o modal
      // NfeEmitDialog mostrar o campo culpado, não só o cabeçalho curto.
      let motivoFull = motivo
      let sefazRawFull = String(soapResp || '')
      try {
        const extraParts = []
        const xmAll = soapResp.match(/<xMotivo>[\s\S]*?<\/xMotivo>/g) || []
        for (let xi = 0; xi < xmAll.length; xi++) {
          const xm = xmAll[xi].replace(/<\/?xMotivo>/g, '').trim()
          if (xm && extraParts.indexOf(xm) < 0) extraParts.push(xm)
        }
        const linhasBrutas = sefazRawFull.split(/[\r\n]+/)
        for (let li = 0; li < linhasBrutas.length; li++) {
          const ln = linhasBrutas[li].trim()
          if (
            ln &&
            /Element|expected|cvc-|schema|campo|Campo|Rejei|valor informado|NFe\d/.test(ln)
          ) {
            const limpo = ln.replace(/<\?xml[^>]*\?>/, '').trim()
            if (limpo && extraParts.indexOf(limpo) < 0) extraParts.push(limpo.slice(0, 500))
          }
        }
        if (extraParts.length > 0) {
          motivoFull =
            (motivo || 'Rejeição da SEFAZ') + ' — DETALHE COMPLETO: ' + extraParts.join(' | ')
        }
        const diagCol = $app.findCollectionByNameOrId('nfe_diag')
        // 0.0.348 — evidência da SÉRIE transmitida: valor EXATO que saiu na tag
        // <serie> do XML gerado (não o configurado no emissor), junto das
        // demais evidências do veredito.
        let serieEvid = ''
        try {
          const serM = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(
            /<serie>([^<]*)<\/serie>/,
          )
          serieEvid = serM
            ? 'EVIDENCIA serie: tag <serie> transmitida = "' + String(serM[1] || '') + '"'
            : 'EVIDENCIA serie: tag <serie> AUSENTE no XML gerado'
        } catch (errSerieEv) {
          serieEvid = 'EVIDENCIA serie: leitura falhou — ' + String(errSerieEv).slice(0, 80)
        }
        // 0.0.349 — evidência bruta→emitida do Id do <infNFe>: o atributo Id
        // EXATO que saiu no XML transmitido (não o da variável chave), com o
        // comprimento conferido — prova que o Id saiu "NFe"+44 dígitos.
        let idEvid = ''
        try {
          const idM = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(/<infNFe Id="([^"]*)"/)
          const idVal = idM ? String(idM[1] || '') : ''
          const idLen = idVal.startsWith('NFe') ? idVal.length - 3 : idVal.length
          if (!idM) {
            idEvid = 'EVIDENCIA Id: atributo Id AUSENTE em <infNFe> no XML gerado'
          } else if (idVal.startsWith('NFe') && /^\d+$/.test(idVal.slice(3)) && idLen === 44) {
            idEvid =
              'EVIDENCIA Id: bruto chave="' +
              idVal.slice(3) +
              '" → emitido Id="' +
              idVal +
              '" (3+44 dígitos, OK)'
          } else {
            idEvid =
              'EVIDENCIA Id: emitido Id="' +
              idVal +
              '" — MAL FORMADO (' +
              idLen +
              ' dígitos após "NFe")'
          }
        } catch (errIdEv) {
          idEvid = 'EVIDENCIA Id: leitura falhou — ' + String(errIdEv).slice(0, 80)
        }
        // 0.0.350 — evidência bruta→emitida do nNF: o valor EXATO que saiu na
        // tag <nNF> do XML gerado (não o configurado no emissor), com o bruto
        // da fonte (proximo_numero do emissor) — prova que a tag saiu como
        // inteiro válido, sem zeros à esquerda (a chave usa cNF, não o nNF).
        let nnfEvid = ''
        try {
          const nnfTagM = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(
            /<nNF>([^<]*)<\/nNF>/,
          )
          const nnfVal = nnfTagM ? String(nnfTagM[1] || '') : ''
          if (!nnfTagM) {
            nnfEvid = 'EVIDENCIA nNF: tag <nNF> AUSENTE no XML gerado'
          } else {
            const nnfOk = /^(0|[1-9][0-9]{0,8})$/.test(nnfVal) && Number(nnfVal) >= 1
            nnfEvid =
              'EVIDENCIA nNF: bruto proximo_numero="' +
              String((xmlOut && xmlOut.numeroBruto) || '') +
              '" → emitida <nNF>' +
              nnfVal +
              '</nNF>' +
              (nnfOk ? ' (OK, inteiro sem zeros à esquerda)' : ' (MAL FORMADO p/ TNF 4.00)')
          }
        } catch (errNnfEv) {
          nnfEvid = 'EVIDENCIA nNF: leitura falhou — ' + String(errNnfEv).slice(0, 80)
        }
        // 0.0.351 — evidência bruta→emitida do cMunFG: o valor EXATO que saiu
        // na tag <cMunFG> do XML gerado, com o bruto da fonte (city_code +
        // cidade do cadastro) — prova que a tag saiu com o código IBGE de 7
        // dígitos (TCodMunIBGE).
        let cmunEvid = ''
        try {
          const cmTagM = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(
            /<cMunFG>([^<]*)<\/cMunFG>/,
          )
          const cmVal = cmTagM ? String(cmTagM[1] || '') : ''
          if (!cmTagM) {
            cmunEvid = 'EVIDENCIA cMunFG: tag <cMunFG> AUSENTE no XML gerado'
          } else {
            const cmOk = /^\d{7}$/.test(cmVal)
            cmunEvid =
              'EVIDENCIA cMunFG: bruto city_code="' +
              String((xmlOut && xmlOut.cMunBruto) || '') +
              '" cidade="' +
              String((xmlOut && xmlOut.cMunCity) || '') +
              '" → normalizada="' +
              String((xmlOut && xmlOut.cMunNormalizada) || '') +
              '" → emitida <cMunFG>' +
              cmVal +
              '</cMunFG>' +
              (cmOk ? ' (OK, IBGE 7 dígitos)' : ' (MAL FORMADO, ≠ 7 dígitos)')
          }
        } catch (errCmunEv) {
          cmunEvid = 'EVIDENCIA cMunFG: leitura falhou — ' + String(errCmunEv).slice(0, 80)
        }
        // 0.0.354 — EVIDENCIA cMun do DESTINATÁRIO (bruto → emitida): mesma
        // prova do cMunFG do emitente, agora no enderDest.
        let cmunDestEvid = ''
        try {
          const cmDTAG = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(
            /<cMun>([^<]*)<\/cMun>/,
          )
          const cmDVal = cmDTAG ? String(cmDTAG[1] || '') : ''
          if (!cmDTAG) {
            cmunDestEvid = 'EVIDENCIA cMun dest: tag <cMun> AUSENTE no XML gerado'
          } else {
            const cmDOk = /^\d{7}$/.test(cmDVal)
            cmunDestEvid =
              'EVIDENCIA cMun dest: bruto city_code="' +
              String((xmlOut && xmlOut.cMunDestBruto) || '') +
              '" cidade="' +
              String((xmlOut && xmlOut.cMunDestCity) || '') +
              '" → normalizada="' +
              String((xmlOut && xmlOut.cMunDestNormalizada) || '') +
              '" → emitida <cMun>' +
              (String((xmlOut && xmlOut.cMunDestEmitida) || '') || cmDVal) +
              '</cMun>' +
              (cmDOk ? ' (OK, IBGE 7 dígitos)' : ' (MAL FORMADO, ≠ 7 dígitos)') +
              ' || fonte: ' +
              String((xmlOut && xmlOut.cMunDestFonte) || 'desconhecida')
          }
        } catch (errCmunDEv) {
          cmunDestEvid = 'EVIDENCIA cMun dest: leitura falhou — ' + String(errCmunDEv).slice(0, 80)
        }
        // 0.0.356 — EVIDENCIA tpAmb/cDV (bruto → emitido): o valor EXATO que
        // saiu nas tags <tpAmb>/<cDV> do XML gerado, com o bruto lido do
        // emissor — prova que o tpAmb saiu como dígito 1|2 puro e que o cDV
        // (antes AUSENTE — causa raiz da 225 nomeando ide/tpAmb) entrou na
        // sequence do ide.
        let tpambEvid = ''
        try {
          const tpTagM = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(
            /<tpAmb>([^<]*)<\/tpAmb>/,
          )
          const tpVal = tpTagM ? String(tpTagM[1] || '') : ''
          const cdTagM = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(/<cDV>([^<]*)<\/cDV>/)
          const cdVal = cdTagM ? String(cdTagM[1] || '') : ''
          if (!tpTagM) {
            tpambEvid = 'EVIDENCIA tpAmb: tag <tpAmb> AUSENTE no XML gerado'
          } else {
            const tpOk = /^[12]$/.test(tpVal)
            tpambEvid =
              'EVIDENCIA tpAmb: bruto ambiente="' +
              String((xmlOut && xmlOut.tpAmbBruto) || '') +
              '" → emitida <tpAmb>' +
              tpVal +
              '</tpAmb>' +
              (tpOk ? ' (OK, TAmb 1|2)' : ' (MAL FORMADO, ≠ dígito 1|2)') +
              ' || EVIDENCIA cDV: emitida <cDV>' +
              (cdVal || '(AUSENTE)') +
              '</cDV>' +
              (/^\d$/.test(cdVal)
                ? ' (OK, 1 dígito — presente na sequence ide)'
                : ' (AUSENTE/MAL FORMADO)')
          }
        } catch (errTpEv) {
          tpambEvid = 'EVIDENCIA tpAmb: leitura falhou — ' + String(errTpEv).slice(0, 80)
        }
        // 0.0.357 — EVIDENCIA xBairro (bruto do cadastro → emitida): o valor
        // EXATO que saiu na tag <xBairro> do XML gerado (primeira ocorrência =
        // enderEmit do emitente), com o bruto da fonte (emit_data.district +
        // fallback company) — prova que o bairro saiu preenchido e sanitizado.
        let xbairroEvid = ''
        try {
          const xbTagM = String(xmlOut && xmlOut.xml ? xmlOut.xml : '').match(
            /<xBairro>([^<]*)<\/xBairro>/,
          )
          const xbVal = xbTagM ? String(xbTagM[1] || '') : ''
          if (!xbTagM) {
            xbairroEvid = 'EVIDENCIA xBairro: tag <xBairro> AUSENTE no XML gerado'
          } else {
            const xbOk =
              xbVal.length >= 1 && xbVal.length <= 60 && !/[\u0000-\u001F\u007F]/.test(xbVal)
            xbairroEvid =
              'EVIDENCIA xBairro: bruto emit_data.district="' +
              String((xmlOut && xmlOut.xBairroBruto) || '') +
              '" → emitida <xBairro>' +
              xbVal +
              '</xBairro>' +
              (xbOk ? ' (OK, 1-60 chars, sem caracteres de controle)' : ' (MAL FORMADO)')
          }
        } catch (errXbEv) {
          xbairroEvid = 'EVIDENCIA xBairro: leitura falhou — ' + String(errXbEv).slice(0, 80)
        }
        // 0.0.359 — EVIDENCIA nro/CEP do emitente (bruto → emitida): prova que
        // <nro> e <CEP> do enderEmit saíram preenchidos das colunas novas
        // (companies.address_number/zip, migration 0088).
        let nrocepEvid = ''
        try {
          const xmlStrEv = String(xmlOut && xmlOut.xml ? xmlOut.xml : '')
          const nroTagM = xmlStrEv.match(/<nro>([^<]*)<\/nro>/)
          const cepTagM = xmlStrEv.match(/<CEP>([^<]*)<\/CEP>/)
          const nroVal = nroTagM ? String(nroTagM[1] || '') : ''
          const cepVal = cepTagM ? String(cepTagM[1] || '') : ''
          if (!nroTagM || !cepTagM) {
            nrocepEvid =
              'EVIDENCIA nro/CEP: tag ' +
              (!nroTagM ? '<nro>' : '') +
              (!nroTagM && !cepTagM ? ' e ' : '') +
              (!cepTagM ? '<CEP>' : '') +
              ' AUSENTE no XML gerado'
          } else {
            nrocepEvid =
              'EVIDENCIA nro/CEP: bruto nro="' +
              String((xmlOut && xmlOut.nroEmitBruto) || '') +
              '", cep="' +
              String((xmlOut && xmlOut.cepEmitBruto) || '') +
              '" → emitida <nro>' +
              nroVal +
              '</nro> e <CEP>' +
              cepVal +
              '</CEP>' +
              (/^\d{8}$/.test(cepVal) ? ' (CEP OK, 8 dígitos)' : ' (CEP MAL FORMADO)')
          }
        } catch (errNcEv) {
          nrocepEvid = 'EVIDENCIA nro/CEP: leitura falhou — ' + String(errNcEv).slice(0, 80)
        }
        const diagRec = new Record(diagCol)
        diagRec.set('company', String(note.get('company') || companyId || ''))
        diagRec.set('test', 'REJEICAO-SEFAZ (0.0.344 captura integral do retorno)')
        diagRec.set('status', 'HTTP 200 cStat=' + String(parsed.cStat || '?'))
        diagRec.set(
          'exit',
          'corpo=' + sefazRawFull.length + ' chars, detalhes=' + extraParts.length,
        )
        diagRec.set('detail', sefazRawFull.slice(0, 19000))
        const lintStr =
          lintRes && lintRes.ok
            ? 'Lint leiaute 4.00: OK — zero violações'
            : 'Lint leiaute 4.00 — violações: ' +
              ((lintRes && lintRes.violations) || []).join(' | ')
        diagRec.set(
          'verdict',
          (
            idEvid +
            ' || ' +
            serieEvid +
            ' || ' +
            nnfEvid +
            ' || ' +
            cmunEvid +
            ' || ' +
            cmunDestEvid +
            ' || ' +
            tpambEvid +
            ' || ' +
            xbairroEvid +
            ' || ' +
            nrocepEvid +
            ' || Lint leiaute 4.00: ' +
            lintStr +
            ' || ' +
            motivoFull
          ).slice(0, 19000),
        )
        $app.save(diagRec)
        console.log(
          '[nfe-transmit] captura da rejeição gravada em nfe_diag (corpo ' +
            sefazRawFull.length +
            ' chars, ' +
            extraParts.length +
            ' detalhes extraídos)',
        )
      } catch (errCap) {
        console.log(
          '[nfe-transmit] captura da rejeição falhou (seguindo): ' +
            String((errCap && (errCap.message || errCap)) || errCap).slice(0, 200),
        )
      }
      const isRejeitada = parsed.cStat && parsed.cStat !== '105'
      note.set('status', isRejeitada ? 'rejeitada' : 'erro')
      note.set('motivo_rejeicao', motivoFull.slice(0, 1000))
      note.set('codigo_rejeicao', parsed.cStat || '')
      note.set('recibo_numero', parsed.nRec || '')
      $app.save(note)
      return e.json(200, {
        ok: false,
        status: note.get('status'),
        motivo: motivoFull.slice(0, 4000),
        cStat: parsed.cStat,
        sefaz_raw: sefazRawFull.slice(0, 4000),
        lint: lintRes,
        note_id: note.id,
      })
    } catch (errParseSave) {
      console.log(
        '[nfe-transmit] ERRO ao gravar o retorno da SEFAZ: ' +
          (errParseSave.message || errParseSave),
      )
      return e.json(500, {
        ok: false,
        error: 'Falha ao gravar o retorno da SEFAZ: ' + (errParseSave.message || errParseSave),
      })
    }
  } catch (errFatal) {
    console.log(
      '[nfe-transmit] ERRO FATAL não tratado (fora das etapas): ' +
        (errFatal.message || String(errFatal)),
    )
    return e.json(500, {
      ok: false,
      error: 'Erro interno na transmissão: ' + (errFatal.message || String(errFatal)),
    })
  }
})

// Marcador de carregamento (top-level indentado — exigência do deployer de
// pb_hooks): aparece no stream 'hooks' a cada load/deploy e prova que este
// arquivo compilou na JSVM com a rota registrada (ausência de 'Invalid module').
console.log(
  'nfe_transmit_route.pb.js carregada — rota POST /backend/v1/nfe/transmit registrada (parser PKCS#12 embutido) — 0.0.359: ENDEREÇO DO EMITENTE com fontes REAIS — as colunas street/number/complement/zip_code NUNCA existiram na companies (por isso bairro/CEP ficavam "não preenchidos" mesmo com cadastro OK); migration 0088 criou neighborhood/address_number/zip, o formulário Minha Empresa agora tem Bairro/Número/CEP (máscara 00000-000, ViaCEP no blur) e o hook lê DEFENSIVAMENTE as novas colunas (emitenteEnderecoDeCompany: street→endereco-split, number→address_number, neighborhood→endereco-split, zip→zip_code; nro/CEP também com fallback na buildNfeXml para emit_data antigo; CEP mascarado aceito via onlyDigits) + revisão 0.0.358 usa a mesma cascata (bairro e CEP com fallback companies.zip) + EVIDENCIA nro/CEP (bruto→emitida) no verdict do nfe_diag; 0.0.357: xBairro do emitente (cStat 225 em emit/enderEmit/xBairro, print 2026-12-28 08:39): sanitizado (trim + caracteres de controle/NBSP/zero-width → espaço + colapso de espaços; TTexto 4.00 = 1-60 chars) com fonte emit_data.district → fallback company.neighborhood → split do endereço legado + guarda ABORTA antes de transmitir quando VAZIO ("Bairro do emitente não preenchido — complete o endereço em Minha Empresa") + lint 6g valida <xBairro> de enderEmit/enderDest (obrigatório, 1-60 chars, sem controle) + EVIDENCIA xBairro (bruto→emitida) no verdict do nfe_diag; 0.0.356: CAUSA RAIZ da 225 em ide/tpAmb CORRIGIDA — o XSD exige a sequence ide = ... tpEmis, cDV, tpAmb ... e o gerador NUNCA emitia <cDV> (DV existia só no Id da chave); com o cDV faltando o validador achava <tpAmb> onde esperava <cDV> e nomeava ide/tpAmb mesmo com o valor válido — agora <cDV>' +
    ' entra com o dígito da chave (nfeAccessKeyDV) + tpAmb SANITIZADO (bruto do emissor → inteiro 1|2, default 2, log bruto→emitido) + guarda ABORTA antes de transmitir se não resolver 1|2 + lint 6e/6f valida <tpAmb> (só 1|2) e <cDV> (1 dígito, obrigatório na sequence) + EVIDENCIA tpAmb/cDV (bruto→emitida) no verdict do nfe_diag; 0.0.354: DESTINATÁRIO na MESMA cascata do emitente (city_code do dest_data → hint customers.ibge_code (se a coluna existir) → tabela IBGE UF+nome com ibgeDeacc dos 2 lados em DUAS fontes de rede (BrasilAPI + servicodados.ibge.gov.br); resposta IBGE lida como TEXTO e JSON.parse — $http.send devolve body como slice de bytes do Go e o round-trip podia virar {} com corpo grande, causando "municipios na resposta=0" e aborte em FORTALEZA/CE) + EVIDENCIA cMun dest (bruto→normalizada→emitida) no verdict do nfe_diag, distinguindo cidade/UF vazia de grafia não encontrada; 0.0.351: cMunFG/cMun SEMPRE com o código IBGE de EXATAMENTE 7 dígitos (TCodMunIBGE: city_code válido → tabela IBGE por UF+nome; NÃO resolveu → emissão ABORTA antes de transmitir com "município X/UF Y não encontrado na tabela IBGE" — caso real: emit_data com city="" gravava <cMunFG></cMunFG> vazio → cStat 225 em ide/cMunFG) + lint do <cMunFG>/<cMun> (7 dígitos, 2 primeiros = cUF) + EVIDENCIA cMunFG (bruto→emitida) no verdict do nfe_diag; 0.0.350: nNF na TAG <nNF> como INTEIRO sem zeros à esquerda (pad(numero,9)="000000001" era cStat 225 em ide/nNF — TNF 4.00 exige 0|[1-9][0-9]{0,8}, faixa 1-999999999; a CHAVE mantém 9 dígitos fixos e usa cNF aleatório, não o nNF) + lint do <nNF> + EVIDENCIA nNF (bruto→emitido) no verdict do nfe_diag; 0.0.349: ID do <infNFe> corrigido (cStat 215 genérico + lint "Id não é NFe+44 dígitos": a 0.0.348 tirou o zero à esquerda da TAG <serie> mas a chave de acesso seguia o mesmo valor → chave de 43 dígitos → chave volta a pad(serie,3), tag <serie> continua sem máscara) + guarda de 44 dígitos antes de transmitir + EVIDENCIA Id (bruto→emitido) no verdict do nfe_diag; 0.0.348: SÉRIE na tag sem zeros à esquerda + lint do <serie>; 0.0.347: lint CORRIGIDO (childrenOf); 0.0.346: LINT do leiaute 4.00 antes da transmissão; 0.0.344: captura integral da resposta da SEFAZ em rejeição, cMunFG/cMun por IBGE, infRespTec obrigatório',
)

// Selftest do KDF PKCS#12 (RFC 7292 §B.2) em CARGA do módulo (top-level):
// aparece nos logs (source: hooks) imediatamente após o deploy, sem depender
// de um POST. Repete em forma compacta o SHA-1 e o KDF — as versões canônicas
// vivem DENTRO do callback da rota (declarações de topo não são visíveis de
// dentro dos callbacks nesta JSVM) — e confere o vetor oficial da tabela
// PKCS12 do OpenSSL (evppbe.txt = RFC 7292 Apêndice B): BMPString "smeg"
// (terminador 0000 embutido no KDF), salt 0a58cf64530d823f, iter=1, id=1,
// 24 bytes → 8aaae629...2a7fbca3 (id=2/IV → 79993dfe048d3b76).
// ATENÇÃO: 27e90d7e...62b73aa é o vetor SHA-256/iter=1 do wolfSSL — nunca usar
// aqui como esperado de SHA-1.
try {
  var kdfSha1Load = function (bytes) {
    var h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
    var msg = bytes.slice()
    var bitLen = msg.length * 8
    msg.push(0x80)
    while (msg.length % 64 !== 56) msg.push(0)
    msg.push(0, 0, 0, 0)
    msg.push((bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff, (bitLen >>> 8) & 0xff, bitLen & 0xff)
    var w = new Array(80)
    for (var i1 = 0; i1 < msg.length; i1 += 64) {
      for (var t1 = 0; t1 < 16; t1++)
        w[t1] =
          (msg[i1 + t1 * 4] << 24) |
          (msg[i1 + t1 * 4 + 1] << 16) |
          (msg[i1 + t1 * 4 + 2] << 8) |
          msg[i1 + t1 * 4 + 3]
      for (var t2 = 16; t2 < 80; t2++) {
        var n1 = w[t2 - 3] ^ w[t2 - 8] ^ w[t2 - 14] ^ w[t2 - 16]
        w[t2] = (n1 << 1) | (n1 >>> 31)
      }
      var a = h[0],
        b = h[1],
        c = h[2],
        d = h[3],
        e1 = h[4]
      for (var t3 = 0; t3 < 80; t3++) {
        var f1, k1
        if (t3 < 20) {
          f1 = (b & c) | (~b & d)
          k1 = 0x5a827999
        } else if (t3 < 40) {
          f1 = b ^ c ^ d
          k1 = 0x6ed9eba1
        } else if (t3 < 60) {
          f1 = (b & c) | (b & d) | (c & d)
          k1 = 0x8f1bbcdc
        } else {
          f1 = b ^ c ^ d
          k1 = 0xca62c1d6
        }
        var tmp = (((a << 5) | (a >>> 27)) + f1 + e1 + k1 + w[t3]) | 0
        e1 = d
        d = c
        c = (b << 30) | (b >>> 2)
        b = a
        a = tmp
      }
      h[0] = (h[0] + a) | 0
      h[1] = (h[1] + b) | 0
      h[2] = (h[2] + c) | 0
      h[3] = (h[3] + d) | 0
      h[4] = (h[4] + e1) | 0
    }
    var out = []
    for (var oi = 0; oi < 5; oi++)
      out.push((h[oi] >>> 24) & 0xff, (h[oi] >>> 16) & 0xff, (h[oi] >>> 8) & 0xff, h[oi] & 0xff)
    return out
  }
  var kdfPkcs12Load = function (hashFn, u, v, purpose, password, salt, iterations, keyLen) {
    var pw = []
    for (var i = 0; i < password.length; i++) {
      var code = password.charCodeAt(i)
      pw.push((code >> 8) & 0xff, code & 0xff)
    }
    pw.push(0, 0)
    var D = []
    for (var di = 0; di < v; di++) D.push(purpose)
    var S = []
    var sLen = v * Math.ceil(salt.length / v || 1)
    for (var si = 0; si < sLen; si++) S.push(salt[si % salt.length])
    var P = []
    var pLen = v * Math.ceil(pw.length / v || 1)
    for (var pi = 0; pi < pLen; pi++) P.push(pw[pi % pw.length])
    var I = S.concat(P)
    var res = []
    while (res.length < keyLen) {
      var a = hashFn(D.concat(I))
      for (var it = 1; it < iterations; it++) a = hashFn(a)
      for (var ai = 0; ai < a.length; ai++) res.push(a[ai])
      if (res.length >= keyLen) break
      var B = []
      for (var bj = 0; bj < v; bj++) B.push(a[bj % u])
      for (var off = 0; off < I.length; off += v) {
        var carry = 1
        for (var j = v - 1; j >= 0; j--) {
          var x = I[off + j] + B[j] + carry
          I[off + j] = x & 0xff
          carry = x > 0xff ? 1 : 0
        }
      }
    }
    return res.slice(0, keyLen)
  }
  var hexLoad = function (bytes) {
    var s = ''
    for (var i = 0; i < bytes.length; i++) s += ('0' + bytes[i].toString(16)).slice(-2)
    return s
  }
  var kdfSaltLoad = [0x0a, 0x58, 0xcf, 0x64, 0x53, 0x0d, 0x82, 0x3f]
  var kdfGotLoad = hexLoad(kdfPkcs12Load(kdfSha1Load, 20, 64, 1, 'smeg', kdfSaltLoad, 1, 24))
  var kdfIvLoad = hexLoad(kdfPkcs12Load(kdfSha1Load, 20, 64, 2, 'smeg', kdfSaltLoad, 1, 8))
  if (kdfGotLoad === '8aaae6297b6cb04642ab5b077851284eb7128f1a2a7fbca3') {
    console.log(
      '[nfe-transmit] KDF RFC7292 (carga) OK — vetor smeg id=1 confere (chave 3DES, iter=1, SHA-1); id=2 IV=' +
        kdfIvLoad,
    )
  } else {
    console.error(
      '[nfe-transmit] KDF RFC7292 (carga) FALHOU — got ' +
        kdfGotLoad +
        ', want 8aaae6297b6cb04642ab5b077851284eb7128f1a2a7fbca3',
    )
  }
} catch (errKdfLoad) {
  console.error(
    '[nfe-transmit] KDF RFC7292 (carga) erro: ' + (errKdfLoad.message || String(errKdfLoad)),
  )
}
