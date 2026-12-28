// MUNICÍPIO DO DESTINATÁRIO — coluna ibge_code em customers.
//
// Diagnóstico: a revisão pré-transmissão (nfeRevisaoPreTransmissao, 0.0.358)
// aponta "Destinatário: município sem código IBGE" e o hook nfe_transmit_
// route.pb.js JÁ lê customer.get('ibge_code') (cascata 0.0.354 — hint do
// destinatário, linhas ~3762/9819) — mas a coleção `customers` nunca teve a
// coluna: get() devolvia '' em silêncio e o cMun dependia só da tabela IBGE
// por UF+nome (rede). O formulário Minha Empresa já tem o combo UF+Município
// que grava companies.ibge_code (migration 0087) — o cadastro do cliente
// recebe o MESMO recurso (ClienteFormModal), faltava só a coluna.
//
// Esta migração (idempotente — só completa o que falta):
// 1) acrescenta o campo de TEXTO ibge_code (código IBGE de 7 dígitos; MESMOS
//    tipos da companies pela migration 0087);
// 2) backfill DEFENSIVO idempotente — nada é inferido por rede; a pendência
//    "município sem código IBGE" permanece até o usuário escolher o município
//    no cadastro do cliente (combo IBGE) — exatamente como na empresa.
//
// NÃO cria movimentações, NÃO altera saldos, títulos, estoque, PDV, vendas,
// NFS-e nem outros hooks — só o schema de customers (aditivo).
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('customers')
    if (!col.fields.getByName('ibge_code')) {
      col.fields.add(new TextField({ name: 'ibge_code', max: 7 }))
    }
    app.save(col)
    console.log('0089: customers com ibge_code garantido (IBGE 7 dígitos do destinatário)')
  },
  (app) => {
    // Down: não remove o campo — pode conter códigos já cadastrados.
  },
)
