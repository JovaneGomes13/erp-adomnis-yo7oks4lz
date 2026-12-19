// NFe de produto — emissor/config (nfe_emitters) + campos de transmissão em
// nfe_notes. IDEMPOTENTE (mesmo padrão 0072/0074): só adiciona o que falta.
// NÃO toca em sales, accounts_receivable, banks, pdv_* — regra permanente.
migrate(
  (app) => {
    const companiesId = app.findCollectionByNameOrId('companies').id

    // ---------- 1) nfe_emitters (config do emissor NFe por empresa) ----------
    let emitters
    try {
      emitters = app.findCollectionByNameOrId('nfe_emitters')
    } catch {
      emitters = new Collection({ name: 'nfe_emitters', type: 'base' })
      emitters.fields.add(new AutodateField({ name: 'created', onCreate: true }))
      emitters.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      app.save(emitters)
    }
    if (!emitters.fields.getByName('company')) {
      emitters.fields.add(
        new RelationField({
          name: 'company',
          collectionId: companiesId,
          maxSelect: 1,
          required: true,
        }),
      )
    }
    if (!emitters.fields.getByName('ambiente')) {
      emitters.fields.add(
        new SelectField({ name: 'ambiente', values: ['homologacao', 'producao'], maxSelect: 1 }),
      )
    }
    if (!emitters.fields.getByName('serie')) {
      emitters.fields.add(new NumberField({ name: 'serie' }))
    }
    if (!emitters.fields.getByName('proximo_numero')) {
      emitters.fields.add(new NumberField({ name: 'proximo_numero' }))
    }
    if (!emitters.fields.getByName('regime_tributario')) {
      emitters.fields.add(
        new SelectField({
          name: 'regime_tributario',
          values: ['1', '2', '3', '4', '5', '6'],
          maxSelect: 1,
        }),
      )
    }
    if (!emitters.fields.getByName('crt')) {
      emitters.fields.add(new SelectField({ name: 'crt', values: ['1', '2', '3'], maxSelect: 1 }))
    }
    if (!emitters.fields.getByName('ie')) {
      emitters.fields.add(new TextField({ name: 'ie' }))
    }
    if (!emitters.fields.getByName('cst_padrao')) {
      emitters.fields.add(new TextField({ name: 'cst_padrao' }))
    }
    if (!emitters.fields.getByName('csosn_padrao')) {
      emitters.fields.add(new TextField({ name: 'csosn_padrao' }))
    }
    if (!emitters.fields.getByName('origem_padrao')) {
      emitters.fields.add(new TextField({ name: 'origem_padrao' }))
    }
    if (!emitters.fields.getByName('cfop_padrao')) {
      emitters.fields.add(new TextField({ name: 'cfop_padrao' }))
    }
    if (!emitters.fields.getByName('ncm_padrao')) {
      emitters.fields.add(new TextField({ name: 'ncm_padrao' }))
    }
    if (!emitters.fields.getByName('aliquota_icms_padrao')) {
      emitters.fields.add(new NumberField({ name: 'aliquota_icms_padrao' }))
    }
    // Config lida/gravada só pelo backend (rota de transmissão + hooks).
    emitters.listRule = ''
    emitters.viewRule = ''
    emitters.createRule = ''
    emitters.updateRule = ''
    emitters.deleteRule = ''
    app.save(emitters)

    // ---------- 2) campos de transmissão em nfe_notes ----------
    const notes = app.findCollectionByNameOrId('nfe_notes')
    if (!notes.fields.getByName('xml_enviado')) {
      notes.fields.add(new TextField({ name: 'xml_enviado' }))
    }
    if (!notes.fields.getByName('recibo_numero')) {
      notes.fields.add(new TextField({ name: 'recibo_numero' }))
    }
    if (!notes.fields.getByName('protocolo')) {
      notes.fields.add(new TextField({ name: 'protocolo' }))
    }
    if (!notes.fields.getByName('protocolo_data')) {
      notes.fields.add(new DateField({ name: 'protocolo_data' }))
    }
    if (!notes.fields.getByName('motivo_rejeicao')) {
      notes.fields.add(new TextField({ name: 'motivo_rejeicao' }))
    }
    if (!notes.fields.getByName('codigo_rejeicao')) {
      notes.fields.add(new TextField({ name: 'codigo_rejeicao' }))
    }
    if (!notes.fields.getByName('ambiente')) {
      notes.fields.add(
        new SelectField({ name: 'ambiente', values: ['homologacao', 'producao'], maxSelect: 1 }),
      )
    }
    if (!notes.fields.getByName('numero_tentativas')) {
      notes.fields.add(new NumberField({ name: 'numero_tentativas' }))
    }
    app.save(notes)
  },
  (app) => {
    try {
      const notes = app.findCollectionByNameOrId('nfe_notes')
      notes.fields.removeByName('numero_tentativas')
      notes.fields.removeByName('ambiente')
      notes.fields.removeByName('codigo_rejeicao')
      notes.fields.removeByName('motivo_rejeicao')
      notes.fields.removeByName('protocolo_data')
      notes.fields.removeByName('protocolo')
      notes.fields.removeByName('recibo_numero')
      notes.fields.removeByName('xml_enviado')
      app.save(notes)
    } catch {}
    try {
      app.deleteCollection(app.findCollectionByNameOrId('nfe_emitters'))
    } catch {}
  },
)
