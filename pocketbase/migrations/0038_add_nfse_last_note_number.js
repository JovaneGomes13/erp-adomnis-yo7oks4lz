// Adiciona à coleção nfse_emitters o campo last_note_number (number):
// memória persistente do maior número de NFS-e já emitido por usuário, para a
// numeração sequencial não quebrar quando notas são EXCLUÍDAS (a busca por
// "maior número existente" voltaria a reutilizar o número da nota apagada).
// Idempotente: só cria o campo se ele ainda não existir.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_emitters')
    if (!col.fields.getByName('last_note_number')) {
      col.fields.add(new NumberField({ name: 'last_note_number', onlyInt: true }))
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_emitters')
    if (col.fields.getByName('last_note_number')) {
      col.fields.removeByName('last_note_number')
      app.save(col)
    }
  },
)
