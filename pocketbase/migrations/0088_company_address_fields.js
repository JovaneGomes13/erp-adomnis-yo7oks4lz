// ENDEREÇO DO EMITENTE — colunas neighborhood, address_number e zip em companies.
//
// Diagnóstico: a revisão pré-transmissão (nfeRevisaoPreTransmissao, 0.0.358)
// aponta corretamente "Emitente: bairro não preenchido" e "Emitente: CEP
// ausente ou inválido", mas o formulário Minha Empresa não tinha onde preencher
// esses dados: a coleção `companies` só tinha name/cnpj/email/phone/endereco/
// im/... city/state/ibge_code (0087). O hook nfe_transmit_route.pb.js já lê
// company.neighborhood (cascata 0.0.357) e aceita zip mascarado — faltava a
// coluna e a UI.
//
// Esta migração (idempotente — só completa o que falta):
// 1) acrescenta os campos de TEXTO neighborhood (bairro), address_number (nro)
//    e zip (CEP, 8 dígitos; a máscara 00000-000 fica só na UI);
// 2) NÃO faz backfill de dados — endereço legado fica no campo `endereco`,
//    que o hook já divide como último recurso da cascata do bairro.
//
// NÃO cria movimentações, NÃO altera saldos, títulos, estoque, PDV, vendas,
// NFS-e nem outros hooks — só o schema de companies (aditivo).
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('companies')
    const addText = (name, max) => {
      if (!col.fields.getByName(name)) {
        col.fields.add(new TextField({ name: name, max: max }))
      }
    }
    addText('neighborhood', 60) // bairro — alinha com xBairro (1..60)
    addText('address_number', 20) // número do endereço — xNro
    addText('zip', 12) // CEP — guarda 8 dígitos (máscara só na UI)
    app.save(col)
    console.log('0088: companies com neighborhood/address_number/zip garantidos')
  },
  (app) => {
    // Down: não remove os campos — podem conter dados já cadastrados.
  },
)
