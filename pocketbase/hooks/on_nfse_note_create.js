// NFS-e — hook único de criação de nota (mescla on_nfse_note_number.js +
// on_nfse_note_create.js, que antes ficavam em dois arquivos e dependiam da
// ordem alfabética de carregamento do PocketBase — "c" vinha antes de "n" e a
// descrição do título saía como "NFS-e 0"). Em UM único handler a ordem é
// garantida: 1) número sequencial, 2) título em Contas a Receber.
//
// Numeração sequencial REAL de NFS-e por usuário — atribuída no SERVIDOR. O
// frontend nunca gera número: envia a nota sem 'number' e este hook calcula o
// próximo sequencial com base nas notas já gravadas do mesmo user_id.
//
// Ao gravar a nota, cria o título em Contas a Receber seguindo o fluxo atual do
// ERP. Se a nota for emitida já recebida, o hook de baixa (on_title_settlement.js)
// cria a bank_transaction com 'date' válido. O frontend nunca cria movimentação
// nem mexe no saldo — saldo só via on_bank_transaction_balance.
//
// Guarda anti-duplicidade: se a nota já tem receivable_id, não cria outro.
// Campos usados conferem com o schema real (nenhum campo inexistente):
// nfse_notes: user_id, number, status, dps_payload, iss_value, iss_retained,
//   cbs_value, ibs_value, tomador_data, service_description, service_code,
//   competence_date, gross_value, net_value, receivable_id.
// accounts_receivable: user_id, customer_id, description, amount, due_date,
//   status (select: Pendente/Recebido/Cancelado/Perda), competence_date.
// customers: user_id, document (único por user), name, email, street, number,
//   city, state, zip_code.
//
// A transmissão real ao Padrão Nacional NFS-e (CGNFS-e) ainda NÃO está
// implementada — não há simulação: a nota é gravada com o DPS completo e o
// status "pronta_para_transmissao".

onRecordCreate((e) => {
  const note = e.record

  // 1) Numeração sequencial por usuário (sempre antes de criar o título)
  if (!note.get('number')) {
    try {
      const last = $app.findRecordsByFilter(
        'nfse_notes',
        "user_id = '" + note.get('user_id') + "'",
        '-number',
        1,
        0,
      )
      const nextNumber = last.length > 0 ? Number(last[0].get('number') || 0) + 1 : 1
      note.set('number', nextNumber)
    } catch (err) {
      console.log('Error assigning sequential NFS-e number:', err)
    }
  }

  // 2) Título em Contas a Receber (com guarda anti-duplicidade)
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
        const existing = $app.findRecordsByFilter(
          'customers',
          "user_id = '" + userId + "' && document = '" + doc + "'",
          '',
          1,
          0,
        )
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
