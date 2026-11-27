// Fix: "Failed to create record" ao criar conta financeira com Saldo Inicial 0,00.
//
// Causa raiz verificada no schema live: bank_accounts.current_balance é number
// REQUIRED. No PocketBase, número 0 é tratado como valor vazio em campo
// required — a validação "validation_required" rejeita qualquer conta criada
// com saldo inicial zero (caso exato do print: "Empréstimo - Sócio", 0,00).
//
// O saldo corrente da conta é propriedade exclusiva do hook
// on_bank_transaction_balance (o frontend nunca altera saldo). Tornar o campo
// opcional não muda nenhum cálculo: contas recém-criadas passam a nascer com
// saldo 0 em vez de falhar; contas existentes não são tocadas.
//
// Impacto: saldos, conciliação, contas a pagar/receber, DRE e estoque seguem
// intatos — nada que leia current_balance muda de comportamento (o valor
// continua existindo, default 0).
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('bank_accounts')
    const field = col.fields.getByName('current_balance')
    if (field) {
      field.required = false
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('bank_accounts')
    const field = col.fields.getByName('current_balance')
    if (field) {
      field.required = true
      app.save(col)
    }
  },
)
