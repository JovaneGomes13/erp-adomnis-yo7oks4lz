/**
 * 0090 — Coleção ibge_municipios (tabela IBGE local da cascata do hook NFe).
 *
 * A v2 do hook (passo 3, 0.0.366) consulta 'ibge_municipios' com os campos
 * uf/nome/codigo, mas a coleção nunca foi criada (404 na API) — a cascata
 * (b) "tabela IBGE local" falhava em silêncio e a de rede usava o endpoint
 * errado. Aqui criamos a coleção E semeamos FORTALEZA/CE (2304400), caso
 * real da empresa de teste (R S Carneiro): a próxima emissão resolve SEM
 * rede, pela (b).
 *
 * Frontend: NÃO usa esta coleção (services/ibge-municipios.ts vai direto à
 * BrasilAPI) — sem impacto no resto do ERP.
 */
migrate(
  (app) => {
    // Idempotente: não recriar se já existe (evita colisão em cópias antigas).
    let col = null
    try {
      col = app.findCollectionByNameOrId('ibge_municipios')
    } catch (_) {
      col = null
    }
    if (!col) {
      col = new Collection({
        name: 'ibge_municipios',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'uf', type: 'text', required: true, min: 2, max: 2 },
          { name: 'nome', type: 'text', required: true, min: 1, max: 120 },
          { name: 'codigo', type: 'text', required: true, min: 7, max: 7 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      col.addIndex('idx_ibge_municipios_uf', false, 'uf', '')
      col.addIndex('idx_ibge_municipios_codigo', true, 'codigo', '')
      app.save(col)
    }

    // Seed idempotente: Fortaleza/CE = 2304400 (empresa de teste).
    try {
      const ja = app.findRecordsByFilter('ibge_municipios', 'codigo = {:c}', '', 1, 0, {
        c: '2304400',
      })
      if (ja.length === 0) {
        const rec = new Record(col)
        rec.set('uf', 'CE')
        rec.set('nome', 'Fortaleza')
        rec.set('codigo', '2304400')
        app.save(rec)
      }
    } catch (_) {}
  },
  (app) => {
    // down: remove apenas os seeds criados aqui; a coleção fica (o hook usa).
    try {
      app.db().newQuery("DELETE FROM ibge_municipios WHERE codigo = '2304400'").execute()
    } catch (_) {}
  },
)
