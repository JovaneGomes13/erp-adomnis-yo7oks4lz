// pdv_sessions: campos do fechamento da sessão (IDEMPOTENTE).
// - valores_esperados (json): esperado por forma de pagamento
//   (fundo de troco + vendas + suprimentos − sangrias)
// - total_contado (number): soma dos valores contados pelo operador
// Usados por src/services/pdv-closing.ts (fetchSessionsOfDay) na tabela
// "Sessões de caixa do dia" do Fechamento Diário.
// NÃO recria pdv_sessions nem pdv_closings — só completa o que faltar.
migrate(
  (app) => {
    const sessions = app.findCollectionByNameOrId('pdv_sessions')
    let changed = false
    if (!sessions.fields.getByName('valores_esperados')) {
      sessions.fields.add(new JSONField({ name: 'valores_esperados', maxSize: 2000000 }))
      changed = true
    }
    if (!sessions.fields.getByName('total_contado')) {
      sessions.fields.add(new NumberField({ name: 'total_contado' }))
      changed = true
    }
    if (changed) app.save(sessions)
  },
  (app) => {
    // down: nada a desfazer — campos adicionais, sem dados a migrar.
  },
)
