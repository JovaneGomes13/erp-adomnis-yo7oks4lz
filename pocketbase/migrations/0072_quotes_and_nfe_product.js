/**
 * ORÇAMENTOS DE PRODUTOS + FASE 1 NFe (modelo 55) — tarefa do usuário.
 *
 * IDEMPOTENTE: cria só o que falta, nunca recria coleção/campo existente
 * (mesmo padrão de 0069). TRES partes:
 *
 * 1) Coleção `quotes` (orçamentos de venda de produtos — estilo Conta Azul):
 *    status aberto/aprovado/rejeitado/convertido, cliente, validade, totais e
 *    vínculo converted_sale_id para a conversão em venda de produto.
 * 2) Coleção `quote_items` (itens do orçamento: produto, qtd, preço,
 *    desconto, total).
 * 3) Campos fiscais de NFe em `products` (nfe_origem, nfe_csosn, nfe_cst,
 *    nfe_cfop — NCM já existe) + coleção `nfe_notes` (notas de produto
 *    autorizadas importadas de volta, vinculadas à venda).
 *
 * NÃO toca em sales, accounts_receivable, bank_accounts, pdv_* — financeiro,
 * bancos e PDV intocados (regra permanente do usuário).
 */
migrate(
  (app) => {
    const companiesId = app.findCollectionByNameOrId('companies').id
    const usersId = '_pb_users_auth_'

    // ---------- 1) quotes ----------
    let quotes
    try {
      quotes = app.findCollectionByNameOrId('quotes')
    } catch {
      quotes = new Collection({ name: 'quotes', type: 'base' })
      quotes.fields.add(new AutodateField({ name: 'created', onCreate: true }))
      quotes.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      app.save(quotes)
    }
    if (!quotes.fields.getByName('user_id')) {
      quotes.fields.add(
        new RelationField({ name: 'user_id', collectionId: usersId, maxSelect: 1, required: true }),
      )
    }
    if (!quotes.fields.getByName('company')) {
      quotes.fields.add(
        new RelationField({ name: 'company', collectionId: companiesId, maxSelect: 1 }),
      )
    }
    if (!quotes.fields.getByName('number')) {
      quotes.fields.add(new NumberField({ name: 'number' }))
    }
    if (!quotes.fields.getByName('status')) {
      quotes.fields.add(
        new SelectField({
          name: 'status',
          values: ['aberto', 'aprovado', 'rejeitado', 'convertido'],
          maxSelect: 1,
        }),
      )
    }
    if (!quotes.fields.getByName('customer_id')) {
      quotes.fields.add(
        new RelationField({
          name: 'customer_id',
          collectionId: app.findCollectionByNameOrId('customers').id,
          maxSelect: 1,
        }),
      )
    }
    if (!quotes.fields.getByName('customer_name')) {
      quotes.fields.add(new TextField({ name: 'customer_name' }))
    }
    if (!quotes.fields.getByName('issue_date')) {
      quotes.fields.add(new DateField({ name: 'issue_date' }))
    }
    if (!quotes.fields.getByName('valid_until')) {
      quotes.fields.add(new DateField({ name: 'valid_until' }))
    }
    if (!quotes.fields.getByName('discount')) {
      quotes.fields.add(new NumberField({ name: 'discount' }))
    }
    if (!quotes.fields.getByName('total')) {
      quotes.fields.add(new NumberField({ name: 'total' }))
    }
    if (!quotes.fields.getByName('notes')) {
      quotes.fields.add(new TextField({ name: 'notes' }))
    }
    if (!quotes.fields.getByName('converted_sale_id')) {
      quotes.fields.add(
        new RelationField({
          name: 'converted_sale_id',
          collectionId: app.findCollectionByNameOrId('sales').id,
          maxSelect: 1,
        }),
      )
    }
    const quoteRule =
      "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)"
    quotes.listRule = quoteRule
    quotes.viewRule = quoteRule
    quotes.createRule = "@request.auth.id != ''"
    quotes.updateRule = quoteRule
    quotes.deleteRule = quoteRule
    app.save(quotes)

    // ---------- 2) quote_items ----------
    let items
    try {
      items = app.findCollectionByNameOrId('quote_items')
    } catch {
      items = new Collection({ name: 'quote_items', type: 'base' })
      items.fields.add(new AutodateField({ name: 'created', onCreate: true }))
      items.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      app.save(items)
    }
    if (!items.fields.getByName('user_id')) {
      items.fields.add(
        new RelationField({ name: 'user_id', collectionId: usersId, maxSelect: 1, required: true }),
      )
    }
    if (!items.fields.getByName('company')) {
      items.fields.add(
        new RelationField({ name: 'company', collectionId: companiesId, maxSelect: 1 }),
      )
    }
    if (!items.fields.getByName('quote_id')) {
      items.fields.add(
        new RelationField({
          name: 'quote_id',
          collectionId: app.findCollectionByNameOrId('quotes').id,
          maxSelect: 1,
          required: true,
        }),
      )
    }
    if (!items.fields.getByName('product_id')) {
      items.fields.add(
        new RelationField({
          name: 'product_id',
          collectionId: app.findCollectionByNameOrId('products').id,
          maxSelect: 1,
        }),
      )
    }
    if (!items.fields.getByName('description')) {
      items.fields.add(new TextField({ name: 'description' }))
    }
    if (!items.fields.getByName('quantity')) {
      items.fields.add(new NumberField({ name: 'quantity' }))
    }
    if (!items.fields.getByName('unit_price')) {
      items.fields.add(new NumberField({ name: 'unit_price' }))
    }
    if (!items.fields.getByName('discount')) {
      items.fields.add(new NumberField({ name: 'discount' }))
    }
    if (!items.fields.getByName('total_price')) {
      items.fields.add(new NumberField({ name: 'total_price' }))
    }
    const itemRule =
      "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)"
    items.listRule = itemRule
    items.viewRule = itemRule
    items.createRule = "@request.auth.id != ''"
    items.updateRule = itemRule
    items.deleteRule = itemRule
    app.save(items)

    // ---------- 3a) campos fiscais NFe em products ----------
    const prod = app.findCollectionByNameOrId('products')
    if (!prod.fields.getByName('nfe_origem')) {
      prod.fields.add(
        new SelectField({
          name: 'nfe_origem',
          values: ['0', '1', '2', '3', '4', '5', '6', '7', '8'],
          maxSelect: 1,
        }),
      )
    }
    if (!prod.fields.getByName('nfe_csosn')) {
      prod.fields.add(
        new SelectField({
          name: 'nfe_csosn',
          values: ['101', '102', '103', '201', '202', '203', '300', '400', '500', '900'],
          maxSelect: 1,
        }),
      )
    }
    if (!prod.fields.getByName('nfe_cst')) {
      prod.fields.add(
        new SelectField({
          name: 'nfe_cst',
          values: ['00', '10', '20', '30', '40', '41', '50', '51', '60', '70', '90'],
          maxSelect: 1,
        }),
      )
    }
    if (!prod.fields.getByName('nfe_cfop')) {
      prod.fields.add(new TextField({ name: 'nfe_cfop' }))
    }
    app.save(prod)

    // ---------- 3b) nfe_notes (notas de produto autorizadas importadas) ----------
    let notes
    try {
      notes = app.findCollectionByNameOrId('nfe_notes')
    } catch {
      notes = new Collection({ name: 'nfe_notes', type: 'base' })
      notes.fields.add(new AutodateField({ name: 'created', onCreate: true }))
      notes.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      app.save(notes)
    }
    if (!notes.fields.getByName('user_id')) {
      notes.fields.add(
        new RelationField({ name: 'user_id', collectionId: usersId, maxSelect: 1, required: true }),
      )
    }
    if (!notes.fields.getByName('company')) {
      notes.fields.add(
        new RelationField({ name: 'company', collectionId: companiesId, maxSelect: 1 }),
      )
    }
    if (!notes.fields.getByName('sale_id')) {
      notes.fields.add(
        new RelationField({
          name: 'sale_id',
          collectionId: app.findCollectionByNameOrId('sales').id,
          maxSelect: 1,
        }),
      )
    }
    if (!notes.fields.getByName('number')) {
      notes.fields.add(new TextField({ name: 'number' }))
    }
    if (!notes.fields.getByName('series')) {
      notes.fields.add(new TextField({ name: 'series' }))
    }
    if (!notes.fields.getByName('access_key')) {
      notes.fields.add(new TextField({ name: 'access_key' }))
    }
    if (!notes.fields.getByName('status')) {
      notes.fields.add(
        new SelectField({ name: 'status', values: ['autorizada', 'cancelada'], maxSelect: 1 }),
      )
    }
    if (!notes.fields.getByName('issued_at')) {
      notes.fields.add(new DateField({ name: 'issued_at' }))
    }
    if (!notes.fields.getByName('total_products')) {
      notes.fields.add(new NumberField({ name: 'total_products' }))
    }
    if (!notes.fields.getByName('total')) {
      notes.fields.add(new NumberField({ name: 'total' }))
    }
    if (!notes.fields.getByName('items_data')) {
      notes.fields.add(new JSONField({ name: 'items_data' }))
    }
    if (!notes.fields.getByName('dest_data')) {
      notes.fields.add(new JSONField({ name: 'dest_data' }))
    }
    if (!notes.fields.getByName('xml_autorizado')) {
      notes.fields.add(new TextField({ name: 'xml_autorizado' }))
    }
    const noteRule =
      "@request.auth.id != '' && (@request.auth.company = company || company = '' || user_id = @request.auth.id)"
    notes.listRule = noteRule
    notes.viewRule = noteRule
    notes.createRule = "@request.auth.id != ''"
    notes.updateRule = noteRule
    notes.deleteRule = noteRule
    app.save(notes)
  },
  (app) => {
    // Down: remove apenas o que esta migration cria (best-effort).
    try {
      const notes = app.findCollectionByNameOrId('nfe_notes')
      notes.fields.removeByName('xml_autorizado')
      notes.fields.removeByName('dest_data')
      notes.fields.removeByName('items_data')
      notes.fields.removeByName('total')
      notes.fields.removeByName('total_products')
      notes.fields.removeByName('issued_at')
      notes.fields.removeByName('status')
      notes.fields.removeByName('access_key')
      notes.fields.removeByName('series')
      notes.fields.removeByName('number')
      notes.fields.removeByName('sale_id')
      app.save(notes)
    } catch {}
    try {
      const prod = app.findCollectionByNameOrId('products')
      prod.fields.removeByName('nfe_cfop')
      prod.fields.removeByName('nfe_cst')
      prod.fields.removeByName('nfe_csosn')
      prod.fields.removeByName('nfe_origem')
      app.save(prod)
    } catch {}
  },
)
