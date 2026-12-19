// NFe de produto — campos do certificado na infraestrutura existente
// (nfse_certificates). IDEMPOTENTE (mesmo padrão 0082). NÃO toca em sales,
// accounts_receivable, banks, pdv_* — regra permanente.
//
// 1) nfse_certificates.kind ('nfse' | 'nfe'): o certificado A1 da NFe reutiliza
//    a MESMA coleção da NFS-e, distinguindo por kind (a rota de transmissão NFe
//    filtra kind = "nfe"). NFS-e existente fica com kind vazio → tratado como
//    'nfse' por todos os caminhos (rota NFS-e filtra por company + sem kind).
// 2) nfse_certificates.file_data: o .pfx CIFRADO em AES-32 fica aqui (texto),
//    fora do file field — a rota NFe decripta com o mesmo par segredo/sufixo do
//    hook de gravação (idêntico ao padrão NFS-e password_enc).
migrate(
  (app) => {
    const certs = app.findCollectionByNameOrId('nfse_certificates')
    if (!certs.fields.getByName('kind')) {
      certs.fields.add(new SelectField({ name: 'kind', values: ['nfse', 'nfe'], maxSelect: 1 }))
    }
    if (!certs.fields.getByName('file_data')) {
      certs.fields.add(new TextField({ name: 'file_data' }))
    }
    app.save(certs)
  },
  (app) => {
    try {
      const certs = app.findCollectionByNameOrId('nfse_certificates')
      certs.fields.removeByName('file_data')
      certs.fields.removeByName('kind')
      app.save(certs)
    } catch {}
  },
)
