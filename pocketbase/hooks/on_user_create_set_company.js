// MULTI-EMPRESA: todo usuário novo nasce vinculado à empresa padrão
// "Minha Empresa" (fase 1 do multi-empresa — a criação de empresas/clientes
// com empresa própria fica para a fase de provisionamento/SaaS).
//
// Mesmo padrão do on_user_create_seed_categories.js: onRecordAfterCreateSuccess
// com try/catch em toda lookup — falha NUNCA aborta o e.next() do usuário.
// A migração 0042 faz o backfill dos usuários já existentes.

onRecordAfterCreateSuccess((e) => {
  const user = e.record
  try {
    // Não duplica se o usuário já saiu com company (cadastro futuro com
    // escolha de empresa, por exemplo).
    if (user.get('company')) {
      e.next()
      return
    }
    let defaultCompany = null
    try {
      defaultCompany = $app.findFirstRecordByFilter('companies', "name = 'Minha Empresa'")
    } catch (_) {
      defaultCompany = null
    }
    if (!defaultCompany) {
      // Empresa padrão apagada por engano: recria (idempotente com a 0042).
      const col = $app.findCollectionByNameOrId('companies')
      defaultCompany = new Record(col)
      defaultCompany.set('name', 'Minha Empresa')
      defaultCompany.set('active', true)
      defaultCompany.set('owner_user', user.id)
      $app.save(defaultCompany)
    }
    user.set('company', defaultCompany.id)
    $app.save(user)
  } catch (err) {
    console.log('on_user_create_set_company:', err)
  }
  e.next()
}, 'users')
