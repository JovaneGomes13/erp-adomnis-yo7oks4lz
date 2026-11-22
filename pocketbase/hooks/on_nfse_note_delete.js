// Exclusão de NFS-e: ao excluir uma nota, exclui também o título em Contas a
// Receber que ela gerou. O hook onRecordDeleteRequest de accounts_receivable
// (on_title_settlement.js) já exclui a bank_transaction vinculada, e o hook
// on_bank_transaction_balance estorna o saldo da conta — aqui NADA de mexer em
// saldo direto, nem de duplicar lógica de estorno.
//
// Padrão do projeto: capturar o receivable_id ANTES de e.next() — ao excluir a
// nota, o PocketBase apenas LIMPA a relação receivable_id (sem cascadeDelete) e
// o filtro pós-delete não encontraria mais nada.
//
// Se o título já foi recebido, a exclusão dele remove a movimentação
// "Recebimento: NFS-e ..." e o saldo da conta volta (estorno via hook
// on_bank_transaction_balance, exclusivamente).
//
// Não toca em títulos de outras notas: cada nota só exclui o próprio
// receivable_id gravado nela.
onRecordDeleteRequest((e) => {
  const receivableId = e.record.get('receivable_id')
  e.next()
  if (!receivableId) return
  try {
    $app.delete($app.findRecordById('accounts_receivable', receivableId))
  } catch (err) {
    // Título já excluído (ou nunca criado): nada a fazer.
    console.log('NFS-e delete: could not delete linked receivable ' + receivableId + ':', err)
  }
}, 'nfse_notes')
