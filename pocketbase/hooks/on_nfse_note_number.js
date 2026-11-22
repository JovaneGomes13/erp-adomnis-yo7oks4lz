// Numeração sequencial REAL de NFS-e por usuário — atribuída no SERVIDOR.
// O frontend nunca gera número aleatório: envia a nota sem 'number' e este hook
// calcula o próximo sequencial com base nas notas já gravadas do mesmo user_id.
//
// Roda ANTES de on_nfse_note_create.js (mesmo evento onRecordCreate de
// nfse_notes; a ordem de registro define a execução), pois aquele hook usa
// note.get('number') na descrição do título.
//
// A transmissão real ao Padrão Nacional NFS-e (CGNFS-e) ainda NÃO está
// implementada — não há simulação: a nota é gravada com o DPS completo e o
// status "pronta_para_transmissao".

onRecordCreate((e) => {
  const note = e.record
  if (note.get('number')) {
    e.next()
    return
  }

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

  e.next()
}, 'nfse_notes')
