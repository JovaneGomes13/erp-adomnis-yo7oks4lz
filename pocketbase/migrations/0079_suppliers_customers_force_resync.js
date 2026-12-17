// ============================================================================
// 0079 — REPARO FORÇADO de sincronismo schema ↔ tabela física
//        (suppliers e customers)
//
// Por que 0076/0077/0078 NÃO resolveram: os logs de hooks do backend
// (11:18 de hoje) mostram o create de suppliers falhando com
//   "SQL logic error: table suppliers has no column named address (1)"
// mesmo com as migrations 0076–0078 aplicadas. O INSERT do PocketBase inclui
// TODAS as colunas do schema declarado, então a tabela física sem `address`
// derruba QUALQUER create — manual, importação e diag.
//
// Lição das anteriores:
// 1. 0076 apenas re-salvava a coleção sem mudança real — sem diff de campos o
//    PocketBase pula a DDL e a tabela continua errada.
// 2. 0077/0078 tentavam ALTER com catch silencioso — se falhasse, a migração
//    "aplicava" sem efeito algum.
//
// Estratégia da 0079 (idempotente, só APIs já provadas neste projeto):
//   a) PRAGMA table_info revela as colunas físicas reais;
//   b) para cada campo declarado cuja COLUNA FÍSICA falta: remove o campo do
//      schema (removeByName) e salva — sem diff, o PB pula DDL; depois
//      re-adiciona o campo e salva — aí o PB VÊ campo novo e executa
//      ADD COLUMN de verdade;
//   c) dados: nada a preservar — a coluna não existe fisicamente, logo não
//      há valor algum nela (esta é justamente a anomalia);
//   d) SELF-TEST: cria um registro real via new Record + app.save e o apaga.
//      Se falhar, a migração inteira falha (rollback) — nunca mais "aplica
//      sem efeito".
//
// Campos sincronizados: status, address, neighborhood, contact_name, notes.
//
// Impacto no cenário completo: NENHUMA regra de API, índice, hook, título,
// saldo, conciliação, estoque ou dashboard é alterado. Apenas a estrutura
// física das duas coleções de cadastro é realinhada ao schema declarado.
// ============================================================================
migrate(
  (app) => {
    const TARGETS = ['suppliers', 'customers']

    // Colunas físicas reais da tabela (mesma técnica das 0076/0077).
    const physicalColumnsOf = (tableName) => {
      const cols = []
      const rows = app
        .db()
        .newQuery('PRAGMA table_info(' + tableName + ')')
        .all()
      for (let r = 0; r < rows.length; r++) {
        cols.push(String(rows[r].name || ''))
      }
      return cols
    }

    for (const name of TARGETS) {
      let col
      try {
        col = app.findCollectionByNameOrId(name)
      } catch (_e) {
        console.log('0079: coleção ' + name + ' não existe nesta cópia — nada a fazer')
        continue
      }
      if (!app.hasTable(name)) {
        console.log('0079: tabela física ' + name + ' não existe — nada a fazer')
        continue
      }

      const fisicas = physicalColumnsOf(name)
      console.log('0079: ' + name + ' colunas físicas antes = ' + fisicas.join(','))

      const criticos = ['status', 'address', 'neighborhood', 'contact_name', 'notes']

      // ---- b) remove do schema todo campo declarado sem coluna física -----
      let removei = []
      for (let c = 0; c < criticos.length; c++) {
        const campo = criticos[c]
        if (fisicas.indexOf(campo) !== -1) continue // coluna existe: não mexe
        if (col.fields.getByName(campo)) {
          col.fields.removeByName(campo)
          removei.push(campo)
        }
      }
      if (removei.length > 0) {
        app.save(col)
        console.log('0079: ' + name + ' campos removidos do schema = ' + removei.join(','))
      }

      // ---- re-adiciona os campos removidos (força o ADD COLUMN real) ------
      const adicionados = []
      for (let r1 = 0; r1 < removei.length; r1++) {
        const campo = removei[r1]
        if (col.fields.getByName(campo)) continue
        if (campo === 'status') {
          col.fields.add(new SelectField({ name: 'status', values: ['Ativo', 'Inativo'] }))
        } else {
          col.fields.add(new TextField({ name: campo }))
        }
        adicionados.push(campo)
      }
      if (adicionados.length > 0) {
        app.save(col)
        console.log('0079: ' + name + ' campos re-adicionados = ' + adicionados.join(','))
      }

      // ---- confere a tabela física depois do save -------------------------
      const fisicasDepois = physicalColumnsOf(name)
      const aindaFaltam = []
      for (let c2 = 0; c2 < criticos.length; c2++) {
        if (fisicasDepois.indexOf(criticos[c2]) === -1) aindaFaltam.push(criticos[c2])
      }
      if (aindaFaltam.length > 0) {
        throw new Error(
          '0079: após re-sync, tabela ' + name + ' ainda sem colunas: ' + aindaFaltam.join(','),
        )
      }

      // ---- d) SELF-TEST: create real + delete ------------------------------
      const users = app.findRecordsByFilter('users', '', '', 1, 0)
      let selfTest = 'pulada (sem usuários nesta cópia)'
      if (users.length > 0) {
        let rec = null
        try {
          rec = new Record(col)
          rec.set('user_id', users[0].id)
          rec.set('document', 'SYNC-TEST-0079')
          rec.set('name', 'Teste de sincronismo 0079')
          rec.set('status', 'Ativo')
          rec.set('address', 'rua de teste')
          rec.set('neighborhood', 'bairro de teste')
          rec.set('contact_name', 'contato de teste')
          rec.set('notes', 'nota de teste')
          app.save(rec)
          selfTest = 'OK'
        } catch (testErr) {
          throw new Error('0079 self-test de ' + name + ' falhou: ' + String(testErr))
        } finally {
          if (rec && selfTest === 'OK') {
            try {
              app.delete(rec)
            } catch (delErr) {
              console.log('0079 aviso: limpeza do teste: ' + String(delErr))
            }
          }
        }
      }

      console.log('0079: ' + name + ' sincronizado — self-test: ' + selfTest)
    }
  },
  (app) => {
    // down: NADA — as colunas fazem parte do produto; removê-las apagaria dados.
  },
)
