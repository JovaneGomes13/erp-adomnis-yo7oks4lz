//
// PRODUTOS E SERVIÇOS — adaptação do plano de contas ao TIPO de empresa.
//
// O endpoint onboarding/seed-categories agora recebe company_type no body
// (servicos | comercio | ambos, do select do assistente /onboarding) e semeia
// a variante correspondente. Sem company_type no body → variante "ambos"
// (plano completo, compatível com chamadas antigas).
//
// EMPRESAS EXISTENTES NÃO SÃO TOCADAS: o seed continua idempotente — se a
// empresa já tem QUALQUER categoria própria, sai sem criar nada. A S2
// (hq1lxlnld8bbcmr) e a Teste2 jamais passam por aqui (têm categorias).
//
// Guarda de numeração (0.0.151) mantida: nó numerado fora do pai da própria
// numeração derruba a chamada com BadRequestError — árvore nunca torta.
//
routerAdd(
  'POST',
  '/backend/v1/adomnis/onboarding/seed-categories',
  (e) => {
    const info = e.requestInfo()
    const body = info.body || {}
    const companyId = body.company_id || ''
    if (!companyId) {
      throw new BadRequestError('company_id é obrigatório')
    }
    const companyType = body.company_type || 'ambos'

    // Empresa precisa existir (o id chega da tela que acabou de criá-la).
    let company = null
    try {
      company = $app.findRecordById('companies', companyId)
    } catch (_) {
      throw new NotFoundError('Empresa não encontrada')
    }

    // Idempotência: com categorias já vinculadas a ESTA empresa, sai sem criar
    // nada (protege contra duplo clique/submissão duplicada do assistente).
    const existing = $app.findRecordsByFilter(
      'financial_categories',
      "company = '" + companyId + "'",
      '',
      1,
      0,
    )
    if (existing.length > 0) {
      return e.json(200, { created: 0, skipped: true })
    }

    let createdCount = 0
    const col = $app.findCollectionByNameOrId('financial_categories')

    // Guarda de numeração: valida ANTES de gravar que o nó numerado está
    // pendurado no pai da numeração correta (pai de "a.b.c" tem prefixo
    // "a.b"; raízes "a." e grupos "a.b" podem ficar na raiz). Qualquer nó
    // fora da sua numeração quebra a chamada, não envenena o plano.
    const numberingPrefixOf = (name) => {
      const m = /^(\d+(?:\.\d+)*)\.?\s/.exec(name || '')
      return m ? m[1] : ''
    }
    const createCat = (name, type, parentId) => {
      if (parentId) {
        let parentName = ''
        try {
          parentName = $app.findRecordById('financial_categories', parentId).getString('name')
        } catch (_) {
          throw new BadRequestError('Categoria pai não encontrada para "' + name + '"')
        }
        const parentCode = numberingPrefixOf(parentName)
        const childCode = numberingPrefixOf(name)
        if (childCode && parentCode) {
          const childParts = childCode.split('.')
          const expectedParentCode = childParts.slice(0, -1).join('.')
          if (parentCode !== expectedParentCode) {
            throw new BadRequestError(
              'Plano de contas inválido: "' +
                name +
                '" (' +
                childCode +
                ') não pode ser filha de "' +
                parentName +
                '" (' +
                parentCode +
                ')',
            )
          }
        }
      }

      const record = new Record(col)
      record.set('company', companyId)
      record.set('name', name)
      record.set('type', type)
      if (parentId) record.set('parent_id', parentId)
      $app.save(record)
      createdCount++
      return record.id
    }

    // Raiz comum às variantes.
    const r1 = createCat('1. Receitas', 'Receita')
    const d1 = createCat('2. Despesas', 'Despesa')

    if (companyType === 'servicos') {
      // VARIANTE SERVIÇOS: receita de serviços em destaque; sem custo de
      // mercadorias; despesas operacionais enxutas.
      const r11 = createCat('1.01 Receitas de Serviços', 'Receita', r1)
      createCat('1.01.01 Serviços prestados', 'Receita', r11)
      createCat('1.01.01.01 Serviços contínuos', 'Receita', r11)
      createCat('1.01.01.02 Serviços eventuais', 'Receita', r11)
      const r12 = createCat('1.02 Receitas Financeiras', 'Receita', r1)
      createCat('1.02.01 Rendimentos e juros recebidos', 'Receita', r12)
      const r13 = createCat('1.03 Outras Receitas', 'Receita', r1)
      createCat('1.03.01 Reembolsos e indenizações', 'Receita', r13)
      createCat('1.03.02 Vendas de ativos', 'Receita', r13)

      const d21 = createCat('2.01 Despesas Operacionais', 'Despesa', d1)
      const d211 = createCat('2.01.01 Despesas com Pessoal', 'Despesa', d21)
      createCat('2.01.01.01 Salários e Pró-labore', 'Despesa', d211)
      createCat('2.01.01.02 Encargos e Benefícios', 'Despesa', d211)
      const d212 = createCat('2.01.02 Despesas Administrativas', 'Despesa', d21)
      createCat('2.01.02.01 Aluguel', 'Despesa', d212)
      createCat('2.01.02.02 Água, Luz e Telefone', 'Despesa', d212)
      createCat('2.01.02.03 Internet', 'Despesa', d212)
      createCat('2.01.02.04 Marketing', 'Despesa', d212)
      createCat('2.01.02.05 Transporte', 'Despesa', d212)
      const d213 = createCat('2.01.03 Despesas Financeiras', 'Despesa', d21)
      createCat('2.01.03.01 Tarifas Bancárias', 'Despesa', d213)
      createCat('2.01.03.02 Juros e Multas', 'Despesa', d213)
      const d23 = createCat('2.03 Impostos e Taxas', 'Despesa', d1)
      createCat('2.03.01 Impostos sobre Serviços', 'Despesa', d23)
      const d24 = createCat('2.04 Outras Obrigações', 'Despesa', d1)
      createCat('2.04.01 Outras Despesas', 'Despesa', d24)

      return e.json(200, { created: createdCount, skipped: false, variant: 'servicos' })
    }

    // VARIANTE COMÉRCIO (comercio | ambos | sem tipo no body): o plano
    // oficial aprovado pelo dono (0.0.151), com custo de mercadorias.
    const r11 = createCat('1.01 Receitas de Vendas e Serviços', 'Receita', r1)
    createCat('1.01.01 Vendas de mercadorias', 'Receita', r11)
    createCat('1.01.02 Serviços prestados', 'Receita', r11)
    const r12 = createCat('1.02 Receitas Financeiras', 'Receita', r1)
    createCat('1.02.01 Rendimentos e juros recebidos', 'Receita', r12)
    const r13 = createCat('1.03 Outras Receitas', 'Receita', r1)
    createCat('1.03.01 Reembolsos e indenizações', 'Receita', r13)
    createCat('1.03.02 Vendas de ativos', 'Receita', r13)

    const d21 = createCat('2.01 Despesas Operacionais', 'Despesa', d1)
    const d211 = createCat('2.01.01 Despesas com Pessoal', 'Despesa', d21)
    createCat('2.01.01.01 Salários e Pró-labore', 'Despesa', d211)
    createCat('2.01.01.02 Encargos e Benefícios', 'Despesa', d211)
    const d212 = createCat('2.01.02 Despesas Administrativas', 'Despesa', d21)
    createCat('2.01.02.01 Aluguel', 'Despesa', d212)
    createCat('2.01.02.02 Água, Luz e Telefone', 'Despesa', d212)
    createCat('2.01.02.03 Internet', 'Despesa', d212)
    createCat('2.01.02.04 Marketing', 'Despesa', d212)
    createCat('2.01.02.05 Transporte', 'Despesa', d212)
    const d213 = createCat('2.01.03 Despesas Financeiras', 'Despesa', d21)
    createCat('2.01.03.01 Tarifas Bancárias', 'Despesa', d213)
    createCat('2.01.03.02 Juros e Multas', 'Despesa', d213)
    const d22 = createCat('2.02 Custos e Produtos', 'Despesa', d1)
    createCat('2.02.01 Fornecedores / Mercadorias', 'Despesa', d22)
    const d23 = createCat('2.03 Impostos e Taxas', 'Despesa', d1)
    createCat('2.03.01 Impostos sobre Vendas', 'Despesa', d23)
    const d24 = createCat('2.04 Outras Obrigações', 'Despesa', d1)
    createCat('2.04.01 Outras Despesas', 'Despesa', d24)

    return e.json(200, { created: createdCount, skipped: false, variant: 'comercio' })
  },
  $apis.requireAuth(),
)
