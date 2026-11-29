//
// PDV COMPLETO — Caixa Geral automático e proteção de exclusão de conta.
//
// 1) onRecordAfterCreateSuccess (bank_accounts): toda conta nova criada SEM
//    company herda a company do user_id; e se a criação veio sem nome (ou o
//    frontend pediu explicitamente kind='caixa_geral'), garante uma conta
//    "Caixa Geral" única por empresa — usada pelo PDV para reforço/sangria.
//    Idempotente: se já existe "Caixa Geral" na empresa, nada é criado.
//
//    JSVM: nenhum código top-level referenciado dentro do callback — tudo
//    inline no corpo do handler (padrão do projeto).
//
onRecordAfterCreateSuccess((e) => {
  const record = e.record

  try {
    // 1. Propaga company do usuário quando o create veio sem company
    //    (padrão on_record_create_set_company — espelhado aqui porque a
    //    conta é criada em fluxo próprio do PDV).
    if (!record.get('company') && record.get('user_id')) {
      try {
        const owner = $app.findRecordById('users', record.get('user_id'))
        const comp = owner.get('company')
        if (comp) record.set('company', comp)
      } catch (_) {}
    }

    // 2. Conta "Caixa Geral" por empresa: só cria quando o create pediu
    //    explicitamente (kind = caixa_geral, do PDV) — nunca em criações
    //    comuns do módulo Contas Financeiras.
    if (record.get('kind') === 'caixa_geral') {
      const companyId = record.get('company') || ''
      if (companyId) {
        const existing = $app.findRecordsByFilter(
          'bank_accounts',
          "company = '" + companyId + "' && kind = 'caixa_geral'",
          '',
          1,
          0,
        )
        // O registro recém-criado é o único com kind=caixa_geral desta empresa:
        // se houver OUTRO, remove este (idempotente).
        let other = false
        for (const acc of existing) {
          if (acc.id !== record.id) other = true
        }
        if (other) {
          $app.delete(record)
          e.next()
          return
        }
      }
    }

    $app.save(record)
  } catch (err) {
    console.log('on_bank_account_create: ' + err)
  }

  e.next()
}, 'bank_accounts')

// 3) Proteção de exclusão: conta bancária com movimentações (bank_transactions)
//    vinculadas NUNCA é excluída — BadRequestError com aviso claro. Sem
//    movimentações, exclui normalmente.
onRecordDeleteRequest((e) => {
  const record = e.record
  const txCount = $app.countRecords('bank_transactions', "bank_account_id = '" + record.id + "'")
  if (txCount > 0) {
    throw new BadRequestError(
      'Esta conta possui ' +
        txCount +
        ' movimentação(ões) bancária(s) vinculada(s). Exclua ou reclassifique as movimentações antes de excluir a conta — a exclusão alteraria saldos e conciliação.',
    )
  }
  e.next()
}, 'bank_accounts')
