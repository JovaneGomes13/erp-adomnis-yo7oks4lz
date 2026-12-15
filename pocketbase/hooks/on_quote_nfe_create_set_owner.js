// MULTI-EMPRESA + OWN-USER: coleções novas do grupo Vendas de Produtos.
// Mesmo padrão dos hooks irmãos (on_record_create_set_user.js /
// on_record_create_set_company.js), estendido para `quotes`, `quote_items` e
// `nfe_notes` (0072/0074), que não entraram nas listas originais. Sem
// declarações top-level (convenção JSVM).
onRecordCreateRequest(
  (e) => {
    if (e.auth) {
      e.record.set('user_id', e.auth.id)
    } else {
      throw new UnauthorizedError('Autenticação necessária.')
    }
    try {
      const user = $app.findRecordById('users', e.auth.id)
      const companyId = user.get('company')
      if (companyId) e.record.set('company', companyId)
    } catch (err) {
      console.log('on_quote_nfe_create_set_owner: lookup da company falhou:', err)
    }
    e.next()
  },
  'quotes',
  'quote_items',
  'nfe_notes',
)
