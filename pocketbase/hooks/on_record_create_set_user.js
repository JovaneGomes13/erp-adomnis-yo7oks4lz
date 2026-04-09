onRecordCreateRequest(
  (e) => {
    if (e.auth) {
      e.record.set('user_id', e.auth.id)
    } else {
      throw new UnauthorizedError('Autenticação necessária.')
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
)
