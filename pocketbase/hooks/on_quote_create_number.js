// Numeração sequencial de orçamentos (tela Orçamentos, /servicos/orcamentos):
// o número é atribuído no SERVIDOR, antes do e.next() — mesmo padrão do hook
// on_sale_create_number.js para vendas. Antes desta correção o frontend
// calculava o número (max+1) mas createQuote nunca o gravava: todo orçamento
// nascia com number=0 ("Converter orçamento nº 0 em venda?").
//
// Convenções do projeto respeitadas: e.next() primeiro, nenhum campo fantasma
// em e.set (number existe desde a 0072), try/catch na busca do último número
// (erro não pode quebrar o create), sem declarações de top-level.
onRecordCreateRequest((e) => {
  const quote = e.record

  if (!Number(quote.get('number') || 0)) {
    try {
      let nextNumber = 1
      try {
        const last = $app.findRecordsByFilter(
          'quotes',
          "user_id = '" + quote.get('user_id') + "' && number > 0",
          '-number',
          1,
          0,
        )
        if (last.length > 0) nextNumber = Number(last[0].get('number') || 0) + 1
      } catch (err) {
        console.log('on_quote_create_number: fallback para número 1:', err)
      }
      quote.set('number', nextNumber)
    } catch (err) {
      console.log('on_quote_create_number:', err)
    }
  }

  e.next()
}, 'quotes')
