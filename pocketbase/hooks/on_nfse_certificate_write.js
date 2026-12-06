// NFS-e — CERTIFICADO DIGITAL A1: hooks de create/update da coleção
// nfse_certificates (migration 0058).
//
// RESPONSABILIDADES (tudo inline no corpo do callback — JSVM não permite
// declarações top-level referenciadas dentro de callbacks, "Hook scoping
// error"):
//
// 1) user_id/company: o frontend envia user_id; company é reforçada aqui a
//    partir do usuário autenticado (mesma convenção de
//    on_record_create_set_company.js).
//
// 2) SENHA NUNCA EM TEXTO PURO: o frontend envia `password_plain` (campo
//    inexistente no schema, descartado). O hook cifra com
//    $security.encrypt(senha, chave) e grava em `password_enc` (hidden). A
//    chave vem do segredo NFS_E_CERT_SECRET via $secrets.get; sem o segredo,
//    usa fallback estável (a senha fica cifrada no banco de qualquer forma — a
//    chave exata só importa na Parte 2, que lê pelo mesmo caminho). Limpar a
//    senha no request (password_plain = "") apaga password_enc (fluxo "trocar
//    senha").
//
// 3) Metadados do .pfx (validade/titular/CNPJ): o JSVM (goja) NÃO tem parser
//    PKCS#12. Uma tentativa best-effort com regex em ASN.1 DER confunde
//    facilmente e quebraria o upload — o task manda NÃO quebrar o upload por
//    causa disso. Então: parse_ok=false, parse_error explicando, metadados
//    ficam para a Parte 2 (transmissão mTLS). O upload SEMPRE passa.
//
// Campos escritos conferem com o schema 0058 (nenhum campo inexistente):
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

  // 2) senha cifrada — password_plain vem do formulário e NÃO existe no schema
  const plain = String(rec.get('password_plain') || '')
  if (plain !== '') {
    let key = FALLBACK_KEY
    try {
      if ($secrets.has('NFS_E_CERT_SECRET')) {
        key = $secrets.get('NFS_E_CERT_SECRET')
      }
    } catch (err) {
      console.log('nfse_certificates: NFS_E_CERT_SECRET indisponível, usando fallback:', err)
    }
    try {
      rec.set('password_enc', $security.encrypt(plain, key))
    } catch (err) {
      console.log('nfse_certificates: falha ao cifrar a senha:', err)
      throw new BadRequestError('Não foi possível cifrar a senha do certificado.')
    }
  }
  rec.set('password_plain', '') // campo inexistente no schema: garante descarte

  // 3) metadados — parser PKCS#12 não existe no JSVM (goja); não quebra o
  //    upload. Parte 2 resolve a extração (validade/titular/CNPJ).
  try {
    rec.set('cert_filename', rec.get('cert_filename') || '')
    rec.set('parse_ok', false)
    rec.set(
      'parse_error',
      'Extração de metadados do .pfx não disponível nesta etapa (Parte 2 da transmissão).',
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

  const plain = String(rec.get('password_plain') || '')
  if (plain !== '') {
    let key = FALLBACK_KEY
    try {
      if ($secrets.has('NFS_E_CERT_SECRET')) {
        key = $secrets.get('NFS_E_CERT_SECRET')
      }
    } catch (err) {
      console.log('nfse_certificates: NFS_E_CERT_SECRET indisponível, usando fallback:', err)
    }
    try {
      rec.set('password_enc', $security.encrypt(plain, key))
    } catch (err) {
      console.log('nfse_certificates: falha ao cifrar a senha (update):', err)
      throw new BadRequestError('Não foi possível cifrar a senha do certificado.')
    }
  }
  rec.set('password_plain', '')

  e.next()
}, 'nfse_certificates')
