// NFS-e — CERTIFICADO DIGITAL A1: hooks de create/update da coleção
// nfse_certificates (migration 0058; campo password_enc garantido pela 0061).
//
// RESPONSABILIDADES (tudo inline no corpo do callback — JSVM não permite
// declarações top-level referenciadas dentro de callbacks, "Hook scoping
// error"):
//
// 1) user_id/company: o frontend envia user_id; company é reforçada aqui a
//    partir do usuário autenticado (mesma convenção de
//    on_record_create_set_company.js).
//
// 2) SENHA NUNCA EM TEXTO PURO: o frontend envia `password_plain` no CORPO do
//    request. Como esse nome não existe no schema, `rec.get('password_plain')`
//    SEMPRE devolve vazio (o PocketBase descarta campos fora do schema antes do
//    hook) — por isso a senha nunca era gravada. Correção 0.0.179: ler de
//    e.requestInfo().body.password_plain. O hook cifra com
//    $security.encrypt(senha, chave) e grava em `password_enc`.
//
//    CHAVE (fix 0.0.182): $security.encrypt/decrypt exigem chave AES de EXATOS
//    32 caracteres (AES-256-GCM). O segredo NFS_E_CERT_SECRET tinha 20 chars →
//    "crypto/aes: invalid key size 20" e a senha NUNCA era gravada (a rota
//    caía sempre em NO_PASSWORD). A chave usada agora é SEMPRE
//    $security.sha256(segredo + ':nfse-cert-a1').slice(0, 32) — derivação
//    determinística de 32 chars, IDÊNTICA à da rota nfse_transmit_route.pb.js
//    (os dois lados PRECISAM derivar igual). O segredo continua vindo de
//    $secrets.get (NFS_E_CERT_SECRET); sem o segredo, deriva do fallback
//    estável 'adomnis-nfse-cert-v1' (NÃO trocar o fallback nem o segredo: a
//    rota de transmissão usa o MESMO par segredo/fallback para decifrar).
//    Limpar a senha no request (password_plain = "") apaga password_enc (fluxo
//    "trocar senha"). password_plain é descartado e nunca persiste no registro.
//
//    LOG DE DIAGNÓSTICO: em cada cifra, loga "nfse/certificates: chave derivada
//    com N chars (esperado 32)" — evidência direta do tamanho da chave usada.
//
// 3) Metadados do .pfx (validade/titular/CNPJ): o JSVM (goja) NÃO tem parser
//    PKCS#12. Uma tentativa best-effort com regex em ASN.1 DER confunde
//    facilmente e quebraria o upload — o task manda NÃO quebrar o upload por
//    causa disso. Então: parse_ok=false, parse_error explicando. O upload
//    SEMPRE passa.
//
// Campos escritos conferem com o schema (nenhum campo inexistente):
// nfse_certificates: user_id, company, cert_file, cert_filename,
//   password_enc, cert_expires_at, cert_subject_cnpj, cert_subject_name,
//   parse_ok, parse_error.

