import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Ban,
  CheckCircle2,
  FileText,
  KeyRound,
  Loader2,
  Plus,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react'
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
import { createProductSale, cancelProductSale } from '@/services/product-sales'
import { getSales, getSaleItems, type SaleRecord } from '@/services/sales'
import type { QuoteItemInput, QuoteSalePayment } from '@/services/quote-conversion'
import { emitirNfeDaVenda, type NfeEmitResult } from '@/services/nfe-emitter'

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

  // Emissão de NFe
  const [emitSale, setEmitSale] = useState<SaleRecord | null>(null)
  const [certPassword, setCertPassword] = useState('')
  const [emitting, setEmitting] = useState(false)
  const [emitResult, setEmitResult] = useState<NfeEmitResult | null>(null)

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
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading || dadosLoading ? (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ) : salesFiltradas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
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
                            onClick={() => {
                              setEmitSale(s)
                              setCertPassword('')
                              setEmitResult(null)
                            }}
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

      {/* Diálogo de Senha e Emissão de NFe */}
      <Dialog
        open={!!emitSale}
        onOpenChange={(v) => {
          if (!v && !emitting) {
            setEmitSale(null)
            setEmitResult(null)
            setCertPassword('')
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#024756]" /> Emitir NFe — Venda #
              {emitSale?.number || emitSale?.id}
            </DialogTitle>
            <DialogDescription>
              Transmissão para a SEFAZ Ceará (Homologação). A senha do certificado A1 é descartável
              e exigida para esta emissão.
            </DialogDescription>
          </DialogHeader>

          {!emitResult ? (
            <div className="space-y-4 py-2">
              <div className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground space-y-1">
                <div>
                  <strong>Cliente:</strong>{' '}
                  {emitSale?.expand?.customer_id?.name || 'Não identificado'}
                </div>
                <div>
                  <strong>Valor total:</strong> {brl(Number(emitSale?.total) || 0)}
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="emit-cert-pass"
                  className="text-sm font-medium flex items-center gap-1.5"
                >
                  <KeyRound className="h-4 w-4 text-muted-foreground" /> Senha do Certificado
                  Digital A1
                </Label>
                <Input
                  id="emit-cert-pass"
                  type="password"
                  autoFocus
                  placeholder="Digite a senha do .pfx (ou em branco se já salva)"
                  value={certPassword}
                  onChange={(e) => setCertPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void (async () => {
                        if (!emitSale) return
                        setEmitting(true)
                        try {
                          const res = await emitirNfeDaVenda(emitSale.id, certPassword || undefined)
                          setEmitResult(res)
                        } catch (err) {
                          toast({
                            title: 'Falha na transmissão',
                            description: err instanceof Error ? err.message : String(err),
                            variant: 'destructive',
                          })
                        } finally {
                          setEmitting(false)
                        }
                      })()
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  A senha é usada apenas nesta transmissão e não fica armazenada em texto puro.
                </p>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setEmitSale(null)
                    setCertPassword('')
                  }}
                  disabled={emitting}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-[#024756] hover:bg-[#024756]/90 text-white"
                  disabled={emitting}
                  onClick={async () => {
                    if (!emitSale) return
                    setEmitting(true)
                    try {
                      const res = await emitirNfeDaVenda(emitSale.id, certPassword || undefined)
                      setEmitResult(res)
                      if (res.status === 'autorizada') {
                        toast({
                          title: 'NFe Autorizada com sucesso!',
                          description: `Chave: ${res.access_key?.slice(0, 10)}… Protocolo: ${res.protocol || '—'}`,
                          className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
                        })
                      } else {
                        toast({
                          title: 'NFe Rejeitada pela SEFAZ',
                          description:
                            res.rejection_reason || 'Verifique os dados fiscais e tente novamente.',
                          variant: 'destructive',
                        })
                      }
                    } catch (err) {
                      toast({
                        title: 'Erro de comunicação / transmissão',
                        description: err instanceof Error ? err.message : String(err),
                        variant: 'destructive',
                      })
                    } finally {
                      setEmitting(false)
                    }
                  }}
                >
                  {emitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Transmitindo à SEFAZ...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" /> Transmitir NFe
                    </>
                  )}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              {emitResult.status === 'autorizada' ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" /> NFe AUTORIZADA PELA SEFAZ
                  </div>
                  <div className="text-xs space-y-1 text-emerald-950 font-mono">
                    <div>
                      <strong>Número:</strong> {emitResult.number || '—'}
                    </div>
                    {emitResult.protocol && (
                      <div>
                        <strong>Protocolo:</strong> {emitResult.protocol}
                      </div>
                    )}
                    {emitResult.access_key && (
                      <div className="break-all">
                        <strong>Chave:</strong> {emitResult.access_key}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-rose-800 font-semibold">
                    <XCircle className="h-5 w-5 text-rose-600" /> NFe REJEITADA / NÃO AUTORIZADA
                  </div>
                  <div className="text-xs text-rose-900">
                    <strong>Motivo da SEFAZ:</strong>
                    <p className="mt-1 p-2 bg-rose-100/60 rounded font-mono break-words">
                      {emitResult.rejection_reason ||
                        'Rejeição retornada pelo WebService da SEFAZ.'}
                    </p>
                  </div>
                </div>
              )}

              <DialogFooter className="pt-2">
                <Button
                  onClick={() => {
                    setEmitSale(null)
                    setEmitResult(null)
                    setCertPassword('')
                  }}
                  className="w-full sm:w-auto"
                >
                  Fechar
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
