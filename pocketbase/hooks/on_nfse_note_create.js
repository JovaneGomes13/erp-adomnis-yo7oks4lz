// NFS-e — hook único de criação de nota (mescla on_nfse_note_number.js +
// on_nfse_note_create.js, que antes ficavam em dois arquivos e dependiam da
// ordem alfabética de carregamento do PocketBase — "c" vinha antes de "n" e a
// descrição do título saía como "NFS-e 0"). Em UM único handler a ordem é
// garantida: 1) número sequencial, 2) título em Contas a Receber.
//
// PADRÃO on_title_settlement.js (fix do 400 "Failed to create record."): o hook
// é onRecordCreateRequest com e.next() PRIMEIRO — a nota é gravada pelo fluxo
// normal do request e os efeitos (título, cliente) vêm DEPOIS. A versão antiga
// usava onRecordCreate (nível DB) com $app.save(note) antes do e.next(): a
// gravação interna persistia a nota, mas o save de request seguinte falhava e o
// PocketBase devolvia 400 — o usuário via "Erro ao emitir" com a nota gravada.
//
// Numeração sequencial REAL de NFS-e por usuário — atribuída no SERVIDOR, antes
// do e.next(), para o número já ir na primeira gravação (descrição do título e
// listagem). O frontend nunca gera número.
//
// NUMERAÇÃO À PROVA DE EXCLUSÃO: o próximo número parte de
// nfse_emitters.last_note_number (campo 0038_add_nfse_last_note_number.js) e só
// cai para "maior número existente + 1" quando a memória estiver vazia — assim,
// excluir a nota de número maior NÃO reutiliza o número.
//
// VÍNCULO COM TÍTULO EXISTENTE (fluxo venda de serviços -> cobrança -> NFS-e):
// se o create já vem com receivable_id preenchido (nota emitida a partir de um
// título de Contas a Receber), a nota apenas REFERENCIA o título — nenhum
// segundo título é criado. O frontend é quem valida o bloqueio de segunda
// emissão (o título já tem nota); aqui a guarda continua valendo.
//
// Campo json (tomador_data): record.get() devolve os bytes crus, NÃO o objeto —
// ler sempre com JSON.parse(record.getString(...)) (convenção do projeto).
//
// Ao gravar a nota, cria o título em Contas a Receber seguindo o fluxo atual do
// ERP. Se a nota for emitida já recebida, o hook de baixa (on_title_settlement.js)
// cria a bank_transaction com 'date' válido. O frontend nunca cria movimentação
// nem mexe no saldo — saldo só via on_bank_transaction_balance.
//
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

onRecordCreateRequest((e) => {
  const note = e.record

  // 1) Numeração sequencial por usuário — ANTES de e.next(), para o número ir
  // na primeira gravação da nota (a descrição do título depende dele).
  if (!note.get('number')) {
    try {
      let nextNumber = 0
      try {
        // Fonte primária: memória persistente do emissor (sobrevive à exclusão
        // de notas — excluir a nota de número maior não reutiliza número).
        const emitter = $app.findFirstRecordByData('nfse_emitters', 'user_id', note.get('user_id'))
        nextNumber = Number(emitter.get('last_note_number') || 0) + 1
      } catch (_) {
        // Sem emissor cadastrado: cai para o fallback antigo (maior número
        // existente + 1).
        const last = $app.findRecordsByFilter(
          'nfse_notes',
          "user_id = '" + note.get('user_id') + "' && number > 0",
          '-number',
          1,
          0,
        )
        nextNumber = last.length > 0 ? Number(last[0].get('number') || 0) + 1 : 1
      }
      note.set('number', nextNumber)
      try {
        const emitter = $app.findFirstRecordByData('nfse_emitters', 'user_id', note.get('user_id'))
        emitter.set('last_note_number', nextNumber)
        $app.save(emitter)
      } catch (_) {
        // Sem emissor: nada a persistir — a próxima nota recalcula pelo fallback.
      }
    } catch (err) {
      console.log('Error assigning sequential NFS-e number:', err)
    }
  }

  e.next()

  // 2) Depois da nota gravada: título em Contas a Receber (padrão
  // on_title_settlement). Guarda anti-duplicidade: se a nota já tem
  // receivable_id, não cria outro.
  if (note.get('receivable_id')) {
    return
  }

  try {
    const userId = note.get('user_id')
    const gross = Number(note.get('gross_value') || 0)
    const net = Number(note.get('net_value') || 0)
    const retained = !!note.get('iss_retained')
    const competence = note.get('competence_date')
    const number = Number(note.get('number') || 0)

    // tomador_data é json: get() devolve bytes crus — parse obrigatório.
    let tomador = {}
    try {
      const parsed = JSON.parse(note.getString('tomador_data') || '{}')
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        tomador = parsed
      }
    } catch (err) {
      console.log('NFS-e: tomador_data inválido (ignorado):', err)
    }

    // Vincula (ou cria) o cliente pelo documento do tomador. O documento no
    // cadastro pode estar formatado (ex.: 163.175.643-53) — compara só dígitos.
    const digits = function (v) {
      return String(v == null ? '' : v).replace(/\D/g, '')
    }
    const doc = digits(tomador.doc)
    let clienteId = ''
    if (doc) {
      try {
        const userCustomers = $app.findRecordsByFilter(
          'customers',
          "user_id = '" + userId + "'",
          '',
          0,
          0,
        )
        for (const c of userCustomers) {
          if (digits(c.get('document')) === doc) {
            clienteId = c.id
            break
          }
        }
      } catch (err) {
        console.log('NFS-e: error looking up customer by document:', err)
      }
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
        if (tomador.cep) customer.set('zip_code', digits(tomador.cep))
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
}, 'nfse_notes')
