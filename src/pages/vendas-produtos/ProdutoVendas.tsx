import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ban, Plus, Send, Trash2 } from 'lucide-react'
import { FileText } from 'lucide-react'
import { brl, fmtDate, todayISO } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { useProductSaleData } from '@/hooks/use-product-sale-data'
import { useRealtime } from '@/hooks/use-realtime'
import { ProductSalePaymentFields } from '@/components/vendas-produtos/ProductSalePaymentFields'
import NfeEmitDialog from '@/components/vendas-produtos/NfeEmitDialog'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { createProductSale, cancelProductSale } from '@/services/product-sales'
import { getSales, getSaleItems, type SaleRecord } from '@/services/sales'
import { getNfeProductNotes } from '@/services/nfe-product'
import type { QuoteItemInput, QuoteSalePayment } from '@/services/quote-conversion'

/** Status da NFe da venda, para a coluna/badge da listagem (só leitura). */
interface NfeVendaStatus {
  status: string
  number: string
  motivo: string
}

/** Tons iguais aos badges de status já usados no app (NfseEmitidasList). */
function nfeBadgeOf(n: NfeVendaStatus | undefined): {
  label: string
  className: string
  title: string
} {
  if (!n)
    return {
      label: 'Sem nota',
      className: 'bg-muted text-muted-foreground',
      title: 'Nenhuma NFe gerada para esta venda.',
    }
  if (n.status === 'autorizada')
    return {
      label: 'Autorizada' + (n.number ? ' · Nº ' + n.number : ''),
      className: 'bg-emerald-100 text-emerald-800',
      title: 'NFe autorizada pela SEFAZ' + (n.number ? ' — nº ' + n.number : '') + '.',
    }
  if (n.status === 'rejeitada')
    return {
      label: 'Rejeitada' + (n.number ? ' · Nº ' + n.number : ''),
      className: 'bg-rose-100 text-rose-800',
      title: n.motivo || 'NFe rejeitada pela SEFAZ.',
    }
  if (n.status === 'cancelada')
    return {
      label: 'Cancelada' + (n.number ? ' · Nº ' + n.number : ''),
      className: 'bg-muted text-muted-foreground',
      title: 'NFe cancelada.',
    }
  if (n.status === 'erro')
    return {
      label: 'Erro',
      className: 'bg-rose-100 text-rose-800',
      title: n.motivo || 'Falha na transmissão da NFe.',
    }
  return {
    label: 'Processando',
    className: 'bg-sky-100 text-sky-800',
    title: 'NFe em transmissão (aguardando a SEFAZ).',
  }
}

const EMPTY_ITEM: QuoteItemInput = {
  product_id: '',
  description: '',
  quantity: 1,
  unit_price: 0,
  discount: 0,
  total_price: 0,
}

/**
 * VENDAS DE PRODUTOS — vendas da coleção `sales` que têm itens de produto
 * (sale_items.item_kind='produto'). Venda manual com baixa de estoque
 * server-side (hook on_sale_item_stock.js) e cancelamento que devolve estoque
 * (on_sale_item_stock_delete.js) e apaga títulos não recebidos.
 */
