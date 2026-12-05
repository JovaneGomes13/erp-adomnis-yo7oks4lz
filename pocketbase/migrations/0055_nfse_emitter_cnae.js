/**
 * 0055 — nfse_emitters.cnae: CNAE principal da empresa emissora (fonte do
 * toggle 'Utilizar o CNAE principal — Dados Empresa' do cadastro de serviço).
 * Idempotente.
 */
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_emitters')
    if (!col.fields.getByName('cnae')) {
      col.fields.add(new TextField({ name: 'cnae', max: 20 }))
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_emitters')
    const f = col.fields.getByName('cnae')
    if (f) col.fields.removeByName('cnae')
    app.save(col)
  },
)
