// NFS-e — transmissão assistida pelo Emissor Nacional (nfse.gov.br/EmissorNacional):
// a plataforma não permite mTLS/certificado no servidor, então o usuário emite no
// portal gov.br e o ERP registra o resultado. Esta migração acrescenta a nfse_notes:
// - access_key (44 dígitos, chave de acesso da NFS-e autorizada)
// - fiscal_number (número da NFS-e atribuído pelo fisco)
// - authorized_at (data/hora de emissão no fisco)
// - portal_protocol (observação/protocolo livre do portal)
// - novo valor de status: 'autorizada' (green badge; 'transmitida' segue aceito por
//   compatibilidade com registros antigos, tratado como autorizada no frontend)
//
// Idempotente: só acrescenta o campo/valor se ainda não existir. Nada de coleção
// nova, nada de alterar nfse_emitters, sales, accounts_receivable, numeração,
// hooks financeiros, saldos ou conciliação.

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_notes')

    if (!col.fields.getByName('access_key')) {
      col.fields.add(new TextField({ name: 'access_key', max: 44 }))
    }
    if (!col.fields.getByName('fiscal_number')) {
      col.fields.add(new TextField({ name: 'fiscal_number' }))
    }
    if (!col.fields.getByName('authorized_at')) {
      col.fields.add(new DateField({ name: 'authorized_at' }))
    }
    if (!col.fields.getByName('portal_protocol')) {
      col.fields.add(new TextField({ name: 'portal_protocol', max: 500 }))
    }

    const status = col.fields.getByName('status')
    if (status && Array.isArray(status.values) && !status.values.includes('autorizada')) {
      status.values = [...status.values, 'autorizada']
    }

    app.save(col)
  },
  (app) => {
    // Down: remove os campos e o valor novo de status (registros antigos voltam
    // para 'transmitida').
    const col = app.findCollectionByNameOrId('nfse_notes')
    const status = col.fields.getByName('status')
    if (status && Array.isArray(status.values)) {
      status.values = status.values.filter(function (v) {
        return v !== 'autorizada'
      })
    }
    app.save(col)
    for (const name of ['access_key', 'fiscal_number', 'authorized_at', 'portal_protocol']) {
      try {
        col.fields.removeByName(name)
        app.save(col)
      } catch (err) {}
    }
  },
)