export default function ProdutoVendas() {
  const { toast } = useToast()
  const { produtos, clientes, categoriasReceita, loading: dadosLoading } = useProductSaleData()
  const [sales, setSales] = useState<SaleRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [cliente, setCliente] = useState('')
  const [status, setStatus] = useState('todos')

  // Modal de venda manual
  const [modalOpen, setModalOpen] = useState(false)
  const [customerId, setCustomerId] = useState('')
  const [issueDate, setIssueDate] = useState(todayISO())
  const [items, setItems] = useState<QuoteItemInput[]>([{ ...EMPTY_ITEM }])
  const [pay, setPay] = useState<QuoteSalePayment>({
    forma: '',
    categoryId: '',
    parcelado: false,
    parcelas: '2',
    primeiroVencimento: todayISO(),
  })
  const [saving, setSaving] = useState(false)
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [cancelando, setCancelando] = useState(false)

  // Emissão de NFe — mesmo diálogo compartilhado dos orçamentos de produtos.
  const [emitSale, setEmitSale] = useState<SaleRecord | null>(null)

  // Status NFe por venda (só leitura, exibição): sale_id -> {status, number, motivo}
  const [nfePorVenda, setNfePorVenda] = useState<Record<string, NfeVendaStatus>>({})

  const load = useCallback(async () => {
    try {
      const list = await getSales()
      // Só vendas com pelo menos um item de PRODUTO — as de serviço ficam na
      // tela própria (Vendas de serviços) e o PDV segue intocado.
      const comProduto: SaleRecord[] = []
      for (const s of list) {
        if (s.status === 'Cancelado') continue
        const its = await getSaleItems(s.id)
        if (
          its.some(
            (it) => String((it as unknown as { item_kind?: string }).item_kind || '') === 'produto',
          )
        ) {
          comProduto.push(s)
        }
      }
      setSales(comProduto)
      setErro('')
      // Status NFe por venda (só leitura para exibir a coluna/badge "NFe").
      try {
        const notes = await getNfeProductNotes()
        const map: Record<string, NfeVendaStatus> = {}
        for (const n of notes) {
          const sid = String(n.sale_id || '')
          if (!sid) continue
          const prev = map[sid]
          // Nota autorizada ganha de qualquer outra; senão, a mais recente.
          if (!prev || n.status === 'autorizada')
            map[sid] = {
              status: n.status,
              number: n.number || '',
              motivo:
                String(
                  (n as unknown as { motivo_rejeicao?: string; xml_error?: string })
                    .motivo_rejeicao || '',
                ) || String((n as unknown as { reason?: string }).reason || ''),
            }
        }
        setNfePorVenda(map)
      } catch {
        // Sem nota alguma (ou falha de leitura): todas as vendas mostram "Sem nota".
        setNfePorVenda({})
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao carregar vendas.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRealtime('sales', load)
  // Notas NFe mudam (transmissão autoriza/rejeita) — recarrega os badges.
  useRealtime('nfe_notes', load)

  const salesFiltradas = useMemo(
    () =>
      sales.filter(
        (s) =>
          (cliente === 'todos' ||
            s.expand?.customer_id?.id === cliente ||
            s.customer_id === cliente) &&
          (status === 'todos' || s.status === status),
      ),
    [sales, cliente, status],
  )

  const total = useMemo(
    () =>
      Math.round(
        items.reduce(
          (acc, it) =>
            acc +
            (Number(it.quantity) || 0) * (Number(it.unit_price) || 0) -
            (Number(it.discount) || 0),
          0,
        ) * 100,
      ) / 100,
    [items],
  )

  const setItem = (idx: number, patch: Partial<QuoteItemInput>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it
        const next = { ...it, ...patch }
        next.total_price =
          Math.round(
            ((Number(next.quantity) || 0) * (Number(next.unit_price) || 0) -
              (Number(next.discount) || 0)) *
              100,
          ) / 100
        return next
      }),
    )
  }

  const pickProduct = (idx: number, productId: string) => {
    const p = produtos.find((x) => x.id === productId)
    setItem(idx, {
      product_id: productId,
      description: p?.name || '',
      unit_price: p ? Number(p.price) || 0 : 0,
    })
  }

  const save = async () => {
    if (!items.some((it) => it.product_id && (Number(it.quantity) || 0) > 0)) {
      toast({ title: 'Inclua pelo menos um produto com quantidade.', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      await createProductSale({ customer_id: customerId, items, total, issue_date: issueDate, pay })
      toast({ title: 'Venda registrada. Estoque baixado e títulos no Contas a Receber.' })
      setModalOpen(false)
      setItems([{ ...EMPTY_ITEM }])
      setCustomerId('')
      setPay({
        forma: '',
        categoryId: '',
        parcelado: false,
        parcelas: '2',
        primeiroVencimento: todayISO(),
      })
      void load()
    } catch (err) {
      toast({
        title: 'Falha ao registrar a venda',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const cancelar = async () => {
    if (!cancelId) return
    setCancelando(true)
    try {
      await cancelProductSale(cancelId)
      toast({ title: 'Venda cancelada. Estoque devolvido e títulos removidos.' })
      setCancelId(null)
      void load()
    } catch (err) {
      toast({
        title: 'Falha ao cancelar a venda',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setCancelando(false)
    }
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Vendas de produtos</CardTitle>
          <Button
            onClick={() => setModalOpen(true)}
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
          >
            <Plus className="mr-1 size-4" /> Nova venda
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label>Cliente</Label>
              <Select value={cliente} onValueChange={setCliente}>
                <SelectTrigger aria-label="Filtrar por cliente">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {clientes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger aria-label="Filtrar por status">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Aprovado">Aprovado</SelectItem>
                  <SelectItem value="Cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {erro && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {erro}
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nº</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Forma</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>NFe</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading || dadosLoading ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ) : salesFiltradas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-sm text-muted-foreground">
                      Nenhuma venda de produto encontrada.
                    </TableCell>
                  </TableRow>
                ) : (
                  salesFiltradas.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.number ?? '—'}</TableCell>
                      <TableCell>{fmtDate(s.created)}</TableCell>
                      <TableCell>{s.expand?.customer_id?.name || '—'}</TableCell>
                      <TableCell>{s.payment_method || '—'}</TableCell>
                      <TableCell>
                        <Badge variant={s.status === 'Cancelado' ? 'destructive' : 'secondary'}>
                          {s.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {(() => {
                          const badge = nfeBadgeOf(nfePorVenda[s.id])
                          const content = (
                            <Badge className={badge.className} variant="outline">
                              <FileText className="mr-1 size-3" aria-hidden="true" />
                              {badge.label}
                            </Badge>
                          )
                          return (
                            <TooltipProvider delayDuration={200}>
                              <Tooltip>
                                <TooltipTrigger asChild>{content}</TooltipTrigger>
                                <TooltipContent className="max-w-72 whitespace-pre-wrap">
                                  {badge.title}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )
                        })()}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {brl(Number(s.total) || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-[#024756] border-[#024756]/30 hover:bg-[#024756]/10"
                            aria-label={`Emitir NFe da venda ${s.number ?? ''}`}
                            onClick={() => setEmitSale(s)}
                          >
                            <Send className="mr-1 size-3.5" /> Emitir NFe
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Cancelar venda ${s.number ?? ''}`}
                            onClick={() => setCancelId(s.id)}
                          >
                            <Ban className="mr-1 size-4" /> Cancelar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modal de venda manual */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova venda de produto</DialogTitle>
            <DialogDescription>
              O estoque é baixado no servidor; os títulos nascem 'Pendente' no Contas a Receber.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>Cliente</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger aria-label="Cliente da venda">
                  <SelectValue placeholder="Escolha o cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clientes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pv-data">Data da venda</Label>
              <Input
                id="pv-data"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
            <div className="rounded-md border">
              <div className="flex items-center justify-between border-b px-3 py-2">
                <span className="text-sm font-medium">Itens</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setItems((prev) => [...prev, { ...EMPTY_ITEM }])}
                >
                  <Plus className="mr-1 size-4" /> Item
                </Button>
              </div>
              <div className="divide-y">
                {items.map((it, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 p-3 sm:grid-cols-[1fr_90px_110px_90px_100px_40px] sm:items-end"
                  >
                    <div className="grid gap-1">
                      <Label htmlFor={`pv-prod-${idx}`}>Produto</Label>
                      <Select value={it.product_id} onValueChange={(v) => pickProduct(idx, v)}>
                        <SelectTrigger
                          id={`pv-prod-${idx}`}
                          aria-label={`Produto do item ${idx + 1}`}
                        >
                          <SelectValue placeholder="Escolha o produto" />
                        </SelectTrigger>
                        <SelectContent>
                          {produtos.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} {p.stock !== undefined ? `· estoque ${p.stock}` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor={`pv-qtd-${idx}`}>Qtd.</Label>
                      <Input
                        id={`pv-qtd-${idx}`}
                        type="number"
                        min={1}
                        inputMode="decimal"
                        value={it.quantity}
                        onChange={(e) => setItem(idx, { quantity: Number(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor={`pv-unit-${idx}`}>Unitário</Label>
                      <Input
                        id={`pv-unit-${idx}`}
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        value={it.unit_price}
                        onChange={(e) => setItem(idx, { unit_price: Number(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor={`pv-desc-${idx}`}>Desconto</Label>
                      <Input
                        id={`pv-desc-${idx}`}
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        value={it.discount}
                        onChange={(e) => setItem(idx, { discount: Number(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label>Total</Label>
                      <div className="h-9 truncate pt-2 text-sm tabular-nums">
                        {brl(Number(it.total_price) || 0)}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover item ${idx + 1}`}
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 border-t px-3 py-2 text-sm font-medium">
                <span className="text-muted-foreground">Total da venda:</span>
                <span className="tabular-nums">{brl(total)}</span>
              </div>
            </div>
            <ProductSalePaymentFields
              pay={pay}
              onChange={setPay}
              total={total}
              categories={categoriasReceita}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={save}
              disabled={saving}
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
            >
              {saving ? 'Salvando...' : 'Registrar venda'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo de emissão de NFe (compartilhado com Orçamentos de produtos) */}
      <NfeEmitDialog
        open={!!emitSale}
        onOpenChange={(v) => {
          if (!v) setEmitSale(null)
        }}
        saleId={String(emitSale?.id || '')}
        title={`Venda #${emitSale?.number || emitSale?.id || ''}`}
        customerName={emitSale?.expand?.customer_id?.name}
        total={Number(emitSale?.total) || 0}
        onAuthorized={() => void load()}
      />

      {/* Confirmação de cancelamento */}
      <Dialog open={!!cancelId} onOpenChange={(v) => !v && setCancelId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancelar venda?</DialogTitle>
            <DialogDescription>
              Os itens voltam ao estoque (servidor) e os títulos não recebidos são removidos. Venda
              com recebimento registrado não pode ser cancelada.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelId(null)}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={cancelar} disabled={cancelando}>
              {cancelando ? 'Cancelando...' : 'Confirmar cancelamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
