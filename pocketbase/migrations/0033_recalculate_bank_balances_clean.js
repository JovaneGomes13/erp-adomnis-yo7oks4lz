// Recalcula o current_balance de cada bank_accounts a partir das
// bank_transactions existentes (fonte de verdade), corrigindo o efeito dos
// hooks de saldo que aplicaram os deltas do backfill da 0032 em dobro.
//
// Idempotente: recalcula sempre do zero; sem movimentações o saldo fica 0
// (gravado via SQL direto porque o campo é required e rejeita zero).

migrate(
  (app) => {
    const accounts = app.findRecordsByFilter('bank_accounts', '', '', 0, 0)
    for (const account of accounts) {
      const txs = app.findRecordsByFilter(
        'bank_transactions',
        "bank_account_id = '" + account.id + "'",
        '',
        0,
        0,
      )
      let balance = 0
      for (const tx of txs) {
        const amount = tx.getFloat('amount') || 0
        balance += tx.getString('type') === 'Entrada' ? amount : -amount
      }
      const current = account.getFloat('current_balance') || 0
      if (current !== balance) {
        console.log(
          'Recalculando saldo da conta ' +
            account.getString('name') +
            ': ' +
            current +
            ' -> ' +
            balance,
        )
        app
          .db()
          .newQuery('UPDATE bank_accounts SET current_balance = {:b} WHERE id = {:id}')
          .bind({ b: balance, id: account.id })
          .execute()
      }
    }
  },
  (app) => {
    // down: nada a reverter — o recálculo é derivado dos dados
  },
)
