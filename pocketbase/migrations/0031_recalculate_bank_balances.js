// Recalcula o current_balance de cada bank_accounts a partir das
// bank_transactions existentes (fonte de verdade), corrigindo saldos que
// divergiram por causa do bug de baixa na criação (título criado já Recebido
// não gerava movimentação bancária, e exclusão de título não removia a
// movimentação vinculada).
//
// Idempotente: sempre recalcula do zero absoluto da conta; rodar de novo
// produz o mesmo resultado. O campo current_balance é required — em conta sem
// nenhuma movimentação o saldo 0 é persistido via SQL direto (PocketBase
// valida número required como "cannot be blank" com zero).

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
