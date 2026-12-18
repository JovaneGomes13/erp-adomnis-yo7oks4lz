/**
 * ORÇAMENTO DE PRODUTOS — campos do modelo Conta Azul (tela "Novo orçamento").
 *
 * A coleção `quotes` (0072) era compartilhada entre orçamentos de SERVIÇO e de
 * PRODUTO; este migration adiciona o discriminador `module` ('servico' |
 * 'produto') e os campos que faltam para o formulário do modelo:
 *   quotes:       module, tipo_venda, vendedor, descricao, previsao_entrega,
 *                 obs_pagamento, obs_nota
 *   quote_items:  discount_kind ('R$' | '%')
 *
 * Backfill: registros existentes (criados pela tela de serviços) recebem
 * module='servico' — nenhuma lista muda de lugar. NADA de reflexão/new Record
 * (JSVM): só findCollection/add fields e loop for simples. NÃO toca em sales,
 * accounts_receivable, bank_accounts, pdv_* (regra permanente do usuário).
 * IDEMPOTENTE: só cria campo que falta e só backfila module vazio.
 */
migrate(
  (app) => {
    const quotes = app.findCollectionByNameOrId('quotes')

    if (!quotes.fields.getByName('module')) {
      quotes.fields.add(
        new SelectField({ name: 'module', values: ['servico', 'produto'], maxSelect: 1 }),
      )
    }
    if (!quotes.fields.getByName('tipo_venda')) {
      quotes.fields.add(
        new SelectField({
          name: 'tipo_venda',
          values: ['orcamento', 'venda_avulsa'],
          maxSelect: 1,
        }),
      )
    }
    if (!quotes.fields.getByName('vendedor')) {
      quotes.fields.add(new TextField({ name: 'vendedor' }))
    }
    if (!quotes.fields.getByName('descricao')) {
      quotes.fields.add(new TextField({ name: 'descricao' }))
    }
    if (!quotes.fields.getByName('previsao_entrega')) {
      quotes.fields.add(new DateField({ name: 'previsao_entrega' }))
    }
    if (!quotes.fields.getByName('obs_pagamento')) {
      quotes.fields.add(new TextField({ name: 'obs_pagamento' }))
    }
    if (!quotes.fields.getByName('obs_nota')) {
      quotes.fields.add(new TextField({ name: 'obs_nota' }))
    }
    app.save(quotes)

    const items = app.findCollectionByNameOrId('quote_items')
    if (!items.fields.getByName('discount_kind')) {
      items.fields.add(
        new SelectField({ name: 'discount_kind', values: ['R$', '%'], maxSelect: 1 }),
      )
    }
    app.save(items)

    // Backfill: orçamentos anteriores vieram todos da tela de serviços.
    // Filtro por module vazio — idempotente (2ª execução não acha nada).
    const existentes = app.findRecordsByFilter('quotes', "module = ''", '', 0, 0)
    for (const q of existentes) {
      q.set('module', 'servico')
      app.save(q)
    }
  },
  (app) => {
    // Reversão: campos novos ficam (dados reais podem existir); sem drop.
  },
)
