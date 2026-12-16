// ============================================================================
// 0077 — REPARO FÍSICO do desync schema ↔ tabela (suppliers e customers)
//
// Complementa a 0076 (re-save da coleção). Prova nos logs de hooks (17:55:04):
// "SQL logic error: table suppliers has no column named address" num create
// com payload MÍNIMO — a tabela SQLite física ficou sem colunas que o schema
// da coleção declara, derrubando TODO create/update da coleção.
//
// Aqui a verificação é DIRETA na tabela física: PRAGMA table_info lista as
// colunas existentes e ALTER TABLE ADD COLUMN cria as que faltam (somente
// campos text simples; relations/selects têm colunas geridas pelo PB).
// Idempotente: coluna já existente nunca entra no ALTER (PRAGMA antes).
// Reversível: down é no-op — os campos fazem parte do produto (tela de
// fornecedor) e remover colunas apagaria dados reais.
// ============================================================================
migrate(
  (app) => {
    for (const name of ['suppliers', 'customers']) {
      let col
      try {
        col = app.findCollectionByNameOrId(name)
      } catch (_) {
        continue // coleção não existe nesta cópia
      }

      // Campos text declarados no schema da coleção.
      const declarados = []
      const fields = col.fields
      const total = Number(fields.length || 0)
      for (let i = 0; i < total; i++) {
        try {
          const f = fields[i]
          const fn = String(f.name || '')
          if (fn && String(f.type || '') === 'text') declarados.push(fn)
        } catch (_fi) {}
      }

      // Colunas FÍSICAS atuais da tabela.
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
        console.log('0077 aviso: PRAGMA falhou em ' + name + ': ' + String(errPragma))
      }

      // ALTER para toda coluna declarada que falta na tabela.
      let adicionadas = 0
      for (let d = 0; d < declarados.length; d++) {
        const campo = declarados[d]
        if (fisicas.indexOf(campo) !== -1) continue
        try {
          app
            .db()
            .newQuery('ALTER TABLE ' + name + ' ADD COLUMN "' + campo + "\" TEXT DEFAULT ''")
            .execute()
          adicionadas++
          console.log('0077 reparo: coluna ' + campo + ' ADICIONADA à tabela ' + name)
        } catch (errAlter) {
          console.log('0077 aviso: ALTER ' + name + '.' + campo + ': ' + String(errAlter))
        }
      }
      console.log(
        '0077 fisico: ' +
          name +
          ' — declarados=' +
          declarados.join(',') +
          ' | fisicas=' +
          fisicas.join(',') +
          ' | adicionadas=' +
          adicionadas,
      )
    }
  },
  (app) => {
    // down: no-op (ver comentário no topo).
  },
)
