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

// Mudança de status (baixa / reversão) é tratada no próprio request de update:
// o status anterior é lido ANTES do save e guardado em variável local (nunca em
// e.record — campo inexistente no schema rejeita o update inteiro). Assim uma
// edição comum (ex.: trocar a categoria) de um título já Recebido não dispara
// nenhum efeito colateral nem baixa duplicada.
onRecordUpdateRequest((e) => {
  const recordId = e.record.get('id')
  let oldStatus = null
  try {
    oldStatus = $app.findRecordById('accounts_receivable', recordId).get('status')
  } catch (err) {
    console.log('Error reading receivable before update:', err)
  }

  e.next()

  const record = e.record
  const newStatus = record.get('status')

  // Baixa: cria o lançamento bancário na data real do recebimento
  // (body.receipt_date quando informado pelo frontend; senão, agora).
  // Guarda anti-duplicidade: só cria se não existe movimentação vinculada.
  if (newStatus === 'Recebido' && oldStatus !== 'Recebido') {
    const bankAccountId = record.get('bank_account_id')
    if (bankAccountId) {
      try {
        const existing = $app.findRecordsByFilter(
          'bank_transactions',
          "receivable_id = '" + record.get('id') + "'",
          '',
          1,
          0,
        )
        if (existing.length > 0) {
          throw new Error('já existe movimentação vinculada')
        }
        const receiptDate = e.requestInfo().body.receipt_date
        const btCol = $app.findCollectionByNameOrId('bank_transactions')
        const bt = new Record(btCol)
        bt.set('user_id', record.get('user_id'))
        bt.set('bank_account_id', bankAccountId)
        bt.set('description', 'Recebimento: ' + record.get('description'))
        bt.set('amount', record.get('amount'))
        bt.set('date', receiptDate ? receiptDate : new Date().toISOString())
        bt.set('type', 'Entrada')
        bt.set('receivable_id', record.get('id'))
        $app.save(bt)
      } catch (err) {
        console.log('Error creating bank transaction from receivable:', err)
      }
    }
  }

  // Reversão: voltou de Recebido para Pendente/Cancelado/Perda.
  // A movimentação vinculada só é EXCLUÍDA quando é uma baixa criada pelo
  // próprio hook (sem ofx_id — prefixo "Recebimento: "/"Pagamento: "). Bt com
  // ofx_id é linha real do extrato importado: nunca é deletada — apenas perde a
  // relação com o título (receivable_id = null) e volta para conciliações
  // pendentes; o hook on_bank_transaction_balance reverte o saldo no update.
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
        if (bt.get('ofx_id')) {
          bt.set('receivable_id', null)
          $app.save(bt)
        } else {
          $app.delete(bt)
        }
      }
    } catch (err) {
      console.log('Error reverting bank transaction from receivable:', err)
    }
  }
}, 'accounts_receivable')
