// Cria a movimentação bancária quando o título entra como baixado direto na
// criação (botão "Salvar e Receber" / "Salvar e Pagar" dos formulários) e
// exclui as movimentações vinculadas quando o título é excluído (o hook
// on_bank_transaction_balance reverte o saldo da conta na exclusão).
//
// Convenções do projeto: o status anterior NUNCA vai em e.set (campo fantasma
// rejeita a operação); o frontend nunca cria bank_transaction nem mexe no
// saldo — saldo é atualizado exclusivamente por on_bank_transaction_balance.
// Toda a lógica fica inline nos callbacks: o JSVM do PocketBase não compartilha
// declarações de top-level com o pool de VMs dos callbacks.

// ---------- Contas a Receber ----------

onRecordCreateRequest((e) => {
  e.next()

  // Baixa direta na criação: cria a movimentação bancária correspondente.
  if (e.record.get('status') === 'Recebido') {
    const bankAccountId = e.record.get('bank_account_id')
    if (bankAccountId) {
      try {
        // Guarda anti-duplicidade: um título baixado tem exatamente UMA
        // movimentação vinculada — se já existe, não cria outra.
        const existing = $app.findRecordsByFilter(
          'bank_transactions',
          "receivable_id = '" + e.record.get('id') + "'",
          '',
          1,
          0,
        )
        if (existing.length === 0) {
          // 'date' é REQUIRED em bank_transactions: data real do recebimento
          // (body.receipt_date) se informada; senão a data do título
          // (competence_date/due_date); senão, agora.
          const receiptDate = e.requestInfo().body.receipt_date
          const btDate =
            receiptDate ||
            e.record.get('competence_date') ||
            e.record.get('due_date') ||
            new Date().toISOString()
          const btCol = $app.findCollectionByNameOrId('bank_transactions')
          const bt = new Record(btCol)
          bt.set('user_id', e.record.get('user_id'))
          bt.set('bank_account_id', bankAccountId)
          bt.set('description', 'Recebimento: ' + e.record.get('description'))
          bt.set('amount', e.record.get('amount'))
          bt.set('date', btDate)
          bt.set('type', 'Entrada')
          bt.set('receivable_id', e.record.get('id'))
          $app.save(bt)
        }
      } catch (err) {
        console.log('Error creating bank transaction from receivable:', err)
      }
    }
  }
}, 'accounts_receivable')

onRecordDeleteRequest((e) => {
  const recordId = e.record.get('id')
  e.next()

  // Excluir título recebido remove a movimentação vinculada e o hook de saldo
  // reverte o valor da conta.
  try {
    const linked = $app.findRecordsByFilter(
      'bank_transactions',
      "receivable_id = '" + recordId + "'",
      '',
      0,
      0,
    )
    for (const bt of linked) {
      $app.delete(bt)
    }
  } catch (err) {
    console.log('Error deleting linked bank transactions:', err)
  }
}, 'accounts_receivable')

// ---------- Contas a Pagar ----------

onRecordCreateRequest((e) => {
  e.next()

  if (e.record.get('status') === 'Pago') {
    const bankAccountId = e.record.get('bank_account_id')
    if (bankAccountId) {
      try {
        // Guarda anti-duplicidade: um título pago tem exatamente UMA
        // movimentação vinculada — se já existe, não cria outra.
        const existing = $app.findRecordsByFilter(
          'bank_transactions',
          "payable_id = '" + e.record.get('id') + "'",
          '',
          1,
          0,
        )
        if (existing.length === 0) {
          // 'date' é REQUIRED em bank_transactions: data real do pagamento
          // (body.payment_date) se informada; senão a data do título
          // (competence_date/due_date); senão, agora.
          const paymentDate = e.requestInfo().body.payment_date
          const btDate =
            paymentDate ||
            e.record.get('competence_date') ||
            e.record.get('due_date') ||
            new Date().toISOString()
          const btCol = $app.findCollectionByNameOrId('bank_transactions')
          const bt = new Record(btCol)
          bt.set('user_id', e.record.get('user_id'))
          bt.set('bank_account_id', bankAccountId)
          bt.set('description', 'Pagamento: ' + e.record.get('description'))
          bt.set('amount', e.record.get('amount'))
          bt.set('date', btDate)
          bt.set('type', 'Saída')
          bt.set('payable_id', e.record.get('id'))
          $app.save(bt)
        }
      } catch (err) {
        console.log('Error creating bank transaction from payable:', err)
      }
    }
  }
}, 'accounts_payable')

onRecordDeleteRequest((e) => {
  const recordId = e.record.get('id')
  e.next()

  try {
    const linked = $app.findRecordsByFilter(
      'bank_transactions',
      "payable_id = '" + recordId + "'",
      '',
      0,
      0,
    )
    for (const bt of linked) {
      $app.delete(bt)
    }
  } catch (err) {
    console.log('Error deleting linked bank transactions:', err)
  }
}, 'accounts_payable')
