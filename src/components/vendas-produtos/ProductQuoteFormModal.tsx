import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { brl } from '@/lib/format'
import { Button } from '@/components/ui/button'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { quoteTotalOf, saveProductQuote } from '@/services/product-quotes'
import type { QuoteItemInput, QuoteStatus } from '@/services/quotes'
import type { ProductRecord } from '@/services/catalog'
import type { CustomerRecord } from '@/services/customers'
import { todayISO } from '@/lib/format'

/**
 * Formulário de ORÇAMENTO DE PRODUTO (coleção quotes própria da 0072).
 * Espelha o formulário de orçamento de serviços, com itens vinculados a
 * PRODUTOS do catálogo (item_kind != 'servico') e preço sugerido do cadastro.
 */
export function ProductQuoteFormModal({
  open,
  onOpenChange,
  onSaved,
  quote,
  produtos,
  clientes,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSaved: () => void
  quote?: {
    id: string
    customer_id: string
    issue_date: string
    valid_until: string
    notes: string
    items: QuoteItemInput[]
  } | null
  produtos: ProductRecord[]
  clientes: CustomerRecord[]
}) {
  const { toast } = useToast()
  const [customerId, setCustomerId] = useState('')
  const [issueDate, setIssueDate] = useState(todayISO())
  const [validUntil, setValidUntil] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<QuoteItemInput[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setCustomerId(quote?.customer_id || '')
    setIssueDate((quote?.issue_date || todayISO()).slice(0, 10))
    setValidUntil((quote?.valid_until || '').slice(0, 10))
    setNotes(quote?.notes || '')
    setItems(
      quote?.items?.length
        ? quote.items.map((it) => ({ ...it }))
        : [
            {
              product_id: '',
              description: '',
              quantity: 1,
              unit_price: 0,
              discount: 0,
              total_price: 0,
            },
          ],
    )
  }, [open, quote])

  const total = useMemo(() => quoteTotalOf(items), [items])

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
    if (!customerId) {
      toast({ title: 'Escolha o cliente do orçamento.', variant: 'destructive' })
      return
    }
    if (!items.some((it) => it.product_id)) {
      toast({ title: 'Inclua pelo menos um produto no orçamento.', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const cliente = clientes.find((c) => c.id === customerId)
      await saveProductQuote(
        {
          customer_id: customerId,
          customer_name: cliente?.name,
          issue_date: issueDate,
          valid_until: validUntil,
          notes,
          items: items.filter((it) => it.product_id),
        },
        quote?.id,
      )
      toast({ title: 'Orçamento salvo.' })
      onOpenChange(false)
      onSaved()
    } catch (err) {
      toast({
        title: 'Falha ao salvar o orçamento',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {quote ? 'Editar orçamento de produto' : 'Novo orçamento de produto'}
          </DialogTitle>
          <DialogDescription>
            Itens de produto do catálogo. A baixa de estoque acontece só na conversão em venda.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label>Cliente</Label>
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger aria-label="Cliente do orçamento">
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

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="pq-issue">Data de emissão</Label>
              <Input
                id="pq-issue"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pq-valid">Válido até</Label>
              <Input
                id="pq-valid"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-md border">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <span className="text-sm font-medium">Itens do orçamento</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    {
                      product_id: '',
                      description: '',
                      quantity: 1,
                      unit_price: 0,
                      discount: 0,
                      total_price: 0,
                    },
                  ])
                }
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
                    <Label htmlFor={`pq-prod-${idx}`}>Produto</Label>
                    <Select value={it.product_id} onValueChange={(v) => pickProduct(idx, v)}>
                      <SelectTrigger
                        id={`pq-prod-${idx}`}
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
                    <Label htmlFor={`pq-qtd-${idx}`}>Qtd.</Label>
                    <Input
                      id={`pq-qtd-${idx}`}
                      type="number"
                      min={1}
                      inputMode="decimal"
                      value={it.quantity}
                      onChange={(e) => setItem(idx, { quantity: Number(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor={`pq-unit-${idx}`}>Unitário</Label>
                    <Input
                      id={`pq-unit-${idx}`}
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={it.unit_price}
                      onChange={(e) => setItem(idx, { unit_price: Number(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor={`pq-desc-${idx}`}>Desconto</Label>
                    <Input
                      id={`pq-desc-${idx}`}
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
              <span className="text-muted-foreground">Total do orçamento:</span>
              <span className="tabular-nums">{brl(total)}</span>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="pq-notes">Observações</Label>
            <Input id="pq-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={save}
            disabled={saving}
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
          >
            {saving ? 'Salvando...' : 'Salvar orçamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export type { QuoteStatus }
