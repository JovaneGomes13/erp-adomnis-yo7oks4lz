// MULTI-EMPRESA — restauração da empresa padrão (idempotente).
//
// Diagnóstico: a coleção `companies` estava sem campos e sem regras de API
// (db_describe_object mostrava "companies (base)" vazio), então a tela
// "Minha empresa" não conseguia ler nem gravar a empresa do usuário. Todos os
// registros de negócio continuam apontando para o id `hq1lxlnld8bbcmr`.
//
// Esta migração:
// 1) completa o schema de `companies` (name, cnpj, email, phone, endereco, im,
//    active, owner_user, created, updated) — só acrescenta o que falta;
// 2) define as regras de API (leitura/edição só da própria empresa; criação
//    por usuário autenticado; exclusão só por superusuário);
// 3) garante o registro `hq1lxlnld8bbcmr` com os dados da empresa: se não
//    existir, recria com ESSE id; se existir, preenche apenas os campos vazios.
//
// NÃO cria movimentações, NÃO altera saldos, títulos, estoque nem hooks
// financeiros. O campo users.company não é tocado (não há cascade a partir de
// users: owner_user não tem cascadeDelete).
migrate(
  (app) => {
    const COMPANY_ID = 'hq1lxlnld8bbcmr'
    const usersCol = app.findCollectionByNameOrId('users')
    const col = app.findCollectionByNameOrId('companies')

    const addText = (name, max) => {
      if (!col.fields.getByName(name)) {
        col.fields.add(new TextField({ name: name, max: max }))
      }
    }
    addText('name', 200)
    addText('cnpj', 20)
    addText('email', 200)
    addText('phone', 40)
    addText('endereco', 300)
    addText('im', 40)
    if (!col.fields.getByName('active')) {
      col.fields.add(new BoolField({ name: 'active' }))
    }
    if (!col.fields.getByName('owner_user')) {
      col.fields.add(
        new RelationField({ name: 'owner_user', collectionId: usersCol.id, maxSelect: 1 }),
      )
    }
    if (!col.fields.getByName('created')) {
      col.fields.add(new AutodateField({ name: 'created', onCreate: true }))
    }
    if (!col.fields.getByName('updated')) {
      col.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
    }

    // Regras: a empresa é acessada por quem pertence a ela (users.company) ou
    // pelo dono registrado (owner_user).
    col.listRule =
      "@request.auth.id != '' && (@request.auth.company = id || owner_user = @request.auth.id)"
    col.viewRule =
      "@request.auth.id != '' && (@request.auth.company = id || owner_user = @request.auth.id)"
    col.createRule = "@request.auth.id != ''"
    col.updateRule =
      "@request.auth.id != '' && (@request.auth.company = id || owner_user = @request.auth.id)"
    col.deleteRule = null

    app.save(col)

    // Registro da empresa padrão (mesmo id usado por todos os registros de negócio).
    let rec = null
    try {
      rec = app.findRecordById('companies', COMPANY_ID)
    } catch (_) {
      rec = null
    }
    const isNew = !rec
    if (isNew) {
      rec = new Record(col)
      rec.set('id', COMPANY_ID)
    }

    const fill = (field, value) => {
      if (!rec.getString(field)) rec.set(field, value)
    }
    fill('name', 'S2 Contabilidade e Serviços SS Ltda')
    fill('cnpj', '18.991.065/0001-01')
    fill('email', 'jovane.soares@adomnis.com.br')
    fill('endereco', 'Rua Maria Amália, 863 - A, Passaré, Fortaleza - Ceará, CEP 60862-020')
    fill('im', '287688-4')
    if (!rec.getBool('active')) rec.set('active', true)

    app.save(rec)
    console.log('0045: empresa ' + COMPANY_ID + (isNew ? ' recriada' : ' verificada'))
  },
  (app) => {
    // Down: não remove dados da empresa (podem ter sido editados pelo usuário).
  },
)
