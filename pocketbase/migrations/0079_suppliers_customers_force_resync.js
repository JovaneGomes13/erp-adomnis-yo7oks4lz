// ============================================================================
// 0079 — REPARO de sincronismo schema ↔ tabela física (suppliers e customers)
//        via SQL cru APENAS — sem reflexão do framework.
//
// Por que 0076/0077/0078 NÃO resolveram: os logs de hooks do backend mostravam
// o create de suppliers falhando com
//   "SQL logic error: table suppliers has no column named address (1)"
// — a tabela SQLite física ficou sem colunas que o schema da coleção declara;
// o INSERT do PocketBase inclui TODAS as colunas do schema, então o desync
// derruba QUALQUER create da coleção (manual, importação e diag).
//
// Por que as versões anteriores desta 0079 quebraram o deploy
// ("Invalid variable type: must be a pointer"): dentro de migrate() o JSVM
// desta instância recusa APIs que exigem ponteiro do framework Go —
// `new Record(col)`, `new SelectField(...)` e a manipulação de
// col.fields (add/removeByName/iteração indexada) explodem no reflexo Go.
// Isto é: qualquer tentativa de tocar o SCHEMA da coleção por aqui falha.
//
// Versão definitiva: NADA de reflexão — apenas raw SQL via app.db()
// (técnica já provada pelas 0075/0076/0077 aplicadas):
//   1. PRAGMA table_info lista as colunas físicas reais;
//   2. ALTER TABLE ADD COLUMN cria as colunas text do produto que FALTA
//      (idempotente: coluna existente nunca entra no ALTER);
//   3. PRAGMA de novo: se algo declarado ainda faltar, a migração falha
//      (nunca mais "aplica sem efeito").
// O schema da coleção NÃO é alterado (ele já está correto no live — ver
// db_show_schema: address/neighborhood/contact_name/notes/status presentes
// em suppliers e customers); só a tabela física é realinhada a ele.
//
// Impacto no cenário completo: NENHUMA regra de API, índice, hook, título,
// saldo, conciliação, estoque ou dashboard é alterado — apenas colunas text
// das duas coleções de cadastro.
// ============================================================================
migrate(
  (app) => {
    const TARGETS = ['suppliers', 'customers']

    // Colunas text do produto (mesma lista de campos text das 0076/0077;
    // relations/selects têm colunas geridas pelo PocketBase — nunca ALTER).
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
      'status',
    ]

    const physicalColumnsOf = (tableName) => {
      const cols = []
      const rows = app
        .db()
        .newQuery('PRAGMA table_info(' + tableName + ')')
        .all()
      for (let r = 0; r < rows.length; r++) {
        try {
          cols.push(String(rows[r].name || ''))
        } catch (_getErr) {}
      }
      return cols
    }

    TARGETS.forEach((name) => {
      const antes = physicalColumnsOf(name)
      if (antes.length === 0) {
        console.log('0079: tabela física ' + name + ' não existe ou sem colunas — nada a fazer')
        return
      }
      console.log('0079: ' + name + ' colunas físicas antes = ' + antes.join(','))

      const adicionadas = []
      TEXT_FIELDS.forEach((campo) => {
        if (antes.indexOf(campo) !== -1) return
        try {
          app
            .db()
            .newQuery('ALTER TABLE ' + name + ' ADD COLUMN "' + campo + "\" TEXT DEFAULT ''")
            .execute()
          adicionadas.push(campo)
          console.log('0079 reparo: coluna ' + campo + ' ADICIONADA à tabela ' + name)
        } catch (errAlter) {
          console.log('0079 aviso: ALTER ' + name + '.' + campo + ': ' + String(errAlter))
        }
      })

      const depois = physicalColumnsOf(name)
      const aindaFaltam = []
      TEXT_FIELDS.forEach((campo2) => {
        if (depois.indexOf(campo2) === -1) aindaFaltam.push(campo2)
      })
      if (aindaFaltam.length > 0) {
        throw new Error(
          '0079: tabela ' + name + ' ainda sem colunas físicas: ' + aindaFaltam.join(','),
        )
      }
      console.log(
        '0079 ok: ' + name + ' — adicionadas=' + adicionadas.join(',') + ' (nenhuma se vazio)',
      )
    })
  },
  (app) => {
    // down: NADA — as colunas fazem parte do produto; removê-las apagaria dados.
  },
)
