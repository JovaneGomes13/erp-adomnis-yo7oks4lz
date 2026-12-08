// Modelo de caixas e sessões do PDV (padrão de varejo), IDEMPOTENTE:
// - pdv_caixas: cadastro de terminais/caixas da loja
// - pdv_sessions: sessão de caixa (abertura → sangria/suprimento → fechamento)
// - pdv_session_moves: movimentos de sangria/suprimento da sessão
// - sales.session_id: vínculo opcional da venda do PDV com a sessão aberta
// NÃO mexe em pdv_closings (nasceu na 0063/0064, coleção viva), Financeiro,
// Bancos, saldos, conciliação, títulos ou estoque.
migrate(
  (app) => {
    const companiesId = app.findCollectionByNameOrId('companies').id
    const usersId = '_pb_users_auth_'

    // ---------- pdv_caixas ----------
    let caixas
    try {
      caixas = app.findCollectionByNameOrId('pdv_caixas')
    } catch (_) {
      caixas = new Collection({
        name: 'pdv_caixas',
        type: 'base',
        listRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        viewRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        deleteRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
      })
      caixas.fields.add(new TextField({ name: 'nome', required: true, max: 120 }))
      caixas.fields.add(new TextField({ name: 'descricao', max: 300 }))
      caixas.fields.add(new BoolField({ name: 'ativo' }))
      caixas.fields.add(
        new RelationField({
          name: 'company',
          required: true,
          collectionId: companiesId,
          maxSelect: 1,
        }),
      )
      caixas.fields.add(new RelationField({ name: 'user_id', collectionId: usersId, maxSelect: 1 }))
      caixas.fields.add(new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
      caixas.fields.add(new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
      caixas.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      caixas.addIndex('idx_pdv_caixas_company', false, 'company', '')
      app.save(caixas)
      caixas = app.findCollectionByNameOrId('pdv_caixas')
    }

    // ---------- pdv_sessions ----------
    let sessions
    try {
      sessions = app.findCollectionByNameOrId('pdv_sessions')
    } catch (_) {
      sessions = new Collection({
        name: 'pdv_sessions',
        type: 'base',
        listRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        viewRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        deleteRule: null,
      })
      sessions.fields.add(
        new RelationField({
          name: 'caixa',
          required: true,
          collectionId: app.findCollectionByNameOrId('pdv_caixas').id,
          maxSelect: 1,
        }),
      )
      sessions.fields.add(
        new RelationField({ name: 'operador', collectionId: usersId, maxSelect: 1 }),
      )
      sessions.fields.add(
        new SelectField({
          name: 'status',
          required: true,
          values: ['aberta', 'fechada'],
          maxSelect: 1,
        }),
      )
      sessions.fields.add(new NumberField({ name: 'fundo_troco' }))
      sessions.fields.add(new DateField({ name: 'aberto_em' }))
      sessions.fields.add(new DateField({ name: 'fechado_em' }))
      sessions.fields.add(new JSONField({ name: 'valores_contados', maxSize: 2000000 }))
      sessions.fields.add(new NumberField({ name: 'diferenca' }))
      sessions.fields.add(new TextField({ name: 'observacoes', max: 500 }))
      sessions.fields.add(
        new RelationField({
          name: 'company',
          required: true,
          collectionId: companiesId,
          maxSelect: 1,
        }),
      )
      sessions.fields.add(new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
      sessions.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      // Um caixa só tem UMA sessão aberta (parcial no status "aberta").
      sessions.addIndex('idx_pdv_sessions_caixa_aberta', true, 'caixa', "status = 'aberta'")
      app.save(sessions)
      sessions = app.findCollectionByNameOrId('pdv_sessions')
    }

    // ---------- pdv_session_moves ----------
    let moves
    try {
      moves = app.findCollectionByNameOrId('pdv_session_moves')
    } catch (_) {
      moves = new Collection({
        name: 'pdv_session_moves',
        type: 'base',
        listRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        viewRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != "" && (@request.auth.company = company || company = "")',
        deleteRule: null,
      })
      moves.fields.add(
        new RelationField({
          name: 'session',
          required: true,
          collectionId: sessions.id,
          maxSelect: 1,
        }),
      )
      moves.fields.add(
        new SelectField({
          name: 'tipo',
          required: true,
          values: ['sangria', 'suprimento'],
          maxSelect: 1,
        }),
      )
      moves.fields.add(new NumberField({ name: 'valor', required: true }))
      moves.fields.add(new TextField({ name: 'motivo', max: 300 }))
      moves.fields.add(new RelationField({ name: 'user_id', collectionId: usersId, maxSelect: 1 }))
      moves.fields.add(
        new RelationField({
          name: 'company',
          required: true,
          collectionId: companiesId,
          maxSelect: 1,
        }),
      )
      moves.fields.add(new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
      moves.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      moves.addIndex('idx_pdv_session_moves_session', false, 'session', '')
      app.save(moves)
      moves = app.findCollectionByNameOrId('pdv_session_moves')
    }

    // ---------- sales.session_id (opcional, não quebra vendas antigas) ----------
    const sales = app.findCollectionByNameOrId('sales')
    if (!sales.fields.getByName('session_id')) {
      sales.fields.add(
        new RelationField({
          name: 'session_id',
          collectionId: sessions.id,
          maxSelect: 1,
        }),
      )
      app.save(sales)
    }
  },
  (app) => {
    // down: nada a desfazer — migração de garantia, sem dados a migrar.
  },
)