onRecordCreateRequest((e) => {
  const FALLBACK_KEY = 'adomnis-nfse-cert-v1'
  const rec = e.record

  // 1) user_id / company
  if (e.auth) {
    if (!rec.get('user_id')) {
      rec.set('user_id', e.auth.id)
    }
    try {
      const user = $app.findRecordById('users', e.auth.id)
      const companyId = user.get('company')
      if (companyId && !rec.get('company')) {
        rec.set('company', companyId)
      }
    } catch (err) {
      console.log('nfse_certificates: lookup da company falhou:', err)
    }
  }

  // 2) senha cifrada — password_plain chega SOMENTE no corpo do request
  //    (campo fora do schema: rec.get() devolve vazio).
  let plain = ''
  try {
    const body = (e.requestInfo() && e.requestInfo().body) || {}
    plain = String(body.password_plain || '')
  } catch (err) {
    console.log('nfse_certificates: requestInfo indisponível:', err)
  }
  console.log(
    'nfse/certificates: senha recebida/ausente — ' + (plain !== '' ? 'recebida' : 'ausente'),
  )

  if (plain !== '') {
    let secret = FALLBACK_KEY
    try {
      if ($secrets.has('NFS_E_CERT_SECRET')) {
        secret = $secrets.get('NFS_E_CERT_SECRET')
      }
    } catch (err) {
      console.log('nfse_certificates: NFS_E_CERT_SECRET indisponível, usando fallback:', err)
    }
    // DERIVAÇÃO (0.0.182): sha256 do segredo com sufixo fixo → 64 hex → 32
    // chars. AES-256 exige exatamente 32; o segredo bruto (20 chars) causava
    // "crypto/aes: invalid key size 20". A rota de transmissão deriva IGUAL.
    let key = ''
    let keyErr = ''
    try {
      key = String($security.sha256(secret + ':nfse-cert-a1') || '').slice(0, 32)
    } catch (err) {
      keyErr = String(err)
      key = ''
    }
    console.log(
      'nfse/certificates: chave derivada com ' +
        key.length +
        ' chars (esperado 32)' +
        (keyErr ? ' — DERIVACAO_FALHOU: ' + keyErr : ''),
    )
    if (key.length !== 32) {
      throw new BadRequestError(
        'Erro interno ao cifrar a senha — derivação da chave falhou. Contate o suporte (não é problema na senha do .pfx).',
      )
    }
    try {
      rec.set('password_enc', $security.encrypt(plain, key))
      // Fingerprint SEM expor a senha (0.0.185): comprimento + sha256 dos 8
      // primeiros chars. A rota de transmissão (nfse_transmit_route.pb.js)
      // loga o MESMO fingerprint da senha decifrada ("SENHA_DECIFRADA") —
      // comparando os dois logs se sabe se a senha decifrada é a mesma que
      // foi gravada, sem nunca mostrar o valor.
      let pwdFingerprint = ''
      try {
        pwdFingerprint = String($security.sha256(String(plain).slice(0, 8)) || '').slice(0, 16)
      } catch (errFp) {
        pwdFingerprint = ''
      }
      console.log(
        'nfse/certificates: senha cifrada com sucesso — comprimento=' +
          String(plain).length +
          ' sha256_8primeiros=' +
          (pwdFingerprint || '(indisponível)'),
      )
    } catch (err) {
      console.log('nfse/certificates: falha ao cifrar a senha:', err)
      throw new BadRequestError(
        'Erro interno ao cifrar a senha — contate o suporte (não é problema na senha do .pfx).',
      )
    }
  }

  // 3) metadados — parser PKCS#12 não existe no JSVM (goja); não quebra o
  //    upload. A transmissão mTLS resolve a extração na rota de transmitir.
  try {
    rec.set('cert_filename', rec.get('cert_filename') || '')
    rec.set('parse_ok', false)
    rec.set(
      'parse_error',
      'Extração de metadados do .pfx não disponível nesta etapa (transmissão mTLS resolve na rota).',
    )
  } catch (err) {
    console.log('nfse_certificates: metadados:', err)
  }

  e.next()
}, 'nfse_certificates')

// UPDATE: só a senha (trocar) e campos de metadados passam por aqui — o arquivo
// em si é reenviado como novo upload (PocketBase substitui o file field).
onRecordUpdateRequest((e) => {
  const FALLBACK_KEY = 'adomnis-nfse-cert-v1'
  const rec = e.record

  let plain = ''
  try {
    const body = (e.requestInfo() && e.requestInfo().body) || {}
    plain = String(body.password_plain || '')
  } catch (err) {
    console.log('nfse_certificates: requestInfo indisponível (update):', err)
  }
  console.log(
    'nfse/certificates: senha recebida/ausente (update) — ' +
      (plain !== '' ? 'recebida' : 'ausente'),
  )

  if (plain !== '') {
    let secret = FALLBACK_KEY
    try {
      if ($secrets.has('NFS_E_CERT_SECRET')) {
        secret = $secrets.get('NFS_E_CERT_SECRET')
      }
    } catch (err) {
      console.log(
        'nfse_certificates: NFS_E_CERT_SECRET indisponível (update), usando fallback:',
        err,
      )
    }
    // Mesma derivação do create E da rota nfse_transmit_route.pb.js.
    let key = ''
    let keyErr = ''
    try {
      key = String($security.sha256(secret + ':nfse-cert-a1') || '').slice(0, 32)
    } catch (err) {
      keyErr = String(err)
      key = ''
    }
    console.log(
      'nfse/certificates: chave derivada com ' +
        key.length +
        ' chars (esperado 32) (update)' +
        (keyErr ? ' — DERIVACAO_FALHOU: ' + keyErr : ''),
    )
    if (key.length !== 32) {
      throw new BadRequestError(
        'Erro interno ao cifrar a senha — derivação da chave falhou. Contate o suporte (não é problema na senha do .pfx).',
      )
    }
    try {
      rec.set('password_enc', $security.encrypt(plain, key))
      // Mesmo fingerprint do create (0.0.185) — comparável com o
      // SENHA_DECIFRADA da rota de transmissão.
      let pwdFingerprint = ''
      try {
        pwdFingerprint = String($security.sha256(String(plain).slice(0, 8)) || '').slice(0, 16)
      } catch (errFp) {
        pwdFingerprint = ''
      }
      console.log(
        'nfse/certificates: senha cifrada com sucesso (update) — comprimento=' +
          String(plain).length +
          ' sha256_8primeiros=' +
          (pwdFingerprint || '(indisponível)'),
      )
    } catch (err) {
      console.log('nfse_certificates: falha ao cifrar a senha (update):', err)
      throw new BadRequestError(
        'Erro interno ao cifrar a senha — contate o suporte (não é problema na senha do .pfx).',
      )
    }
  }

  e.next()
}, 'nfse_certificates')
