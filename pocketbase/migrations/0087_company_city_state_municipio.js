// MUNICÍPIO DO EMITENTE — colunas city/state (+ ibge_code) em companies.
//
// Diagnóstico (db_show_schema 2026-12-27): a coleção `companies` NÃO tinha as
// colunas city/state — o hook nfe_transmit_route.pb.js lê comp.get('city')/
// comp.get('state') (último recurso do emitente, 0.0.351) e recebia '' em
// silêncio → a emissão abortava com "Município do emitente não encontrado na
// tabela IBGE (cidade="", UF="CE")".
//
// Esta migração:
// 1) acrescenta os campos de TEXTO city, state e ibge_code em `companies`
//    (idempotente — só completa o que falta; ibge_code guarda o código IBGE de
//    7 dígitos quando o formulário o resolve, o hook aceita city_code/ibge_code
//    com preferência sobre o lookup por nome);
// 2) backfill da empresa padrão (hq1lxlnld8bbcmr): Fortaleza/CE extraído do
//    endereço legado — os dados reais da empresa (print do usuário).
//
// NÃO cria movimentações, NÃO altera saldos, títulos, estoque, PDV, vendas,
// NFS-e nem hooks — só o schema de companies.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('companies')
    const addText = (name, max) => {
      if (!col.fields.getByName(name)) {
        col.fields.add(new TextField({ name: name, max: max }))
      }
    }
    addText('city', 120)
    addText('state', 2)
    addText('ibge_code', 7)
    app.save(col)

    // Backfill da empresa padrão: Fortaleza/CE (endereço legado confirmado).
    let rec = null
    try {
      rec = app.findRecordById('companies', 'hq1lxlnld8bbcmr')
    } catch (_) {
      rec = null
    }
    if (rec) {
      let touched = false
      if (!String(rec.get('city') || '').trim()) {
        rec.set('city', 'Fortaleza')
        touched = true
      }
      if (!String(rec.get('state') || '').trim()) {
        rec.set('state', 'CE')
        touched = true
      }
      if (!String(rec.get('ibge_code') || '').trim()) {
        rec.set('ibge_code', '2304400')
        touched = true
      }
      if (touched) app.save(rec)
      console.log('0087: empresa padrão hq1lxlnld8bbcmr com city/state/ibge_code preenchidos')
    }
  },
  (app) => {
    // Down: não remove os campos — podem conter dados já cadastrados.
  },
)
