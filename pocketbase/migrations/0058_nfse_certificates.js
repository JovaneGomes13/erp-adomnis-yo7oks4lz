// NFS-e — CERTIFICADO DIGITAL A1 (.pfx) por empresa.
//
// PARTE 1 (apenas cadastro/upload): guarda o arquivo .pfx no storage do
// PocketBase e a SENHA CIFRADA ($security.encrypt com chave derivada do segredo
// NFS_E_CERT_SECRET). A senha NUNCA fica em texto puro e NUNCA sai do backend —
// o campo é hidden (não vai pela API de registros para clientes comuns) e a UI
// só mostra "••••" com botão "trocar".
//
// Campos de metadados (cert_expires_at, cert_subject_cnpj, cert_subject_name)
// são preenchidos pelo hook on_nfse_certificate_create.js quando o .pfx é
// parseável no JSVM; quando não é, ficam vazios e a Parte 2 resolve.
//
// Regras de API: só a própria empresa (ou o dono do registro, legado sem
// company) lista/altera. Nenhum acesso público. O arquivo é 'protected' (serve
// só com token de arquivo válido).
migrate(
  (app) => {
    const usersId = '_pb_users_auth_'
    const companiesId = app.findCollectionByNameOrId('companies').id

    const collection = new Collection({
      name: 'nfse_certificates',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
      viewRule:
        "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.company = company || user_id = @request.auth.id)",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: usersId,
          maxSelect: 1,
        },
        {
          name: 'company',
          type: 'relation',
          required: false,
          collectionId: companiesId,
          maxSelect: 1,
        },
        {
          name: 'cert_file',
          type: 'file',
          required: true,
          maxSelect: 1,
          maxSize: 5242880, // 5 MB — .pfx A1 é pequeno
          protected: true,
          mimeTypes: [
            'application/x-pkcs12',
            'application/pkcs-12',
            'application/pkcs12',
            'application/octet-stream',
          ],
        },
        {
          name: 'cert_filename',
          type: 'text',
          required: false,
          max: 255,
        },
        {
          // SENHA CIFRADA no backend ($security.encrypt). hidden=true: nunca
          // devolvida pela API de registros para o frontend.
          name: 'password_enc',
          type: 'text',
          required: false,
          max: 4096,
          hidden: true,
        },
        // Metadados extraídos do .pfx pelo hook (quando o parse funciona no JSVM);
        // vazios = não extraído (a Parte 2 da transmissão mTLS resolve).
        {
          name: 'cert_expires_at',
          type: 'date',
          required: false,
        },
        {
          name: 'cert_subject_cnpj',
          type: 'text',
          required: false,
          max: 32,
        },
        {
          name: 'cert_subject_name',
          type: 'text',
          required: false,
          max: 255,
        },
        {
          name: 'parse_ok',
          type: 'bool',
          required: false,
        },
        {
          name: 'parse_error',
          type: 'text',
          required: false,
          max: 500,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE UNIQUE INDEX idx_nfse_cert_company ON nfse_certificates (company) WHERE company != ''",
        'CREATE INDEX idx_nfse_cert_user ON nfse_certificates (user_id)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('nfse_certificates')
    app.delete(collection)
  },
)
