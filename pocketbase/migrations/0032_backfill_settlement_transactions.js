// Backfill: cria as movimentações bancárias faltantes dos títulos baixados que
// não têm bank_transaction vinculada (efeito do bug em que título criado já
// Recebido/Pago não gerava movimentação) e recalcula o saldo das contas.
//
// Idempotente: só cria quando não existe movimentação vinculada ao título;
// rodar de novo não duplica nada.

migrate(
  (app) => {
    // Contas a Receber baixadas sem movimentação
    const receivables = app.findRecordsByFilter(
      'accounts_receivable',
      "status = 'Recebido'",
      '',
      0,
      0,
    )
    for (const r of receivables) {
      const linked = app.findRecordsByFilter(
        'bank_transactions',
        "receivable_id = '" + r.id + "'",
        '',
        0,
        0,
      )
      if (linked.length > 0) continue
      const bankAccountId = r.get('bank_account_id')
      if (!bankAccountId) continue
      const btCol = app.findCollectionByNameOrId('bank_transactions')
      const bt = new Record(btCol)
      bt.set('user_id', r.get('user_id'))
      bt.set('bank_account_id', bankAccountId)
      bt.set('description', 'Recebimento: ' + r.get('description'))
      bt.set('amount', r.get('amount'))
      bt.set('date', r.get('updated'))
      bt.set('type', 'Entrada')
      bt.set('receivable_id', r.get('id'))
      app.save(bt)
      console.log('Backfill recebimento: ' + r.getString('description'))
    }

    // Contas a Pagar baixadas sem movimentação
    const payables = app.findRecordsByFilter('accounts_payable', "status = 'Pago'", '', 0, 0)
    for (const p of payables) {
      const linked = app.findRecordsByFilter(
        'bank_transactions',
        "payable_id = '" + p.id + "'",
        '',
        0,
        0,
      )
      if (linked.length > 0) continue
      const bankAccountId = p.get('bank_account_id')
      if (!bankAccountId) continue
      const btCol = app.findCollectionByNameOrId('bank_transactions')
      const bt = new Record(btCol)
      bt.set('user_id', p.get('user_id'))
      bt.set('bank_account_id', bankAccountId)
      bt.set('description', 'Pagamento: ' + p.get('description'))
      bt.set('amount', p.get('amount'))
      bt.set('date', p.get('updated'))
      bt.set('type', 'Saída')
      bt.set('payable_id', p.get('id'))
      app.save(bt)
      console.log('Backfill pagamento: ' + p.getString('description'))
    }

    // O recálculo de saldo NÃO acontece aqui: os hooks de saldo das transações
    // recém-criadas disparam depois do recálculo dentro da mesma migração e
    // aplicariam os deltas em dobro. O recálculo é feito pela migração 0033.
  },
  (app) => {
    // down: nada a reverter — o backfill é derivado dos dados de títulos
  },
)
