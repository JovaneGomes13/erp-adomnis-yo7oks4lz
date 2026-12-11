// ============================================================================
// MODO MEI — REGISTRO PÚBLICO POR LINK DE CONVITE (POST /backend/v1/mei/invite)
// ============================================================================
// O dono do ERP (Jovane) gera um link /convite/<token> e envia ao cliente. Esta
// rota pública recebe { token, name, email, password, cnpj } e:
//   1) valida o convite (existe, ativo, não expirado — expires_at);
//   2) cria a empresa com profile='mei' e trial_started_at=agora (30 dias);
//   3) cria o usuário do cliente vinculado (users.company = empresa nova);
//   4) semeia o plano de contas ENXUTO do MEI (variante "mei" abaixo);
//   5) incrementa used_count/used_at no convite.
// Autentica a sessão recém-criada (authWithPassword) no FRONTEND — aqui só
// criamos os registros (rota pública, sem $apis.requireAuth).
//
// JSVM: NADA de declarações top-level fora do callback (Hook scoping error) —
// todo o código fica inline no corpo do callback.
// ============================================================================

routerAdd(
  // GET com ?token= — valida um convite ANTES do cadastro (rota pública): a
  // página de aceite mostra "convite válido/expirado/desativado" sem enviar
  // nada de credencial. Retorna os dados não sensíveis do convite.
  'GET',
  '/backend/v1/mei/invite',
  (e) => {
    const fail = (status, code, msg) => e.json(status, { code: code, error: msg })
    try {
      const q = e.requestInfo().query || {}
      const token = String(q.token || '').trim()
      if (!token) return fail(400, 'NO_TOKEN', 'Link de convite inválido.')

      let invite = null
      try {
        invite = $app.findFirstRecordByFilter('mei_invites', 'token = {:t}', { t: token })
      } catch (_) {
        invite = null
      }
      if (!invite) return fail(404, 'INVITE_NOT_FOUND', 'Convite não encontrado.')
      if (!invite.getBool('active'))
        return fail(400, 'INVITE_INACTIVE', 'Este convite foi desativado.')

      const expiresAt = String(invite.get('expires_at') || '')
      if (expiresAt) {
        const exp = new Date(expiresAt).getTime()
        if (!isNaN(exp) && exp < Date.now())
          return fail(400, 'INVITE_EXPIRED', 'Este convite expirou.')
      }

      return e.json(200, {
        ok: true,
        company_name: String(invite.get('company_name') || ''),
        note: String(invite.get('note') || ''),
      })
    } catch (err) {
      console.log('mei/invite (GET): erro — ' + err)
      return fail(500, 'INTERNAL', 'Erro ao validar o convite.')
    }
  },
)

