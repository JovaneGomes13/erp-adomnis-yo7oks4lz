// Adiciona campos fiscais à coleção sales, enviados pelo formulário
// "Nova venda de serviços" (NovaVendaServicoModal) e usados como default
// na emissão da NFS-e.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('sales')
    if (!col.fields.getByName('natureza_operacao')) {
      col.fields.add(new TextField({ name: 'natureza_operacao', max: 255 }))
    }
    if (!col.fields.getByName('observacoes_fiscais')) {
      col.fields.add(new TextField({ name: 'observacoes_fiscais', max: 2000 }))
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('sales')
    for (const f of ['natureza_operacao', 'observacoes_fiscais']) {
      const field = col.fields.getByName(f)
      if (field) col.fields.removeByName(f)
    }
    app.save(col)
  },
)
