// NFS-e — PARTE 2 (transmissão direta): campo para o XML autorizado devolvido
// pelo Emissor Nacional (nfse.gov.br). A nota já tem access_key / fiscal_number
// / authorized_at (schema original); o XML autorizado fica em xml_autorizado.
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('nfse_notes')
    collection.fields.add(new Field({ type: 'text', name: 'xml_autorizado' }))
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('nfse_notes')
    collection.fields.removeByName('xml_autorizado')
    app.save(collection)
  },
)
