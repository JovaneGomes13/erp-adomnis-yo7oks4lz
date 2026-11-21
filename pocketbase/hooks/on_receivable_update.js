onRecordUpdateRequest((e) => {
  const newStatus = e.requestInfo().body.status
  if (newStatus) {
    const currentRecord = $app.findRecordById('accounts_receivable', e.record.get('id'))
    e.set('old_status', currentRecord.get('status'))
  }
  e.next()
}, 'accounts_receivable')

onRecordValidate((e) => {
  const status = e.record.get('status')
  const bankAccount = e.record.get('bank_account_id')
  if (status === 'Recebido' && !bankAccount) {
    throw new ValidationError(
      'bank_account_id',
      'Conta bancária é obrigatória para baixar o título.',
    )
  }
  e.next()
}, 'accounts_receivable')

onRecordAfterUpdateSuccess((e) => {
  const record = e.record
  const newStatus = record.get('status')
  const oldStatus = e.get('old_status')

  // Baixa: cria o lançamento bancário na data real da baixa (agora)
  if (newStatus === 'Recebido' && oldStatus !== 'Recebido') {
    const bankAccountId = record.get('bank_account_id')
    if (bankAccountId) {
      try {
        const btCol = $app.findCollectionByNameOrId('bank_transactions')
        const bt = new Record(btCol)
        bt.set('user_id', record.get('user_id'))
        bt.set('bank_account_id', bankAccountId)
        bt.set('description', 'Recebimento: ' + record.get('description'))
        bt.set('amount', record.get('amount'))
        bt.set('date', new Date().toISOString())
        bt.set('type', 'Entrada')
        bt.set('receivable_id', record.get('id'))
        $app.save(bt)
      } catch (err) {
        console.log('Error creating bank transaction from receivable:', err)
      }
    }
  }

  // Reversão: voltou de Recebido para Pendente/Cancelado/Perda -> exclui o
  // lançamento bancário vinculado (o hook on_bank_transaction_balance reverte o saldo).
  if (oldStatus === 'Recebido' && newStatus !== 'Recebido') {
    try {
      const linked = $app.findRecordsByFilter(
        'bank_transactions',
        "receivable_id = '" + record.get('id') + "'",
        '',
        0,
        0,
      )
      for (const bt of linked) {
        $app.delete(bt)
      }
    } catch (err) {
      console.log('Error reverting bank transaction from receivable:', err)
    }
  }
  e.next()
}, 'accounts_receivable')
