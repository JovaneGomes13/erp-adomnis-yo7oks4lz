// NFS-e — 0060: recria o campo password_enc em nfse_certificates.
//
// A migration 0058 declarava o campo, mas ele não chegou à coleção ativa
// (campo hidden descartado silenciosamente no apply — cf. diagnóstico da
// 0.0.177: POST /backend/v1/nfse/transmit devolve 400 NO_PASSWORD para todo
// certificado, pois password_enc nunca é gravado). Esta migration é IDEMPOTENTE:
// só adiciona o campo quando ele não existe.
//
// Em um banco vazio (replay de cópia/template), a 0058 pode ter criado a
// coleção sem o campo — e então esta migration o adiciona. Se a 0058 vier a
// funcionar lá, aqui é no-op (guard !fields.getByName).
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_certificates')
    if (!col.fields.getByName('password_enc')) {
      col.fields.add(
        new TextField({
          name: 'password_enc',
          max: 4096,
          hidden: true,
        }),
      )
      app.save(col)
      console.log('migration 0060: campo password_enc adicionado a nfse_certificates')
    } else {
      console.log('migration 0060: password_enc já existe em nfse_certificates — nada a fazer')
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_certificates')
    if (col.fields.getByName('password_enc')) {
      col.fields.removeByName('password_enc')
      app.save(col)
    }
  },
)
