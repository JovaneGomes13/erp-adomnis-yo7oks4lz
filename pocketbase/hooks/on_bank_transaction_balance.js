onRecordAfterCreateSuccess((e) => {
  const record = e.record
  const accountId = record.get('bank_account_id')
  const amount = record.get('amount')
  const type = record.get('type')

  if (accountId && amount) {
    try {
      const account = $app.findRecordById('bank_accounts', accountId)
      const currentBalance = account.get('current_balance') || 0
      const newBalance = type === 'Entrada' ? currentBalance + amount : currentBalance - amount
      account.set('current_balance', newBalance)
      $app.save(account)
    } catch (err) {
      console.log('Error updating bank account balance:', err)
    }
  }
  e.next()
}, 'bank_transactions')

onRecordAfterDeleteSuccess((e) => {
  const record = e.record
  const accountId = record.get('bank_account_id')
  const amount = record.get('amount')
  const type = record.get('type')

  if (accountId && amount) {
    try {
      const account = $app.findRecordById('bank_accounts', accountId)
      const currentBalance = account.get('current_balance') || 0
      const newBalance = type === 'Entrada' ? currentBalance - amount : currentBalance + amount
      account.set('current_balance', newBalance)
      $app.save(account)
    } catch (err) {
      console.log('Error reverting bank account balance:', err)
    }
  }
  e.next()
}, 'bank_transactions')
