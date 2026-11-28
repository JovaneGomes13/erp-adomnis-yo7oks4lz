onRecordValidate((e) => {
  const status = e.record.get('status')
  const bankAccount = e.record.get('bank_account_id')
  if (status === 'Pago' && !bankAccount) {
    throw new ValidationError(
      'bank_account_id',
      'Conta bancária é obrigatória para baixar o título.',
    )
  }
  e.next()
}, 'accounts_payable')

// Mudança de status (baixa / reversão) é tratada no próprio request de update:
// o status anterior é lido ANTES do save e comparado depois, sem depender de
// dados de evento entre hooks. Assim uma edição comum (ex.: trocar a categoria)
// de um título já Pago não dispara nenhum efeito colateral.
onRecordUpdateRequest((e) => {
  const recordId = e.record.get('id')
  let oldStatus = null
  try {
    oldStatus = $app.findRecordById('accounts_payable', recordId).get('status')
  } catch (err) {
    console.log('Error reading payable before update:', err)
  }

  e.next()

  const record = e.record
  const newStatus = record.get('status')

  // Baixa: cria o lançamento bancário na data real do pagamento. 'date' é
  // REQUIRED em bank_transactions: body.payment_date → competence_date →
  // due_date → agora. "0001-01-01..." (zero date do PocketBase, valor truthy)
  // conta como vazio — era a causa de "date: cannot be blank".
  // Guarda anti-duplicidade: só cria se não existe movimentação vinculada.
  if (newStatus === 'Pago' && oldStatus !== 'Pago') {
    const bankAccountId = record.get('bank_account_id')
    if (bankAccountId) {
      try {
        const existing = $app.findRecordsByFilter(
          'bank_transactions',
          "payable_id = '" + record.get('id') + "'",
          '',
          1,
          0,
        )
        if (existing.length > 0) {
          throw new Error('já existe movimentação vinculada')
        }
        // Inline (JSVM: sem declarações de top-level visíveis nos callbacks).
        // 'date' é REQUIRED em bank_transactions: body.payment_date →
        // competence_date → due_date. "0001-01-01..." (zero date do PocketBase,
        // valor truthy) conta como vazio — era a causa de "date: cannot be blank".
        let btDate = null
        const dateCandidates = [
          e.requestInfo().body.payment_date,
          record.get('competence_date'),
          record.get('due_date'),
          record.get('created'),
          new Date().toISOString(),
        ]
        for (const dv of dateCandidates) {
          const s = dv ? String(dv).trim() : ''
          if (s !== '' && s.indexOf('0001-01-01') !== 0) {
            btDate = dv
            break
          }
        }
        if (!btDate) {
          throw new Error('sem data válida para a movimentação')
        }
        const btCol = $app.findCollectionByNameOrId('bank_transactions')
        const bt = new Record(btCol)
        bt.set('user_id', record.get('user_id'))
        bt.set('bank_account_id', bankAccountId)
        bt.set('description', 'Pagamento: ' + record.get('description'))
        bt.set('amount', record.get('amount'))
        bt.set('date', btDate)
        bt.set('type', 'Saída')
        bt.set('payable_id', record.get('id'))
        $app.save(bt)
      } catch (err) {
        console.log(
          'Error creating bank transaction from payable (title ' + record.get('id') + '):',
          err,
        )
      }
    }
  }

  // Reversão: voltou de Pago para Pendente/Cancelado.
  // A movimentação vinculada só é EXCLUÍDA quando é uma baixa criada pelo
  // próprio hook (sem ofx_id — prefixo "Pagamento: "). Bt com ofx_id é linha
  // real do extrato importado: nunca é deletada — apenas perde a relação com o
  // título (payable_id = null) e volta para conciliações pendentes; o hook
  // on_bank_transaction_balance reverte o saldo no update.
  if (oldStatus === 'Pago' && newStatus !== 'Pago') {
    try {
      const linked = $app.findRecordsByFilter(
        'bank_transactions',
        "payable_id = '" + record.get('id') + "'",
        '',
        0,
        0,
      )
      for (const bt of linked) {
        if (bt.get('ofx_id')) {
          bt.set('payable_id', null)
          $app.save(bt)
        } else {
          $app.delete(bt)
        }
      }
    } catch (err) {
      console.log('Error reverting bank transaction from payable:', err)
    }
  }
}, 'accounts_payable')
