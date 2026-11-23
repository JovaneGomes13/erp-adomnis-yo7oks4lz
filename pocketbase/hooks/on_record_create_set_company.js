// MULTI-EMPRESA: ao criar um registro em qualquer coleção de negócio, seta
// `company` = company do usuário autenticado. Mesmo padrão do hook
// on_record_create_set_user.js (que já roda para as mesmas coleções).
//
// Convenções do projeto respeitadas:
// - NUNCA e.set() de campo inexistente no schema (o campo company foi criado
//   pela migração 0042 em todas as coleções listadas aqui).
// - Lookup da company do usuário em try/catch: se falhar (usuário sem
//   company), a criação segue sem company — a regra de API deixa o registro
//   visível pelo user_id, nada é abortado.
// - O campo user_id é setado pelo hook irmão (on_record_create_set_user.js);
//   aqui só company, sem duplicar responsabilidade.

onRecordCreateRequest(
  (e) => {
    if (e.auth) {
      try {
        const user = $app.findRecordById('users', e.auth.id)
        const companyId = user.get('company')
        if (companyId) {
          e.record.set('company', companyId)
        }
      } catch (err) {
        console.log('on_record_create_set_company: lookup da company falhou:', err)
      }
    }
    e.next()
  },
  'customers',
  'products',
  'suppliers',
  'accounts_payable',
  'accounts_receivable',
  'bank_accounts',
  'bank_transactions',
  'sales',
  'sale_items',
  'sellers',
  'financial_categories',
  'nfse_notes',
  'nfse_emitters',
)
