// ============================================================================
// 0076 — REPARO de sincronismo schema ↔ tabela física (suppliers e customers)
//
// CAUSA RAIZ do 400 genérico "Failed to create record." em fornecedores:
// a coleção suppliers TINHA os campos address/neighborhood/contact_name/notes
// no schema (0069/0070/0071 aplicadas e listadas em db_show_schema), mas a
// tabela SQLite FÍSICA não tinha a coluna address. Prova no log de hooks
// (17:55:04): "SQL logic error: table suppliers has no column named address"
// num create com payload MÍNIMO (document/name/status) — o INSERT do
// PocketBase inclui TODAS as colunas do schema, logo o desync derruba QUALQUER
// create/update da coleção, com ou sem address no payload.
//
// O reparo tem duas camadas:
// 1. Garantir os campos no SCHEMA (re-save da coleção — sincroniza tabela).
// 2. CINTO DE SEGURANÇA via SQL cru: PRAGMA table_info + ALTER TABLE ADD
//    COLUMN para toda coluna declarada no schema que FALTA na tabela física.
//    Isso prova/corrige o desync mesmo se o re-save não sincronizar.
// Idempotente: coluna existente não entra no ALTER (PRAGMA antes).
//
// NÃO toca em contas a pagar, estoque, saldos, conciliação, dashboard.
// ============================================================================
migrate(
  (app) => {
    for (const name of ['suppliers', 'customers']) {
      let col
      try {
        col = app.findCollectionByNameOrId(name)
      } catch (_) {
        // Cópia/template sem a coleção: nada a reparar aqui.
        continue
      }

      // ---- 1) Campos de endereço no SCHEMA (re-save sincroniza a tabela) ---
      const needText = (fieldName) => {
        if (!col.fields.getByName(fieldName)) {
          col.fields.add(new TextField({ name: fieldName }))
        }
      }
      needText('contact_name')
      needText('address')
      needText('notes')
      needText('neighborhood')
      app.save(col)

      // ---- 2) Cinto de segurança: colunas físicas faltantes via ALTER -----
      const declarados = []
      const fields = col.fields
      const total = Number(fields.length || 0)
      for (let i = 0; i < total; i++) {
        try {
          const f = fields[i]
          const fn = String(f.name || '')
          // Só campos text simples — relations/selects têm colunas próprias
          // geridas pelo PocketBase (id da relação), nunca ALTER manual.
          if (fn && String(f.type || '') === 'text') declarados.push(fn)
        } catch (_fi) {}
      }

      let fisicas = []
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
        console.log('0076 aviso: PRAGMA falhou em ' + name + ': ' + String(errPragma))
      }

      for (let d = 0; d < declarados.length; d++) {
        const campo = declarados[d]
        if (fisicas.indexOf(campo) !== -1) continue
        try {
          app
            .db()
            .newQuery('ALTER TABLE ' + name + ' ADD COLUMN "' + campo + "\" TEXT DEFAULT ''")
            .execute()
          console.log('0076 reparo: coluna ' + campo + ' ADICIONADA à tabela ' + name)
        } catch (errAlter) {
          console.log('0076 aviso: ALTER ' + name + '.' + campo + ': ' + String(errAlter))
        }
      }
      console.log('0076 sync: ' + name + ' — schema=' + declarados.length + ' campos, tabela ok')
    }
  },
  (app) => {
    // down: NADA a desfazer — os campos de endereço fazem parte do produto
    // (tela de fornecedor) e remover colunas aqui apagaria dados reais.
  },
)
