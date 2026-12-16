// ============================================================================
// 0075 — Limpeza de registros de diagnóstico em nfse_notes
//
// O job agendado suppliers_diag_cron (hook suppliers_diag_cron.pb.js, já
// REMOVIDO do repositório e deployado) gravava registros de diagnóstico na
// coleção nfse_notes com number começando em "DIAG". Esta migration apaga
// SOMENTE esses registros de lixo — nunca notas reais (que têm number
// numérico ou vazio, e nunca começam com "DIAG").
//
// Idempotente: em um banco sem linhas DIAG (ou vazio), não faz nada.
// Reversível: não há o que reverter — o down é no-op.
// ============================================================================

migrate(
  (app) => {
    const hasTable = app.hasTable('nfse_notes')
    if (!hasTable) return

    const res = app.db().newQuery("DELETE FROM nfse_notes WHERE number LIKE 'DIAG%'").execute()
    console.log('0075 limpeza DIAG-CRON: rows apagadas = ' + JSON.stringify(res))
  },
  (app) => {
    // no-op: limpeza de lixo de diagnóstico não tem reversão
  },
)
