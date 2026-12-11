/**
 * MODO FORNECEDORES — cadastro completo (tarefa do usuário).
 *
 * A coleção `suppliers` já existe (migration 0008). Esta migration é
 * IDEMPOTENTE e apenas COMPLETA o cadastro:
 *  - contact_name, address, notes: campos pedidos pelo usuário;
 *  - company: já existe no live (0042) — adicionada aqui só se faltar
 *    (cópia/template sem 0042 aplicada);
 *  - índice único por (company, document): um MESMO CNPJ pode pertencer a
 *    empresas diferentes — o índice antigo (document, user_id) é substituído
 *    para não bloquear o segundo cadastro da empresa.
 *
 * NÃO toca em contas a pagar, estoque nem qualquer outra coleção.
 */
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('suppliers')

    if (!col.fields.getByName('contact_name')) {
      col.fields.add(new TextField({ name: 'contact_name' }))
    }
    if (!col.fields.getByName('address')) {
      col.fields.add(new TextField({ name: 'address' }))
    }
    if (!col.fields.getByName('notes')) {
      col.fields.add(new TextField({ name: 'notes' }))
    }
    if (!col.fields.getByName('status')) {
      col.fields.add(
        new SelectField({ name: 'status', values: ['Ativo', 'Inativo'], maxSelect: 1 }),
      )
    }
    if (!col.fields.getByName('company')) {
      col.fields.add(
        new RelationField({
          name: 'company',
          collectionId: app.findCollectionByNameOrId('companies').id,
          maxSelect: 1,
        }),
      )
    }

    col.removeIndex('idx_suppliers_document_user')
    col.addIndex(
      'idx_suppliers_company_document',
      true,
      'company, document',
      "coalesce(company, '') <> ''",
    )

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('suppliers')
    col.removeIndex('idx_suppliers_company_document')
    col.addIndex('idx_suppliers_document_user', true, 'document, user_id', '')
    col.fields.removeByName('contact_name')
    col.fields.removeByName('address')
    col.fields.removeByName('notes')
    app.save(col)
  },
)
