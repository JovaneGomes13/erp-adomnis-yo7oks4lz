// Numeração sequencial de vendas por usuário (tela "Vendas de serviços",
// /servicos/vendas): o número é atribuído no SERVIDOR, antes do e.next() — o
// frontend nunca gera número (mesma semântica do hook on_nfse_note_create.js
// para NFS-e). Backfill das vendas antigas: 0039_add_sales_number.js.
//
// Padrão on_title_settlement.js / on_nfse_note_create.js: onRecordCreateRequest
// com e.next() primeiro; nenhum campo fantasma em e.set; try/catch em todo
// findRecordById/findFirstRecordByData (erro não pode quebrar o create do PDV).
onRecordCreateRequest((e) => {
  const sale = e.record

  if (!Number(sale.get('number') || 0)) {
    try {
      let nextNumber = 1
      try {
        const last = $app.findRecordsByFilter(
          'sales',
          "user_id = '" + sale.get('user_id') + "' && number > 0",
          '-number',
          1,
          0,
        )
        if (last.length > 0) nextNumber = Number(last[0].get('number') || 0) + 1
      } catch (err) {
        console.log('on_sale_create_number: fallback para número 1:', err)
      }
      sale.set('number', nextNumber)
    } catch (err) {
      console.log('on_sale_create_number:', err)
    }
  }

  e.next()
}, 'sales')
