// NFS-e: ao gravar uma nota emitida, cria o título em Contas a Receber,
// seguindo o fluxo atual do ERP. Se a nota for emitida já recebida, o hook de
// baixa (on_title_settlement.js) cria a bank_transaction com 'date' válido
// (receipt_date → cadeia de fallback → agora). O frontend nunca cria
// movimentação nem mexe no saldo — saldo só via on_bank_transaction_balance.
//
// Guarda anti-duplicidade: se a nota já tem receivable_id, não cria outro.
// Campos usados conferem com o schema real (nenhum campo inexistente):
// accounts_receivable: user_id, customer_id, description, amount, due_date,
// status (select: Pendente/Recebido/Cancelado/Perda), competence_date.
// customers: user_id, document (único por user), name, email, street, number,
// city, state, zip_code.

onRecordCreate((e) => {
  const note = e.record
  if (note.get('receivable_id')) {
    e.next()
    return
  }

  try {
    const userId = note.get('user_id')
    const tomador = note.get('tomador_data') || {}
    const net = Number(note.get('net_value') || 0)
    const gross = Number(note.get('gross_value') || 0)
    const retained = !!note.get('iss_retained')
    const competence = note.get('competence_date')
    const number = Number(note.get('number') || 0)

    // Vincula (ou cria) o cliente pelo documento do tomador
    const doc = tomador.doc ? String(tomador.doc).replace(/\D/g, '') : ''
    let clienteId = ''
    if (doc) {
      try {
        const existing = $app.findRecordsByFilter('customers', "document = '" + doc + "'", '', 1, 0)
        if (existing.length > 0) {
          clienteId = existing[0].id
        }
      } catch (err) {}
    }

    if (!clienteId && tomador.nome && doc) {
      try {
        const customer = new Record($app.findCollectionByNameOrId('customers'))
        customer.set('user_id', userId)
        customer.set('document', doc)
        customer.set('name', tomador.nome)
        if (tomador.email) customer.set('email', tomador.email)
        if (tomador.logradouro) customer.set('street', tomador.logradouro)
        if (tomador.numero) customer.set('number', tomador.numero)
        if (tomador.cidade) customer.set('city', tomador.cidade)
        if (tomador.uf) customer.set('state', tomador.uf)
        if (tomador.cep) customer.set('zip_code', String(tomador.cep).replace(/\D/g, ''))
        $app.save(customer)
        clienteId = customer.id
      } catch (err) {
        console.log('NFS-e: could not create customer snapshot:', err)
      }
    }

    const receivable = new Record($app.findCollectionByNameOrId('accounts_receivable'))
    receivable.set('user_id', userId)
    if (clienteId) receivable.set('customer_id', clienteId)
    receivable.set(
      'description',
      'NFS-e ' + number + ' — ' + (note.get('service_description') || ''),
    )
    // ISS retido: título pelo líquido (o ISS não entra no caixa);
    // não retido: título pelo bruto (o ISS é recolhido à prefeitura depois).
    receivable.set('amount', retained ? net : gross)
    receivable.set('due_date', competence || new Date().toISOString())
    receivable.set('competence_date', competence || undefined)
    receivable.set('status', 'Pendente')
    $app.save(receivable)

    note.set('receivable_id', receivable.id)
    $app.save(note)
  } catch (err) {
    console.log('Error creating receivable from NFS-e note:', err)
  }

  e.next()
}, 'nfse_notes')
