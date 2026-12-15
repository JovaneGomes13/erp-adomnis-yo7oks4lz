import { useEffect, useMemo, useState } from 'react'
import { HandCoins, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { pb } from '@/lib/pocketbase/client'
import { strictCompanyFilter } from '@/lib/company'
import { brl } from '@/lib/format'
import { cn } from '@/lib/utils'
import { addMonthsClamped, splitParcelas, type QuoteSalePayment } from '@/services/quote-conversion'

/**
 * Modal de conversão de orçamento em venda (Contabilidade estilo Conta Azul):
 * pergunta condição de pagamento (à vista/a prazo), forma de recebimento,
 * categoria financeira de Receita e — quando a prazo — nº de parcelas e data
 * do 1º vencimento. Nada é criado aqui: ao confirmar, devolve as escolhas para
 * o chamador, que chama createQuoteSale(quote, escolhas).
 */
export function ConversaoVendaModal({
  open,
  onOpenChange,
  quote,
  busy,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  quote: { id: string; number?: number; total: number; customer_name?: string } | null
  busy: boolean
  onConfirm: (pay: QuoteSalePayment) => void
}) {
  // Mesmas opções do modal de Nova Venda de Serviço (FORMAS_PAGTO).
  const FORMAS_PAGTO = ['Dinheiro', 'PIX', 'Débito', 'Crédito']

  const todayISOStr = () => {
    const d = new Date()
    return (
      String(d.getFullYear()) +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    )
  }

  const [forma, setForma] = useState('Dinheiro')
  const [condicao, setCondicao] = useState<'avista' | 'aprazo'>('avista')
  const [numParcelas, setNumParcelas] = useState(2)
  const [vencimento, setVencimento] = useState(todayISOStr())
  const [categoriaId, setCategoriaId] = useState('')
  const [categorias, setCategorias] = useState<{ id: string; name: string }[]>([])
  const [categoriasErro, setCategoriasErro] = useState('')
  const [carregandoCategorias, setCarregandoCategorias] = useState(false)

  // Reset das escolhas a cada abertura + carga das categorias de Receita.
  useEffect(() => {
    if (!open) return
    setForma('Dinheiro')
    setCondicao('avista')
    setNumParcelas(2)
    setVencimento(todayISOStr())
    setCategoriaId('')
    setCategoriasErro('')
    let alive = true
    setCarregandoCategorias(true)
    pb.collection('financial_categories')
      .getFullList({
        filter: strictCompanyFilter("type='Receita'"),
        sort: 'name',
        fields: 'id,name',
      })
      .then((cats: any) => {
        if (!alive) return
        // getFullList devolve ARRAY direto no SDK pocketbase ~0.26 (não {items}):
        // ler `.items` de um array dá undefined e a lista fica vazia.
        const arr = Array.isArray(cats) ? cats : ((cats?.items ?? []) as any[])
        const lista = arr.map((c: any) => ({
          id: String(c.id),
          name: String(c.name || ''),
        }))
        setCategorias(lista)
        // Pré-preenchida com a primeira de Receita (como antes), mas o usuário
        // escolhe — é a categoria que nasce no título e volta preenchida ao
        // editá-lo no Contas a Receber.
        setCategoriaId(lista[0]?.id || '')
        if (!lista.length) setCategoriasErro('Nenhuma categoria de Receita cadastrada.')
      })
      .catch(() => {
        if (!alive) return
        setCategorias([])
        setCategoriasErro('Falha ao carregar as categorias financeiras.')
      })
      .finally(() => {
        if (alive) setCarregandoCategorias(false)
      })
    return () => {
      alive = false
    }
  }, [open, quote?.id])

  const total = Number(quote?.total) || 0

  const previewParcelas = useMemo(() => {
    if (condicao !== 'aprazo') return [{ venc: vencimento, valor: total }]
    const valores = splitParcelas(total, Math.max(1, Math.floor(numParcelas) || 1))
    return valores.map((v, i) => ({
      venc: addMonthsClamped(vencimento, i),
      valor: v,
    }))
  }, [condicao, numParcelas, vencimento, total])

  const podeConfirmar =
    !!categoriaId && /^\d{4}-\d{2}-\d{2}$/.test(vencimento) && !carregandoCategorias

  const confirmar = () => {
    if (!podeConfirmar) return
    onConfirm({
      forma,
      parcelado: condicao === 'aprazo',
      parcelas: condicao === 'aprazo' ? Math.max(2, Math.floor(numParcelas) || 2) : 1,
      primeiroVencimento: vencimento,
      categoryId: categoriaId,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HandCoins className="h-5 w-5 text-emerald-600" />
            Converter orçamento nº {quote?.number
              ? String(quote.number).padStart(4, '0')
              : '—'} em
            venda
          </DialogTitle>
          <DialogDescription>
            {quote?.customer_name ? (
              <>
                Cliente: <strong>{quote.customer_name}</strong> ·{' '}
              </>
            ) : null}
            Total do orçamento: <strong>{brl(total)}</strong>. Escolha como a venda será recebida —
            nada é criado até você confirmar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Condição de pagamento */}
          <div className="space-y-1.5">
            <Label>Forma de pagamento</Label>
            <div className="flex rounded-md border overflow-hidden w-fit">
              {(
                [
                  { key: 'avista', label: 'À vista' },
                  { key: 'aprazo', label: 'A prazo' },
                ] as const
              ).map((t, i) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setCondicao(t.key)}
                  className={cn(
                    'px-4 py-2 text-sm transition-colors',
                    i > 0 && 'border-l',
                    condicao === t.key
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white hover:bg-muted dark:bg-transparent dark:hover:bg-muted',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Forma de recebimento */}
          <div className="space-y-1.5">
            <Label htmlFor="conv-forma">Forma de recebimento</Label>
            <Select value={forma} onValueChange={setForma}>
              <SelectTrigger id="conv-forma">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {FORMAS_PAGTO.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Parcelas + 1º vencimento */}
          <div className="grid gap-3 sm:grid-cols-2">
            {condicao === 'aprazo' && (
              <div className="space-y-1.5">
                <Label htmlFor="conv-parcelas">Número de parcelas</Label>
                <Input
                  id="conv-parcelas"
                  type="number"
                  min={2}
                  max={48}
                  inputMode="numeric"
                  value={numParcelas}
                  onChange={(e) => {
                    const v = Math.floor(Number(e.target.value) || 0)
                    setNumParcelas(Math.min(48, Math.max(2, v)))
                  }}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="conv-venc">
                {condicao === 'aprazo' ? '1º vencimento' : 'Vencimento do título'}
              </Label>
              <Input
                id="conv-venc"
                type="date"
                value={vencimento}
                onChange={(e) => setVencimento(e.target.value)}
              />
            </div>
          </div>

          {/* Categoria financeira */}
          <div className="space-y-1.5">
            <Label htmlFor="conv-categoria">
              Categoria financeira <span className="text-rose-500">*</span>
            </Label>
            {carregandoCategorias ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Carregando categorias...
              </div>
            ) : categoriasErro ? (
              <p className="text-sm text-rose-600">{categoriasErro}</p>
            ) : (
              <Select value={categoriaId} onValueChange={setCategoriaId}>
                <SelectTrigger id="conv-categoria">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <p className="text-xs text-muted-foreground">
              Categoria da receita nos títulos a receber (pré-preenchida, mas você escolhe).
            </p>
          </div>

          {/* Prévia dos títulos */}
          <div className="border rounded-md p-3 text-sm bg-muted/30">
            <div className="font-medium mb-1">
              {condicao === 'aprazo'
                ? `${previewParcelas.length} títulos a receber (em aberto)`
                : '1 título a receber (em aberto)'}
            </div>
            <div className="max-h-32 overflow-y-auto space-y-0.5">
              {previewParcelas.map((p, i) => (
                <div key={i} className="flex justify-between gap-4 text-muted-foreground">
                  <span>
                    {previewParcelas.length > 1 ? `${i + 1}ª parcela · ` : 'Vencimento: '}
                    {p.venc}
                  </span>
                  <span className="text-foreground font-medium">{brl(p.valor)}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Os títulos nascem em aberto (Pendente). O recebimento é feito em{' '}
              <strong>Financeiro &gt; Contas a Receber</strong> — é isso que registra a entrada no
              caixa.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            disabled={busy || !podeConfirmar}
            onClick={confirmar}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <HandCoins className="h-4 w-4 mr-1" />
            )}
            Confirmar conversão
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
