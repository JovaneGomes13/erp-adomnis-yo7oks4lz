// MODO MEI — FIX da 0067 (que nunca chegou a ser aplicada: o registro fantasma
// travou o ciclo de migrations e a coleção/parametros nunca nasceram).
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
// CAUSA DA FALHA ORIGINAL: regras de acesso citando campos ainda não
// declarados. Aqui a coleção nasce SEM rules, recebe TODOS os campos via
// fields.add(...) e SÓ ENTÃO recebe as rules — ordem validada pelo backend.
// Idempotente: cada etapa é protegida (getByName / findCollectionByNameOrId).
migrate(
  (app) => {
    // ---------- 1) companies.profile + companies.trial_started_at ----------
    const companies = app.findCollectionByNameOrId('companies')

    if (!companies.fields.getByName('profile')) {
      companies.fields.add(
        new SelectField({ name: 'profile', values: ['completa', 'mei'], maxSelect: 1 }),
      )
      app.save(companies)
      console.log('0068: campo companies.profile criado')
    }

    if (!companies.fields.getByName('trial_started_at')) {
      const c2 = app.findCollectionByNameOrId('companies')
      c2.fields.add(new DateField({ name: 'trial_started_at' }))
      app.save(c2)
      console.log('0068: campo companies.trial_started_at criado')
    }

    // Backfill idempotente: toda empresa existente é 'completa'. NUNCA muda
    // uma conta que já tenha profile gravado (ex.: MEIs criados por convite).
    app
      .db()
      .newQuery("UPDATE companies SET profile = 'completa' WHERE profile IS NULL OR profile = ''")
      .execute()
    console.log("0068: backfill companies.profile = 'completa' aplicado (apenas vazios)")

    // ---------- 2) Coleção mei_invites ----------
    let invites = null
    try {
      invites = app.findCollectionByNameOrId('mei_invites')
    } catch (_) {
      invites = null
    }

    if (!invites) {
      // Coleção sem NENHUMA rule no construtor: rules só depois dos campos.
      invites = new Collection({ name: 'mei_invites', type: 'base' })

      invites.fields.add(new TextField({ name: 'token', required: true, max: 64 }))
      invites.fields.add(new TextField({ name: 'company_name', max: 200 }))
      invites.fields.add(new TextField({ name: 'note', max: 300 }))
      invites.fields.add(new BoolField({ name: 'active' }))
      invites.fields.add(new DateField({ name: 'expires_at' }))
      invites.fields.add(new NumberField({ name: 'used_count' }))
      invites.fields.add(new DateField({ name: 'used_at' }))
      invites.fields.add(
        new RelationField({ name: 'created_by', collectionId: '_pb_users_auth_', maxSelect: 1 }),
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
      app.save(invites)
      console.log('0068: coleção mei_invites criada com todos os campos')
    }

    // Garantia extra (idempotente): qualquer campo faltante em coleção pré-existente.
    if (!invites.fields.getByName('token')) {
      invites.fields.add(new TextField({ name: 'token', required: true, max: 64 }))
      app.save(invites)
    }
    if (!invites.fields.getByName('company_name')) {
      invites.fields.add(new TextField({ name: 'company_name', max: 200 }))
      app.save(invites)
    }
    if (!invites.fields.getByName('note')) {
      invites.fields.add(new TextField({ name: 'note', max: 300 }))
      app.save(invites)
    }
    if (!invites.fields.getByName('active')) {
      invites.fields.add(new BoolField({ name: 'active' }))
      app.save(invites)
    }
    if (!invites.fields.getByName('expires_at')) {
      invites.fields.add(new DateField({ name: 'expires_at' }))
      app.save(invites)
    }
    if (!invites.fields.getByName('used_count')) {
      invites.fields.add(new NumberField({ name: 'used_count' }))
      app.save(invites)
    }
    if (!invites.fields.getByName('used_at')) {
      invites.fields.add(new DateField({ name: 'used_at' }))
      app.save(invites)
    }
    if (!invites.fields.getByName('created_by')) {
      invites.fields.add(
        new RelationField({ name: 'created_by', collectionId: '_pb_users_auth_', maxSelect: 1 }),
      )
      app.save(invites)
    }
    if (!invites.fields.getByName('company')) {
      invites.fields.add(
        new RelationField({
          name: 'company',
          collectionId: app.findCollectionByNameOrId('companies').id,
          maxSelect: 1,
        }),
      )
      app.save(invites)
    }
    if (!invites.fields.getByName('created')) {
      invites.fields.add(new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
      app.save(invites)
    }
    if (!invites.fields.getByName('updated')) {
      invites.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      app.save(invites)
    }

    // ---------- 3) Rules por ÚLTIMO (campos já declarados) ----------
    const rule =
      "@request.auth.id != '' && (created_by = @request.auth.id || company = @request.auth.company)"
    if (invites.listRule !== rule) {
      invites.listRule = rule
      invites.viewRule = rule
      invites.createRule = "@request.auth.id != ''"
      invites.updateRule = rule
      invites.deleteRule = null
      app.save(invites)
      console.log('0068: rules da mei_invites aplicadas')
    }

    // Índice único de token (idempotente via addIndex).
    invites.addIndex('idx_mei_invites_token', true, 'token', '')
    app.save(invites)
    console.log('0068: índice idx_mei_invites_token garantido')
  },
  (app) => {
    // down: nada a desfazer — migração de garantia, sem dados a migrar.
  },
)
