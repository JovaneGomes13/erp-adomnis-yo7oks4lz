// NFS-e — 0061: força a criação do campo password_enc em nfse_certificates.
//
// Fatos (diagnóstico 0.0.178/0.0.179): a 0058 declarou o campo, mas ele NUNCA
// chegou à coleção ativa; a 0060 disse "aplicada" e TAMBÉM não criou — em ambos
// os casos o apply com `hidden: true` num TextField foi descartado
// silenciosamente pelo apply desta instância (o registro continuou sem o campo
// e a rota de transmissão devolvia 400 NO_PASSWORD instantâneo, sem log).
//
// Esta migration NÃO usa hidden: usa um TextField puro (apenas name+max) e
// força o save até o campo existir de verdade na coleção recarregada. O
// impacto de não ser hidden é mínimo: o valor é um blob cifrado (nunca texto
// puro) e o frontend NUNCA o lê — a UI mostra "••••" e só envia password_plain
// no corpo do request quando o usuário digita a senha.
//
// IDEMPOTENTE: se o campo já existir, no-op (replay seguro em banco vazio).
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_certificates')
    let exists = false
    try {
      exists = !!col.fields.getByName('password_enc')
    } catch (err) {
      exists = false
    }
    if (exists) {
      console.log('migration 0061: password_enc já existe — nada a fazer')
      return
    }
    col.fields.add(new TextField({ name: 'password_enc', max: 4096 }))
    app.save(col)

    // Verifica de verdade (0058/0060 "passaram" sem criar o campo).
    const check = app.findCollectionByNameOrId('nfse_certificates')
    if (!check.fields.getByName('password_enc')) {
      throw new Error(
        'migration 0061: campo password_enc não persistiu após app.save — abortando para diagnóstico',
      )
    }
    console.log('migration 0061: campo password_enc criado e verificado em nfse_certificates')
  },
  (app) => {
    const col = app.findCollectionByNameOrId('nfse_certificates')
    let exists = false
    try {
      exists = !!col.fields.getByName('password_enc')
    } catch (err) {
      exists = false
    }
    if (exists) {
      col.fields.removeByName('password_enc')
      app.save(col)
    }
  },
)
