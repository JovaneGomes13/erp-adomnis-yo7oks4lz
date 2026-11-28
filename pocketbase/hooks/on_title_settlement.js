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
          // Inline (JSVM: sem declarações de top-level visíveis nos callbacks).
          // 'date' é REQUIRED em bank_transactions: data real do recebimento
          // (body.receipt_date) se informada; senão a data do título
          // (competence_date/due_date); senão, agora. "0001-01-01..." (zero
          // date do PocketBase, valor truthy) conta como vazio — era a causa
          // de "date: cannot be blank".
          let btDate = null
          const dateCandidates = [
            e.requestInfo().body.receipt_date,
            e.record.get('competence_date'),
            e.record.get('due_date'),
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
        console.log(
          'Error creating bank transaction from receivable (title ' + e.record.get('id') + '):',
          err,
        )
      }
    }
  }
}, 'accounts_receivable')

onRecordDeleteRequest((e) => {
  const recordId = e.record.get('id')

  // IMPORTANTE: capturar os ids das movimentações vinculadas ANTES de e.next().
  // Ao excluir o título, o PocketBase apenas LIMPA a relação receivable_id da
  // bank_transaction (sem cascadeDelete) — depois do delete o filtro
  // "receivable_id = id" não encontra mais nada, a movimentação fica órfã e o
  // saldo nunca é estornado (bug do saldo 3167 vs 2167 no Caixa).
  let linkedIds = []
  try {
    const linked = $app.findRecordsByFilter(
      'bank_transactions',
      "receivable_id = '" + recordId + "'",
      '',
      0,
      0,
    )
    linkedIds = linked.map(function (bt) {
      return bt.id
    })
  } catch (err) {
    console.log('Error finding linked bank transactions:', err)
  }

  e.next()

  // Excluir a movimentação vinculada dispara o afterDelete de
  // bank_transactions, cujo hook (on_bank_transaction_balance) estorna o
  // current_balance da conta — saldo é mexido exclusivamente por ele.
  for (const btId of linkedIds) {
    try {
      $app.delete($app.findRecordById('bank_transactions', btId))
    } catch (err) {
      console.log('Error deleting linked bank transaction ' + btId + ':', err)
    }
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
          // Inline (JSVM: sem declarações de top-level visíveis nos callbacks).
          // 'date' é REQUIRED em bank_transactions: data real do pagamento
          // (body.payment_date) se informada; senão a data do título
          // (competence_date/due_date); senão, agora. "0001-01-01..." (zero
          // date do PocketBase, valor truthy) conta como vazio — era a causa
          // de "date: cannot be blank".
          let btDate = null
          const dateCandidates = [
            e.requestInfo().body.payment_date,
            e.record.get('competence_date'),
            e.record.get('due_date'),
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
        console.log(
          'Error creating bank transaction from payable (title ' + e.record.get('id') + '):',
          err,
        )
      }
    }
  }
}, 'accounts_payable')

onRecordDeleteRequest((e) => {
  const recordId = e.record.get('id')

  // Mesmo padrão do receivable: capturar os ids ANTES de e.next(), porque a
  // exclusão do título limpa a relação payable_id e o filtro pós-delete não
  // encontraria nada (movimentação órfã + saldo nunca estornado).
  let linkedIds = []
  try {
    const linked = $app.findRecordsByFilter(
      'bank_transactions',
      "payable_id = '" + recordId + "'",
      '',
      0,
      0,
    )
    linkedIds = linked.map(function (bt) {
      return bt.id
    })
  } catch (err) {
    console.log('Error finding linked bank transactions:', err)
  }

  e.next()

  for (const btId of linkedIds) {
    try {
      $app.delete($app.findRecordById('bank_transactions', btId))
    } catch (err) {
      console.log('Error deleting linked bank transaction ' + btId + ':', err)
    }
  }
}, 'accounts_payable')
