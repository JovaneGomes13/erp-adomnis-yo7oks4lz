import { useMemo } from 'react'
import { brl } from '@/lib/format'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { splitParcelas, addMonthsClamped, type QuoteSalePayment } from '@/services/quote-conversion'

/**
 * Condição de pagamento de VENDA DE PRODUTO (à vista / a prazo) — mesmo
 * comportamento do modal de conversão de orçamento de SERVIÇO
 * (ConversaoVendaModal), extraído para reuso nas duas telas novas:
 * conversão de orçamento de produto e venda manual de produto.
 */
export function ProductSalePaymentFields({
  pay,
  onChange,
  total,
  categories,
}: {
  pay: QuoteSalePayment
  onChange: (next: QuoteSalePayment) => void
  total: number
  categories: { id: string; name: string }[]
}) {
  const parcelasPreview = useMemo(() => {
    const n = pay.parcelado ? Math.max(1, Math.floor(Number(pay.parcelas) || 1)) : 1
    const valores = splitParcelas(total, n)
    const primeiro = (pay.primeiroVencimento || '').slice(0, 10)
    return valores.map((v, i) => ({
      n: i + 1,
      valor: v,
      venc: primeiro ? addMonthsClamped(primeiro, i).slice(0, 10) : '',
    }))
  }, [pay.parcelado, pay.parcelas, pay.primeiroVencimento, total])

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label>Forma de recebimento</Label>
        <Select value={pay.forma} onValueChange={(v) => onChange({ ...pay, forma: v })}>
          <SelectTrigger aria-label="Forma de recebimento">
            <SelectValue placeholder="Escolha a forma" />
          </SelectTrigger>
          <SelectContent>
            {[
              'Dinheiro',
              'Pix',
              'Cartão de crédito',
              'Cartão de débito',
              'Boleto',
              'Transferência',
            ].map((f) => (
              <SelectItem key={f} value={f}>
                {f}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="ps-cat">Categoria financeira (receita)</Label>
        <Select value={pay.categoryId} onValueChange={(v) => onChange({ ...pay, categoryId: v })}>
          <SelectTrigger id="ps-cat" aria-label="Categoria financeira">
            <SelectValue placeholder="Escolha a categoria" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="ps-parcelado"
          checked={pay.parcelado}
          onCheckedChange={(v) => onChange({ ...pay, parcelado: v })}
        />
        <Label htmlFor="ps-parcelado">A prazo (parcelado)</Label>
      </div>

      {pay.parcelado && (
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="ps-parcelas">Nº de parcelas</Label>
            <Input
              id="ps-parcelas"
              type="number"
              min={1}
              inputMode="numeric"
              value={pay.parcelas}
              onChange={(e) => onChange({ ...pay, parcelas: e.target.value })}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ps-venc">1º vencimento</Label>
            <Input
              id="ps-venc"
              type="date"
              value={pay.primeiroVencimento}
              onChange={(e) => onChange({ ...pay, primeiroVencimento: e.target.value })}
            />
          </div>
        </div>
      )}

      {/* Prévia dos títulos — mesma semântica do modal de conversão de serviços */}
      <div className="rounded-md border p-3 text-sm">
        <div className="mb-2 font-medium">Prévia dos títulos a receber</div>
        {parcelasPreview.length === 0 || !pay.primeiroVencimento ? (
          <div className="text-muted-foreground">
            {pay.parcelado ? 'Informe o 1º vencimento para ver a prévia.' : '—'}
          </div>
        ) : (
          <ul className="space-y-1">
            {parcelasPreview.map((p) => (
              <li key={p.n} className="flex justify-between gap-2">
                <span className="text-muted-foreground">
                  {p.n}/{parcelasPreview.length} · vence{' '}
                  {p.venc.slice(0, 10).split('-').reverse().join('/')}
                </span>
                <span>{brl(p.valor)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
