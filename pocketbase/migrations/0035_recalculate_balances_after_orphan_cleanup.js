// Correção retroativa do bug do saldo após exclusão de título baixado:
// o hook antigo limpiava a relação (receivable_id/payable_id) da bank_transaction
// em vez de excluí-la — sobrou pelo menos uma movimentação órfã de 1000 no Caixa
// e o saldo ficou 3167 em vez de 2167.
//
// 1) Remove movimentações de baixa órfãs. Criterio seguro: movimentação de
//    baixa (descrição "Recebimento: "/"Pagamento: ", prefixo gravado apenas
//    pelos hooks de título) sem receivable_id/payable_id (relação limpa pela
//    exclusão do título), sem ofx_id (não é importação OFX) e sem
//    transfer_pair_id (não é espelho de transferência). Movimentações livres
//    legítimas sempre têm ofx_id ou transfer_pair_id. Cada remoção aqui não
//    dispara hook (é SQL direto), então o saldo NÃO é estornado neste passo.
// 2) Remove também movimentações ainda vinculadas a título inexistente
//    (defensivo) e recalcula o current_balance de TODAS as contas a partir da
//    soma das bank_transactions restantes (fonte de verdade).
//
// Idempotente: sem órfãs e sem divergência, não faz nada. Sem movimentações o
// saldo fica 0 — gravado via SQL direto porque current_balance é required e
// rejeita zero pelo record API.

migrate(
  (app) => {
    const bts = app.findRecordsByFilter('bank_transactions', '', '', 0, 0)

    let orphans = 0
    for (const bt of bts) {
      const receivableId = bt.getString('receivable_id')
      const payableId = bt.getString('payable_id')
      const description = bt.getString('description') || ''
      const isSettlementBt =
        description.indexOf('Recebimento: ') === 0 || description.indexOf('Pagamento: ') === 0

      // Movimentação de baixa com a relação limpa e sem origem OFX/transferência:
      // é o rastro do bug (o título foi excluído e o hook antigo só limpou a
      // relação). Movimentações livres legítimas sempre têm ofx_id (importação
      // OFX) ou transfer_pair_id (espelho de transferência).
      if (!receivableId && !payableId) {
        if (isSettlementBt && !bt.getString('ofx_id') && !bt.getString('transfer_pair_id')) {
          console.log('Removendo movimentação órfã ' + bt.id + ' (' + description + ')')
          app
            .db()
            .newQuery('DELETE FROM bank_transactions WHERE id = {:id}')
            .bind({ id: bt.id })
            .execute()
          orphans++
        }
        continue
      }

      let titleExists = false
      try {
        if (receivableId) {
          app.findRecordById('accounts_receivable', receivableId)
          titleExists = true
        }
      } catch (_) {
        titleExists = false
      }
      if (!titleExists && payableId) {
        try {
          app.findRecordById('accounts_payable', payableId)
          titleExists = true
        } catch (_) {
          titleExists = false
        }
      }

      if (!titleExists) {
        console.log(
          'Removendo movimentação órfã ' + bt.id + ' (' + bt.getString('description') + ')',
        )
        app
          .db()
          .newQuery('DELETE FROM bank_transactions WHERE id = {:id}')
          .bind({ id: bt.id })
          .execute()
        orphans++
      }
    }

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
    console.log('Migração 0035 concluída: ' + orphans + ' movimentação(ões) órfã(s) removida(s).')
  },
  (app) => {
    // down: nada a reverter — a limpeza e o recálculo são derivados dos dados
  },
)
