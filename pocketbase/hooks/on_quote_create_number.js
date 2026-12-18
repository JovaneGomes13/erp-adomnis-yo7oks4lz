// Numeração de orçamentos por COMPANY + MODULE (orçamentos de produto e de
// serviço usam a mesma coleção `quotes`, mas cada módulo tem a própria
// sequência; dentro do módulo a sequência é por empresa — multiempresa).
//
// - e.next() primeiro? NÃO: aqui o número precisa existir ANTES da validação
//   do PocketBase (number não é required, mas o usuário pode editar o valor —
//   se editou, respeitamos; se veio 0/vazio, atribuímos max+1 por company+module).
// - Sem top-level: tudo inline no callback (regra JSVM).
// - try/catch na busca: erro não pode quebrar o create.
onRecordCreateRequest((e) => {
  const quote = e.record

  if (!Number(quote.get('number') || 0)) {
    try {
      let nextNumber = 1
      const companyId = quote.get('company') || ''
      const moduleName = quote.get('module') || ''
      let filter = 'number > 0'
      if (companyId) filter += " && company = '" + companyId + "'"
      if (moduleName) filter += " && module = '" + moduleName + "'"
      const last = $app.findRecordsByFilter('quotes', filter, '-number', 1, 0)
      if (last.length > 0) nextNumber = Number(last[0].get('number') || 0) + 1
      quote.set('number', nextNumber)
    } catch (err) {
      console.log('on_quote_create_number:', err)
      // fallback: deixa o PocketBase seguir sem número (0) em vez de derrubar o create
    }
  }

  e.next()
}, 'quotes')
