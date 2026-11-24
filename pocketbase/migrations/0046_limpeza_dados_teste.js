// 0046 — Limpeza dos dados fictícios de negócio (teste), mantendo a configuração real.
//
// MANTER: companies (S2 Contabilidade), users (e vínculo users.company),
//         financial_categories (plano de contas), nfse_emitters (emissor NFS-e).
// EXCLUIR: vendas/itens, títulos a pagar/receber, movimentações e contas bancárias,
//          produtos, clientes, fornecedores, vendedores, notas fiscais e importações de XML.
//
// Importante: app.truncateCollection é exclusão em SQL direto e NÃO dispara os hooks
// OnRecordDelete (on_receivable_update / on_payable_update / on_bank_transaction_balance),
// portanto não cria bank_transactions fantasma nem altera saldos. Como TODAS as coleções
// de negócio são truncadas (incluindo bank_accounts e bank_transactions), não sobra
// nenhuma movimentação órfã. Idempotente: em banco vazio é no-op.
migrate(
  (app) => {
    const businessCollections = [
      'nfse_notes',
      'sale_items',
      'sales',
      'accounts_receivable',
      'accounts_payable',
      'bank_transactions',
      'bank_accounts',
      'purchase_imports',
      'products',
      'customers',
      'suppliers',
      'sellers',
    ]

    app.runInTransaction((txApp) => {
      businessCollections.forEach((name) => {
        try {
          if (!txApp.hasTable(name)) {
            console.log('[0046] coleção inexistente, ignorando: ' + name)
            return
          }
          const col = txApp.findCollectionByNameOrId(name)
          const before = txApp.countRecords(name)
          txApp.truncateCollection(col)
          console.log('[0046] truncada ' + name + ' (' + before + ' registros)')
        } catch (e) {
          console.log('[0046] falha ao truncar ' + name + ': ' + e)
          throw e
        }
      })
    })

    // Sanidade: nenhuma bank_transaction órfã pode sobreviver (regra (c) da tarefa).
    try {
      const left = app.countRecords('bank_transactions')
      console.log('[0046] bank_transactions restantes: ' + left)
    } catch (_) {}
  },
  (app) => {
    // Down: não restaura dados apagados (operação destrutiva por design).
  },
)
