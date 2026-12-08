// No-op IDEMPOTENTE: a coleção pdv_closings nasceu da migration 0063
// (create_pdv_closings), já aplicada. Este arquivo existia como duplicata e
// ficou redundante — garantir a coleção aqui derrubaria o apply com
// "Collection name must be unique (case insensitive)" e bloquearia o commit.
// Mantido apenas como histórico de versão: valida que a coleção existe e está
// completa (completa campos faltantes se houver), sem criar nada.
migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('pdv_closings')
    } catch (_) {
      return // nada a completar: a coleção ainda não existe aqui (cópia nova)
    }
    const need = (name, make) => {
      if (!col.fields.getByName(name)) col.fields.add(make())
    }
    need(
      'user_id',
      () =>
        new RelationField({
          name: 'user_id',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        }),
    )
    need(
      'company',
      () =>
        new RelationField({
          name: 'company',
          collectionId: app.findCollectionByNameOrId('companies').id,
          maxSelect: 1,
        }),
    )
    need('closing_date', () => new DateField({ name: 'closing_date', required: true }))
    need('responsible_name', () => new TextField({ name: 'responsible_name', max: 200 }))
    need('dinheiro', () => new NumberField({ name: 'dinheiro' }))
    need('credito', () => new NumberField({ name: 'credito' }))
    need('debito', () => new NumberField({ name: 'debito' }))
    need('pix', () => new NumberField({ name: 'pix' }))
    need('outros', () => new NumberField({ name: 'outros' }))
    need('total', () => new NumberField({ name: 'total' }))
    need('sales_count', () => new NumberField({ name: 'sales_count', min: 0 }))
    need('notes', () => new TextField({ name: 'notes', max: 500 }))
    need('created', () => new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
    need('updated', () => new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
    if (!col.indexes['idx_pdv_closings_company_date']) {
      col.addIndex('idx_pdv_closings_company_date', true, 'company, closing_date', '')
    }
    app.save(col)
  },
  (app) => {
    // down: nada a desfazer — o up é um garantidor, não um criador.
  },
)