routerAdd(
  'POST',
  '/backend/v1/mei/invite-register',
  (e) => {
    const fail = (status, code, msg) => e.json(status, { code: code, error: msg })

    try {
      const info = e.requestInfo()
      const body = (info && info.body) || {}

      const token = String(body.token || '').trim()
      const name = String(body.name || '').trim()
      const email = String(body.email || '')
        .trim()
        .toLowerCase()
      const password = String(body.password || '')
      const cnpj = String(body.cnpj || '').trim()
      // Nome da PESSOA (opcional) — separado do nome do negócio/empresa.
      const personName = String(body.person_name || '').trim()

      if (!token) return fail(400, 'NO_TOKEN', 'Link de convite inválido.')
      if (!name || name.length < 2)
        return fail(400, 'NO_NAME', 'Informe o nome da empresa (mínimo 2 letras).')
      if (!email || email.indexOf('@') < 1)
        return fail(400, 'NO_EMAIL', 'Informe um e-mail válido.')
      if (password.length < 8)
        return fail(400, 'WEAK_PASSWORD', 'A senha precisa ter pelo menos 8 caracteres.')

      // ---- 1) Valida o convite --------------------------------------------
      let invite = null
      try {
        invite = $app.findFirstRecordByFilter('mei_invites', 'token = {:t}', { t: token })
      } catch (err) {
        invite = null
      }
      if (!invite) {
        return fail(404, 'INVITE_NOT_FOUND', 'Convite não encontrado. Confira o link recebido.')
      }
      if (!invite.getBool('active')) {
        return fail(400, 'INVITE_INACTIVE', 'Este convite foi desativado pelo dono do ERP.')
      }
      const expiresAt = String(invite.get('expires_at') || '')
      if (expiresAt) {
        const exp = new Date(expiresAt).getTime()
        if (!isNaN(exp) && exp < Date.now()) {
          return fail(400, 'INVITE_EXPIRED', 'Este convite expirou. Peça um novo link ao dono.')
        }
      }

      // ---- 2) E-mail já cadastrado? ---------------------------------------
      try {
        $app.findFirstRecordByFilter('users', 'email = {:em}', { em: email })
        return fail(400, 'EMAIL_TAKEN', 'Já existe uma conta com este e-mail. Faça login.')
      } catch (_) {
        // não achou usuário — segue o cadastro
      }

      // ---- 3) Empresa MEI (profile='mei', trial_started_at=agora) ---------
      const companiesCol = $app.findCollectionByNameOrId('companies')
      const company = new Record(companiesCol)
      company.set('name', name)
      company.set('cnpj', cnpj)
      company.set('active', true)
      company.set('profile', 'mei')
      // Início do trial de 30 dias: agora, no fuso do servidor (UTC).
      company.set('trial_started_at', new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z')
      $app.save(company)

      // ---- 4) Usuário do cliente MEI vinculado à empresa nova -------------
      const usersCol = $app.findCollectionByNameOrId('users')
      const user = new Record(usersCol)
      user.set('email', email)
      user.set('name', personName || name)
      user.set('password', password)
      user.set('company', company.id)
      $app.save(user)

      // ---- 5) Plano de contas ENXUTO do MEI -------------------------------
      // Raízes mínimas: receita de vendas, despesas básicas e imposto MEI.
      const catsCol = $app.findCollectionByNameOrId('financial_categories')
      const createCat = (catName, type, parentId) => {
        const cat = new Record(catsCol)
        cat.set('company', company.id)
        cat.set('user_id', user.id)
        cat.set('name', catName)
        cat.set('type', type)
        if (parentId) cat.set('parent_id', parentId)
        $app.save(cat)
        return cat.id
      }
      const r1 = createCat('1. Receitas', 'Receita')
      const r11 = createCat('1.01 Receitas de Vendas', 'Receita', r1)
      createCat('1.01.01 Vendas de mercadorias', 'Receita', r11)
      const d1 = createCat('2. Despesas', 'Despesa')
      const d21 = createCat('2.01 Despesas Operacionais', 'Despesa', d1)
      createCat('2.01.01 Fornecedores / Mercadorias', 'Despesa', d21)
      createCat('2.01.02 Aluguel', 'Despesa', d21)
      createCat('2.01.03 Água, Luz e Telefone', 'Despesa', d21)
      createCat('2.01.04 Transporte', 'Despesa', d21)
      const d22 = createCat('2.02 Impostos', 'Despesa', d1)
      createCat('2.02.01 DAS-MEI', 'Despesa', d22)

      // ---- 6) Marca o convite como usado ----------------------------------
      invite.set('used_count', Number(invite.get('used_count') || 0) + 1)
      invite.set('used_at', new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z')
      // Guarda no convite qual empresa nasceu dele (painel do dono do ERP).
      invite.set('company_name', name)
      invite.set('company', company.id)
      $app.save(invite)

      return e.json(200, {
        ok: true,
        company_id: company.id,
        user_id: user.id,
        trial_days: 30,
        categories_created: 11,
      })
    } catch (err) {
      console.log('mei/invite-register: erro inesperado — ' + err)
      return e.json(500, {
        code: 'INTERNAL',
        error: 'Não foi possível concluir o cadastro. Tente novamente ou contate o suporte.',
      })
    }
  },
  // sem $apis.requireAuth() — rota pública do link de convite
)
