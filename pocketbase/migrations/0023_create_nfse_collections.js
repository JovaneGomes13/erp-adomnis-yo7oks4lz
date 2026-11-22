// Cria as coleções do módulo NFS-e (Padrão Nacional / CGNFS-e):
// - nfse_emitters: configuração do emissor (dados da empresa prestadora)
// - nfse_notes: notas emitidas (DPS, valores, status, vínculo com Contas a Receber)
//
// Idempotente: em banco vazio cria as duas coleções; se já existirem, não faz nada.
// Nenhuma coleção existente é alterada (clientes, produtos, títulos, movimentações,
// contas bancárias, categorias, vendas) — apenas adições novas.

migrate(
  (app) => {
    // ---------- nfse_emitters ----------
    let emittersExists = false
    try {
      app.findCollectionByNameOrId('nfse_emitters')
      emittersExists = true
    } catch (err) {
      emittersExists = false
    }

    if (!emittersExists) {
      const emitters = new Collection({
        name: 'nfse_emitters',
        type: 'base',
        listRule: "@request.auth.id != '' && user_id = @request.auth.id",
        viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
        fields: [
          {
            name: 'user_id',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
          },
          { name: 'razao_social', type: 'text', required: true },
          { name: 'cnpj', type: 'text', required: true },
          { name: 'im', type: 'text' },
          {
            name: 'regime',
            type: 'select',
            maxSelect: 1,
            values: ['Simples Nacional', 'Lucro Presumido', 'Lucro Real'],
          },
          // Alíquota municipal de ISS (%)
          { name: 'iss_rate', type: 'number' },
          // Taxa padrão de ISS retido (%)
          { name: 'iss_retention_rate', type: 'number' },
          { name: 'endereco', type: 'text' },
          { name: 'email', type: 'text' },
          // Ambiente fiscal: a transmissão real ainda NÃO está implementada —
          // as notas ficam em "pronta_para_transmissao" com o DPS completo salvo.
          {
            name: 'ambiente',
            type: 'select',
            maxSelect: 1,
            values: ['Homologação', 'Produção'],
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(emitters)
    }

    // ---------- nfse_notes ----------
    let notesExists = false
    try {
      app.findCollectionByNameOrId('nfse_notes')
      notesExists = true
    } catch (err) {
      notesExists = false
    }

    if (!notesExists) {
      const notes = new Collection({
        name: 'nfse_notes',
        type: 'base',
        listRule: "@request.auth.id != '' && user_id = @request.auth.id",
        viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
        fields: [
          {
            name: 'user_id',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
          },
          // Numeração sequencial real por usuário, atribuída pelo hook no servidor
          { name: 'number', type: 'number' },
          {
            name: 'status',
            type: 'select',
            maxSelect: 1,
            values: ['em_digitacao', 'pronta_para_transmissao', 'transmitida', 'cancelada'],
          },
          // Payload completo do DPS (Padrão Nacional NFS-e)
          { name: 'dps_payload', type: 'json' },
          { name: 'iss_value', type: 'number' },
          { name: 'iss_retained', type: 'bool' },
          // Grupo opcional IBS/CBS (Reforma Tributária — LC 214/2025)
          { name: 'cbs_value', type: 'number' },
          { name: 'ibs_value', type: 'number' },
          // Snapshot dos dados do tomador
          { name: 'tomador_data', type: 'json' },
          { name: 'service_description', type: 'text' },
          // Código de serviço da LC 116/2003
          { name: 'service_code', type: 'text' },
          { name: 'competence_date', type: 'date' },
          { name: 'gross_value', type: 'number' },
          { name: 'net_value', type: 'number' },
          // Título de Contas a Receber criado na emissão (mesma regra de hoje)
          {
            name: 'receivable_id',
            type: 'relation',
            collectionId: app.findCollectionByNameOrId('accounts_receivable').id,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(notes)
    }
  },
  (app) => {
    // Down: só remove o que esta migração teria criado
    try {
      app.delete(app.findCollectionByNameOrId('nfse_notes'))
    } catch (err) {}
    try {
      app.delete(app.findCollectionByNameOrId('nfse_emitters'))
    } catch (err) {}
  },
)
