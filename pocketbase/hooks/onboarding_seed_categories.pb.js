//
// FASE 1 DO ONBOARDING — seed do plano de contas padrão da NOVA empresa.
//
// Chamado pelo frontend após criar a empresa e vincular o usuário (rota
// /onboarding, visível para usuários sem company). Autenticado: o endpoint
// é o "seed" do assistente e só CRIA categorias para uma empresa informada.
// Idempotente: se a empresa já tem categorias próprias, nada é criado
// (protege contra duplo clique também).
//
// Regras do projeto respeitadas: nenhuma declaração top-level referenciada
// dentro de callbacks (JSVM executa callbacks em pool separado) — todo o
// código fica inline no corpo do handler.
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

    // Plano de contas padrão para MEI/ME de comércio e serviços, na MESMA
    // hierarquia já usada pelo ERP (grupos 1. Receitas / 2. Despesas com
    // subgrupos numerados), adaptado ao schema real (name, type
    // Receita|Despesa, parent_id, company).
    //
    // FORMATO OFICIAL aprovado pelo dono do projeto ("pode seguir esse nível
    // hierárquico com as numerações", 4 níveis). CADA nó é gravado com o
    // número prefixado no name e o parent_id re-verificado ANTES do save
    // (guarda de numeração): o pai de um "a.b.c..." sempre tem o prefixo
    // "a.b" — elimina a classe de bug de nó pendurado no grupo errado (p.ex.
    // "2.02.01 Fornecedores / Mercadorias" sob "2.01.03.02 Juros e Multas",
    // que desalinha DRE e fluxo de caixa). Conteúdo: APENAS o plano
    // genérico/hierárquico — nenhuma categoria personalizada de contabilidade
    // de empresa específica (S2: Anuidade CRC, Confraternização, Combustível,
    // Correios, etc.) entra no seed de empresas novas.
    const r1 = createCat('1. Receitas', 'Receita')
    const r11 = createCat('1.01 Receitas de Vendas e Serviços', 'Receita', r1)
    createCat('1.01.01 Vendas de mercadorias', 'Receita', r11)
    createCat('1.01.02 Serviços prestados', 'Receita', r11)
    const r12 = createCat('1.02 Receitas Financeiras', 'Receita', r1)
    createCat('1.02.01 Rendimentos e juros recebidos', 'Receita', r12)
    const r13 = createCat('1.03 Outras Receitas', 'Receita', r1)
    createCat('1.03.01 Reembolsos e indenizações', 'Receita', r13)
    createCat('1.03.02 Vendas de ativos', 'Receita', r13)

    const d1 = createCat('2. Despesas', 'Despesa')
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

    return e.json(200, { created: createdCount, skipped: false })
  },
  $apis.requireAuth(),
)
