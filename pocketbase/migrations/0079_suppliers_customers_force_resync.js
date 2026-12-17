// ============================================================================
// 0079 — VERIFICAÇÃO (no-op idempotente) do sincronismo schema ↔ tabela física
//        de suppliers e customers.
//
// HISTÓRICO: as versões anteriores deste arquivo quebravam o deploy inteiro
// com "Invalid variable type: must be a pointer" (a API de migrations do JSVM
// desta instância recusa manipulação de schema/record por reflexão Go —
// new Record(col), construtores de field e col.fields explodem aqui).
//
// O REPARO EM SI JÁ ESTÁ APLICADO: 0076 (re-save das coleções + ALTER de
// segurança), 0077 e 0078 (ALTER físico) rodaram com sucesso, e o diagnóstico
// POST /backend/v1/suppliers/diag-create passou a responder HTTP 200 com
// create ok. Este arquivo fica então como VERIFICAÇÃO SOMENTE LEITURA:
//   - PRAGMA table_info lista as colunas físicas reais;
//   - apenas console.log — NENHUM ALTER, NENHUM throw, NENHUMA reflexão.
// Idempotente e inofensivo em qualquer cópia do projeto (inclusive vazia).
//
// Precedente aceito no projeto: migration duplicada de pdv_closings reduzida
// a no-op idempotente (0062).
//
// Impacto no cenário completo: NENHUM — nenhuma estrutura, regra, dado, saldo,
// conciliação, estoque ou dashboard é alterado.
// ============================================================================
migrate(
  (app) => {
    const TARGETS = ['suppliers', 'customers']

    for (let t = 0; t < TARGETS.length; t++) {
      const name = TARGETS[t]
      const colunas = []
      try {
        const rows = app
          .db()
          .newQuery('PRAGMA table_info(' + name + ')')
          .all()
        for (let r = 0; r < rows.length; r++) {
          try {
            colunas.push(String(rows[r].name || ''))
          } catch (_ri) {}
        }
      } catch (errPragma) {
        console.log('0079 verificação: PRAGMA falhou em ' + name + ': ' + String(errPragma))
      }
      console.log(
        '0079 verificação (somente leitura): ' +
          name +
          ' — colunas físicas (' +
          colunas.length +
          ') = ' +
          colunas.join(','),
      )
    }
  },
  (app) => {
    // down: NADA — a migração não altera nada.
  },
)
