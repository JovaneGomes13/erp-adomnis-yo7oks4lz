// ============================================================================
// 0080 — REPARO FÍSICO definitivo do desync schema ↔ tabela (suppliers,
//        customers): cria, na TABELA SQLite física, as colunas que o schema
//        da coleção declara mas que o banco atual não tem.
//
// PROVA de que o desync ainda existe (logs de hooks 17/12 11:18, APÓS a
// 0.0.251): o create do diagnóstico falha com
//   "SQL logic error: table suppliers has no column named address (1)"
// — o INSERT do PocketBase inclui TODAS as colunas do schema, logo qualquer
// create/update das coleções falha enquanto a coluna não existir fisicamente.
// (Migrations 0076/0077/0078 marcadas como aplicadas não deixaram a coluna no
// banco atual — os ALTERs delas rodaram silenciosamente num banco anterior.)
//
// TÉCNICA (a única que não explodiu nesta instância): loops `for` simples,
// PRAGMA table_info e ALTER TABLE ADD COLUMN via app.db().newQuery — NADA de
// reflexão do framework (new Record(col), construtores de field, col.fields)
// que é o que gera "Invalid variable type: must be a pointer".
//
// Idempotente: a coluna já presente nunca entra no ALTER (PRAGMA antes).
// Reversível: down é no-op — as colunas fazem parte do produto (tela de
// fornecedor/cliente) e removê-las apagaria dados reais.
//
// Impacto no cenário completo: NENHUM — nenhuma regra, índice, hook, título,
// saldo, conciliação, estoque ou dashboard é alterado; apenas colunas text
// de duas coleções de cadastro, alinhadas ao que o formulário já envia.
// ============================================================================
migrate(
  (app) => {
    const TARGETS = ['suppliers', 'customers']

    // Colunas text do produto (relations/selects/autodate têm colunas geridas
    // pelo PocketBase — nunca ALTER manual).
    const TEXT_FIELDS = [
      'document',
      'name',
      'email',
      'phone',
      'contact_name',
      'zip_code',
      'street',
      'number',
      'complement',
      'neighborhood',
      'city',
      'state',
      'address',
      'notes',
    ]

    for (let t = 0; t < TARGETS.length; t++) {
      const name = TARGETS[t]

      const fisicas = []
      try {
        const rows = app
          .db()
          .newQuery('PRAGMA table_info(' + name + ')')
          .all()
        for (let r = 0; r < rows.length; r++) {
          try {
            fisicas.push(String(rows[r].name || ''))
          } catch (_ri) {}
        }
      } catch (errPragma) {
        console.log('0080 aviso: PRAGMA falhou em ' + name + ': ' + String(errPragma))
      }
      console.log('0080: ' + name + ' colunas fisicas antes = ' + fisicas.join(','))

      let adicionadas = []
      for (let d = 0; d < TEXT_FIELDS.length; d++) {
        const campo = TEXT_FIELDS[d]
        if (fisicas.indexOf(campo) !== -1) continue
        try {
          app
            .db()
            .newQuery('ALTER TABLE ' + name + ' ADD COLUMN "' + campo + "\" TEXT DEFAULT ''")
            .execute()
          adicionadas.push(campo)
          console.log('0080 reparo: coluna ' + campo + ' ADICIONADA à tabela ' + name)
        } catch (errAlter) {
          console.log('0080 aviso: ALTER ' + name + '.' + campo + ': ' + String(errAlter))
        }
      }

      console.log('0080 ok: ' + name + ' — adicionadas=' + (adicionadas.join(',') || '(nenhuma)'))
    }
  },
  (app) => {
    // down: NADA — as colunas fazem parte do produto; removê-las apagaria dados.
  },
)
