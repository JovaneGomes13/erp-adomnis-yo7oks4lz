// Guarda de conversão de orçamentos (coleção `quotes`, compartilhada pelos
// módulos de PRODUTO e de SERVIÇO): o servidor passa a recusar a SEGUNDA
// conversão — o frontend já bloqueia ("Orçamento já convertido em venda."),
// mas a regra final é do servidor, senão duas conversões em disputa criam
// duas vendas, dois títulos a receber e baixam o estoque duas vezes.
//
// Regras:
// 1) Orçamento com status 'convertido' NÃO aceita outra update de status
//    'convertido' (dupla conversão).
// 2) Orçamento com converted_sale_id preenchido não pode perder o vínculo
//    EXCETO quando a update também devolve status 'aprovado' — esse é o
//    caminho legítimo do deleteSaleCascade (venda apagada → orçamento volta
//    a 'aprovado' e pode ser reconvertido).
//
// Padrão JSVM do projeto: sem top-level além do callback; e.next() no fim.
// deleteSaleCascade (frontend) e a conversão (product-quotes/quote-conversion)
// continuam funcionando: a conversão gravada vem de status 'aprovado'.

onRecordUpdateRequest((e) => {
  const quote = e.record
  const original = quote.original()

  const statusOriginal = String(original.get('status') || '')
  const statusNovo = String(quote.get('status') || '')
  const vendaOriginal = String(original.get('converted_sale_id') || '')
  const vendaNova = String(quote.get('converted_sale_id') || '')

  if (statusOriginal === 'convertido' && statusNovo === 'convertido') {
    throw new ValidationError(
      'status',
      'Orçamento já convertido em venda — não pode ser convertido de novo.',
    )
  }

  if (vendaOriginal && !vendaNova && statusNovo !== 'aprovado') {
    throw new ValidationError(
      'converted_sale_id',
      'Orçamento convertido não pode perder o vínculo com a venda — use Excluir para desfazer.',
    )
  }

  e.next()
}, 'quotes')
