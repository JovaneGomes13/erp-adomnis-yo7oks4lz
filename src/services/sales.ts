import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany } from '@/lib/company'

export type SaleRecord = {
  id: string
  number: number
  total: number
  payment_method: string
  status: string
  created: string
  user_id: string
  seller_id: string
  expand?: {
    seller_id?: { id: string; name: string }
    customer_id?: { id: string; name: string }
  }
}

export type SaleItemRecord = {
  id: string
  sale_id: string
  product_id: string
  quantity: number
  unit_price: number
  total_price: number
  expand?: { product_id?: { id: string; name: string; price: number } }
}

// Vendas reais gravadas pelo PDV (coleção sales, criada na v0.0.83). A relação
// para cliente não existe no schema — o cliente vem do título de Contas a
// Receber vinculado (accounts_receivable.sale_id), montado na tela.
export async function getSales(): Promise<SaleRecord[]> {
  return (await pb.collection('sales').getFullList({
    sort: '-created',
    filter: withCompanyFilter(),
  })) as unknown as SaleRecord[]
}

// Títulos de Contas a Receber vinculados a vendas (accounts_receivable.sale_id):
// fonte do cliente (expand) e da situação financeira de cada venda.
export async function getReceivablesBySale(): Promise<any[]> {
  return (await pb.collection('accounts_receivable').getFullList({
    filter: withCompanyFilter('sale_id != ""'),
    sort: '-created',
    expand: 'customer_id',
  })) as unknown as any[]
}

export async function getSaleItems(saleId: string): Promise<SaleItemRecord[]> {
  return (await pb.collection('sale_items').getFullList({
    filter: withCompanyFilter(`sale_id = "${saleId}"`),
    sort: 'created',
    expand: 'product_id',
  })) as unknown as SaleItemRecord[]
}

// Exclusão de venda na ordem certa do cenário de hooks do projeto:
// 1) bank_transactions? NÃO — nunca pelo frontend: o hook on_title_settlement.js
//    (delete do título) captura e exclui as movimentações vinculadas e o
//    on_bank_transaction_balance estorna o saldo da conta.
// 2) títulos de Contas a Receber vinculados (sale_id) — o delete de cada um
//    dispara esse hook; nfse_notes vinculadas ao título também saem (o hook
//    on_nfse_note_delete.js só roda na exclusão da nota, então apagamos antes).
// 3) itens da venda (sale_items).
// 4) a venda.
export async function deleteSaleCascade(
  saleId: string,
  opts?: { onProgress?: (step: string) => void },
): Promise<void> {
  const progress = opts?.onProgress ?? (() => {})

  // 1b) orçamentos que apontavam para esta venda voltam a 'aprovado' (sem link
  // para venda apagada; podem ser reconvertidos)
  const orcamentos = await pb.collection('quotes').getFullList({
    filter: withCompanyFilter(`converted_sale_id = "${saleId}"`),
  })
  for (const q of orcamentos) {
    await pb.collection('quotes').update(q.id, { status: 'aprovado', converted_sale_id: '' })
  }

  // 2) títulos vinculados à venda (e notas NFS-e deles)
  const receivables = await pb.collection('accounts_receivable').getFullList({
    filter: withCompanyFilter(`sale_id = "${saleId}"`),
  })
  for (const rec of receivables) {
    const notes = await pb.collection('nfse_notes').getFullList({
      filter: withCompanyFilter(`receivable_id = "${rec.id}"`),
    })
    for (const note of notes) {
      progress('Excluindo nota fiscal vinculada...')
      await pb.collection('nfse_notes').delete(note.id)
    }
    progress('Excluindo título de Contas a Receber...')
    await pb.collection('accounts_receivable').delete(rec.id)
  }

  // 3) itens da venda
  const items = await pb.collection('sale_items').getFullList({
    filter: withCompanyFilter(`sale_id = "${saleId}"`),
  })
  for (const item of items) {
    progress('Excluindo itens da venda...')
    await pb.collection('sale_items').delete(item.id)
  }

  // 4) a venda
  progress('Excluindo a venda...')
  await pb.collection('sales').delete(saleId)
}
