/**
 * 0056 — Código indicador de operação do cadastro fiscal de SERVIÇO
 * (referência Conta Azul: 'Código indicador de operação', ex. 100301 —
 * Demais serviços, em operações onerosas | Local do domicílio principal do
 * adquirente (3)). Texto em products, junto dos demais fiscal_* (0054).
 *
 * Migration NOVA e idempotente (guard getByName) — nunca editar a 0054.
 */
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('products')

    if (!col.fields.getByName('fiscal_operation_indicator')) {
      col.fields.add(new TextField({ name: 'fiscal_operation_indicator', max: 60 }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('products')
    if (col.fields.getByName('fiscal_operation_indicator')) {
      col.fields.removeByName('fiscal_operation_indicator')
    }
    app.save(col)
  },
)
