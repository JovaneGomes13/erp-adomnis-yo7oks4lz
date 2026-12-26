// NFe — 0086: cria a coleção nfe_diag, memória durável da BISSEÇÃO de
// transporte do hook nfe_transmit_route.pb.js. A cada transmissão, o hook
// grava UM registro com o status HTTP de cada teste BISECT 1–9, a variante
// vencedora (se houve) e o texto do DESFECHO — lido por query, imune ao
// truncamento do stream de logs.
//
// IDEMPOTENTE: se a coleção já existir, usa como está (no-op).
// Confina a nfe_diag — NÃO toca em nfe_notes, sales, banks, pdv_*, nfse_*.
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('nfe_diag')
    } catch (errFind) {
      col = null
    }
    if (col) {
      console.log('0086: no-op — coleção nfe_diag já existe')
      return
    }

    const companiesId = app.findCollectionByNameOrId('companies').id

    col = new Collection({
      name: 'nfe_diag',
      type: 'base',
      // Somente usuários autenticados leem; escrita só pelo backend (hooks
      // ignoram API rules) — a coleção é diagnóstica, sem escrita pela API.
      listRule: "@request.auth.id != '' && (@request.auth.company = company || company = '')",
      viewRule: "@request.auth.id != '' && (@request.auth.company = company || company = '')",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'company',
          type: 'relation',
          required: false,
          collectionId: companiesId,
          maxSelect: 1,
        },
        {
          name: 'test',
          type: 'text',
          required: false,
          max: 2000,
        },
        {
          name: 'status',
          type: 'text',
          required: false,
          max: 500,
        },
        {
          name: 'exit',
          type: 'text',
          required: false,
          max: 500,
        },
        {
          name: 'detail',
          type: 'text',
          required: false,
          max: 20000,
        },
        {
          name: 'verdict',
          type: 'text',
          required: false,
          max: 20000,
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
      ],
    })
    app.save(col)
    console.log('0086: coleção nfe_diag criada (company, test, status, exit, detail, verdict)')
  },
  (app) => {
    // down: remove a coleção apenas se existir.
    try {
      const col = app.findCollectionByNameOrId('nfe_diag')
      app.delete(col)
    } catch (errDown) {
      // já não existe — nada a fazer
    }
  },
)
