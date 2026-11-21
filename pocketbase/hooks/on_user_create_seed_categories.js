onRecordAfterCreateSuccess((e) => {
  const user = e.record
  try {
    // Não duplica se o usuário já tiver categorias (ex.: contas recriadas)
    const existing = $app.findRecordsByFilter(
      'financial_categories',
      "user_id = '" + user.id + "'",
      '',
      1,
      0,
    )
    if (existing.length > 0) {
      e.next()
      return
    }

    const col = $app.findCollectionByNameOrId('financial_categories')
    const createCat = (name, type, parentId = '') => {
      const record = new Record(col)
      record.set('user_id', user.id)
      record.set('name', name)
      record.set('type', type)
      if (parentId) record.set('parent_id', parentId)
      $app.save(record)
      return record.id
    }

    // Plano de contas padrão (mesmo conteúdo da migração 0026)
    const r1 = createCat('1. Receitas', 'Receita')
    const r11 = createCat('1.01 Receitas de Vendas e Serviços', 'Receita', r1)
    createCat('1.01.01 Receitas de Mercadorias', 'Receita', r11)
    createCat('1.01.02 Receitas de Serviços', 'Receita', r11)
    const r12 = createCat('1.02 Receitas Financeiras', 'Receita', r1)
    createCat('1.02.01 Rendimentos de Aplicações', 'Receita', r12)

    const d1 = createCat('2. Despesas', 'Despesa')
    const d11 = createCat('2.01 Despesas Operacionais', 'Despesa', d1)
    createCat('2.01.01 Despesas com Pessoal', 'Despesa', d11)
    createCat('2.01.02 Despesas Administrativas', 'Despesa', d11)
    const d12 = createCat('2.02 Custos e Produtos', 'Despesa', d1)
    createCat('2.02.01 Custo da Mercadoria Vendida', 'Despesa', d12)
    createCat('2.02.02 Matéria Prima', 'Despesa', d12)
    createCat('2.02.03 Consumo', 'Despesa', d12)
    const d13 = createCat('2.03 Impostos e Taxas', 'Despesa', d1)
    createCat('2.03.01 Simples Nacional', 'Despesa', d13)
    createCat('2.03.02 Taxas Bancárias', 'Despesa', d13)
  } catch (err) {
    console.log('Erro ao semear plano de contas para novo usuário:', err)
  }
  e.next()
}, 'users')
