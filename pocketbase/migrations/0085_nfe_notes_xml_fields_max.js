// NFe de produto — 0085: amplia o limite de caracteres dos campos de XML da
// coleção nfe_notes. O XML de NFe assinado (SignatureValue, X509Certificate,
// etc.) tem tipicamente 8–15 mil caracteres e o campo xml_enviado tinha
// max=5000, o que quebrava a transmissão na etapa de persistência com
// "xml_enviado: Must be no more than 5000 character(s)".
//
// IDEMPOTENTE: se o campo já tiver o limite novo (ou não existir), nada muda.
// Confina a nfe_notes nos campos xml_enviado e xml_autorizado — NÃO toca em
// sales, accounts_receivable, banks, pdv_*, nfse_* — regra permanente.
migrate(
  (app) => {
    const XML_MAX = 200000
    const col = app.findCollectionByNameOrId('nfe_notes')
    let changed = false

    const names = ['xml_enviado', 'xml_autorizado']
    for (let i = 0; i < names.length; i++) {
      const name = names[i]
      let field = col.fields.getByName(name)
      if (!field) {
        // Campo ausente: cria já com o limite novo.
        col.fields.add(new TextField({ name: name, max: XML_MAX }))
        changed = true
        console.log('0085: campo ' + name + ' ausente em nfe_notes — criado com max=' + XML_MAX)
        continue
      }
      const currentMax = Number(field.max) || 0
      if (currentMax !== XML_MAX) {
        field.max = XML_MAX
        changed = true
        console.log('0085: campo ' + name + ' de nfe_notes — max ' + currentMax + ' -> ' + XML_MAX)
      }
    }

    if (changed) {
      app.save(col)
      console.log('0085: nfe_notes salvo com limites de XML ampliados (max=' + XML_MAX + ')')
    } else {
      console.log('0085: no-op — campos de XML de nfe_notes já têm max=' + XML_MAX)
    }
  },
  (app) => {
    // down: no-op de segurança. Reverter para max=5000 falharia na validação
    // das notas que já têm XML maior que 5000 chars gravado, então não reverte.
  },
)
