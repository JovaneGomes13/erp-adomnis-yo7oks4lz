/**
 * 0054 — Dados fiscais do SERVIÇO (coleção products, item_kind = 'servico').
 *
 * Campos textuais/numéricos diretos + municípios de ISS num JSON por serviço:
 * [{ city, rate, retained, responsible }]. JSON agrupa os impostos por cidade
 * (não há coleção própria nesta rodada — o emissor NFS-e continua como está).
 *
 * Nunca editar migrations anteriores: esta é NOVA e idempotente (guard getByName).
 */
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('products')

    const addText = (name) => {
      if (!col.fields.getByName(name)) {
        col.fields.add(new TextField({ name, max: 60 }))
      }
    }

    addText('fiscal_cnae')
    addText('fiscal_service_code_municipal')
    addText('fiscal_nbs_code')
    addText('fiscal_complementary_municipal_code')
    addText('fiscal_municipal_benefit_id')
    addText('fiscal_lc116_code')
    addText('fiscal_ibs_cbs_operation_code')
    addText('fiscal_simples_activity_code')
    addText('fiscal_tax_classification')
    addText('fiscal_operation_nature')
    addText('fiscal_cost_center')

    if (!col.fields.getByName('fiscal_use_company_cnae')) {
      col.fields.add(new BoolField({ name: 'fiscal_use_company_cnae' }))
    }

    if (!col.fields.getByName('fiscal_iss_cities')) {
      col.fields.add(new JSONField({ name: 'fiscal_iss_cities', maxSize: 2000000 }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('products')
    const names = [
      'fiscal_cnae',
      'fiscal_service_code_municipal',
      'fiscal_nbs_code',
      'fiscal_complementary_municipal_code',
      'fiscal_municipal_benefit_id',
      'fiscal_lc116_code',
      'fiscal_ibs_cbs_operation_code',
      'fiscal_simples_activity_code',
      'fiscal_tax_classification',
      'fiscal_operation_nature',
      'fiscal_cost_center',
      'fiscal_use_company_cnae',
      'fiscal_iss_cities',
    ]
    for (const n of names) {
      const f = col.fields.getByName(n)
      if (f) col.fields.removeByName(n)
    }
    app.save(col)
  },
)
