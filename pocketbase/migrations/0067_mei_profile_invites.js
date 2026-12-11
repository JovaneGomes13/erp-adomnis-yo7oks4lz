// MODO MEI — versão de teste enxuta do ERP (acesso por link de convite).
//
// 1) companies.profile: 'completa' | 'mei' — controla APENAS a visibilidade do
//    menu (leitura no frontend). BACKFILL: TODAS as empresas existentes viram
//    'completa' — nenhuma conta atual muda de comportamento (a S2
//    hq1lxlnld8bbcmr permanece 'completa').
// 2) companies.trial_started_at: início dos 30 dias grátis das contas MEI.
// 3) mei_invites: convites do dono do ERP para clientes MEI — link público
//    /convite/<token>; o cadastro pela rota pública cria user + empresa
//    profile='mei' (hook mei_invite_register.pb.js).
//
// Idempotente, no padrão da 0065: coleção criada sem fields no construtor e
// campos adicionados via col.fields.add(...) antes do save (o construtor com
// `fields: [...]` derruba o apply com "access rule references field ...").
// NÃO altera saldos, conciliação, títulos, PDV, estoque, NFS-e — nenhum dado
// financeiro é tocado.
migrate(
  (app) => {
    // ---------- 1) companies.profile + companies.trial_started_at ----------
    const companies = app.findCollectionByNameOrId('companies')

    if (!companies.fields.getByName('profile')) {
      companies.fields.add(
        new SelectField({ name: 'profile', values: ['completa', 'mei'], maxSelect: 1 }),
      )
      app.save(companies)
      console.log('0067: campo companies.profile criado')
    }

    if (!companies.fields.getByName('trial_started_at')) {
      const c2 = app.findCollectionByNameOrId('companies')
      c2.fields.add(new DateField({ name: 'trial_started_at' }))
      app.save(c2)
      console.log('0067: campo companies.trial_started_at criado')
    }

    // Backfill idempotente: toda empresa existente é 'completa'. NUNCA muda
    // uma conta que já tenha profile gravado.
    app
      .db()
      .newQuery("UPDATE companies SET profile = 'completa' WHERE profile IS NULL OR profile = ''")
      .execute()
    console.log("0067: backfill companies.profile = 'completa' aplicado (apenas vazios)")

    // ---------- 2) Coleção mei_invites ----------
    let invites
    try {
      invites = app.findCollectionByNameOrId('mei_invites')
    } catch (_) {
      const usersId = '_pb_users_auth_'
      invites = new Collection({
        name: 'mei_invites',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (created_by = @request.auth.id || company = @request.auth.company)",
        viewRule:
          "@request.auth.id != '' && (created_by = @request.auth.id || company = @request.auth.company)",
        createRule: "@request.auth.id != ''",
        updateRule:
          "@request.auth.id != '' && (created_by = @request.auth.id || company = @request.auth.company)",
        deleteRule: null,
      })
      invites.fields.add(new TextField({ name: 'token', required: true, max: 64 }))
      invites.fields.add(new TextField({ name: 'company_name', max: 200 }))
      invites.fields.add(new TextField({ name: 'note', max: 300 }))
      invites.fields.add(new BoolField({ name: 'active' }))
      invites.fields.add(new DateField({ name: 'expires_at' }))
      invites.fields.add(new NumberField({ name: 'used_count' }))
      invites.fields.add(new DateField({ name: 'used_at' }))
      invites.fields.add(
        new RelationField({ name: 'created_by', collectionId: usersId, maxSelect: 1 }),
      )
      invites.fields.add(
        new RelationField({
          name: 'company',
          collectionId: app.findCollectionByNameOrId('companies').id,
          maxSelect: 1,
        }),
      )
      invites.fields.add(new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
      invites.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      invites.addIndex('idx_mei_invites_token', true, 'token', '')
      app.save(invites)
      console.log('0067: coleção mei_invites criada')
    }
  },
  (app) => {
    // down: nada a desfazer — migração de garantia, sem dados a migrar.
  },
)
