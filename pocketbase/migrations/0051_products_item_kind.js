//
// PRODUTOS E SERVIÇOS — novos campos na coleção products:
//   item_kind (select produto|servico)  → serviço NÃO mexe em estoque
//   revenue_category_id (relation → financial_categories)
//     → categoria de receita do serviço (alimenta DRE/fluxo de caixa)
//
// Impacto: nenhuma linha existente é alterada (campos novos, opcionais —
// ausentes = 'produto', comportamento atual preservado). Estoque, conciliação,
// contas a pagar/receber, dashboard e DRE não dependem destes campos.
// Down: remove os dois campos.
//
migrate(
  (app) => {
    const products = app.findCollectionByNameOrId('products')

    if (!products.fields.getByName('item_kind')) {
      products.fields.add(
        new SelectField({
          name: 'item_kind',
          values: ['produto', 'servico'],
          maxSelect: 1,
        }),
      )
    }

    if (!products.fields.getByName('revenue_category_id')) {
      products.fields.add(
        new RelationField({
          name: 'revenue_category_id',
          collectionId: app.findCollectionByNameOrId('financial_categories').id,
          maxSelect: 1,
          cascadeDelete: false,
        }),
      )
    }

    app.save(products)
  },
  (app) => {
    const products = app.findCollectionByNameOrId('products')
    if (products.fields.getByName('item_kind')) products.fields.removeByName('item_kind')
    if (products.fields.getByName('revenue_category_id'))
      products.fields.removeByName('revenue_category_id')
    app.save(products)
  },
)
