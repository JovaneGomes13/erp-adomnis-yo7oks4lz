//
// FASE 1 DO ONBOARDING — tipo da empresa (comércio/serviços/ambos).
//
// Adiciona o campo select `company_type` à coleção `companies`, escolhido no
// assistente "Criar minha empresa" (roteamento por usuários SEM empresa
// vinculada). Campo opcional: empresas já existentes (S2 Contabilidade,
// Demonstração, Minha Empresa) não são alteradas — o down remove o campo.
//
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('companies')
    if (!col.fields.getByName('company_type')) {
      col.fields.add(
        new SelectField({
          name: 'company_type',
          values: ['comercio', 'servicos', 'ambos'],
          maxSelect: 1,
        }),
      )
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('companies')
    if (col.fields.getByName('company_type')) {
      col.fields.removeByName('company_type')
      app.save(col)
    }
  },
)
