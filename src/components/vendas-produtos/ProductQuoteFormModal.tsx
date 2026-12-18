import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Trash2, UserPlus } from 'lucide-react'
import { ClienteFormModal } from '@/components/cadastros/ClienteFormModal'
import { brl, todayISO } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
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
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { withCompanyFilter } from '@/lib/company'
import { saveProductQuote, type ProductQuoteInput } from '@/services/product-quotes'
import type { QuoteItemInput, QuoteStatus } from '@/services/quotes'
import type { ProductRecord } from '@/services/catalog'
import type { CustomerRecord } from '@/services/customers'

/** Situação da negociação (modelo Conta Azul) — mapeia para o status da coleção. */
export const SITUACAO_OPTIONS: { value: QuoteStatus; label: string }[] = [
  { value: 'aberto', label: 'Em andamento' },
  { value: 'aprovado', label: 'Fechado/Ganho' },
  { value: 'rejeitado', label: 'Perdido/Cancelado' },
]

const emptyItem = (): QuoteItemInput => ({
  product_id: '',
  description: '',
  quantity: 1,
  unit_price: 0,
  discount: 0,
  discount_kind: 'R$',
  total_price: 0,
})

/**
 * Formulário "Novo orçamento" de PRODUTO — modelo Conta Azul: Informações
 * (tipo da venda, situação, número editável, cliente com busca, datas,
 * vendedor, descrição), Previsão de entrega, Itens (produto com busca,
 * unitário, qtd, desconto alternando R$/%), Observações (pagamento e nota)
 * e totais reativos. Coleção `quotes` própria da 0072 — distinta do
 * orçamento de serviços.
 */
export function ProductQuoteFormModal({
  open,
  onOpenChange,
  onSaved,
  onGenerateSale,
  quote,
  produtos,
  clientes,
  onClienteCriado,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSaved: () => void
  /** Dispara o fluxo de conversão (modal de pagamento) com o orçamento já salvo. */
  onGenerateSale?: (quoteId: string) => void
  /** Chamado quando um cliente é criado pelo atalho "+" (a lista da página deve recarregar). */
  onClienteCriado?: (cliente: CustomerRecord) => void
  quote?: {
    id?: string
    number?: number
    status?: string
    tipo_venda?: string
    customer_id: string
    issue_date: string
    valid_until: string
    vendedor?: string
    descricao?: string
    previsao_entrega?: string
    notes?: string
    obs_pagamento?: string
    obs_nota?: string
    items: QuoteItemInput[]
  } | null
  produtos: ProductRecord[]
  clientes: CustomerRecord[]
}) {
  const { toast } = useToast()
  const [tipoVenda, setTipoVenda] = useState('orcamento')
  const [situacao, setSituacao] = useState<QuoteStatus>('aberto')
  const [numero, setNumero] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [issueDate, setIssueDate] = useState(todayISO())
  const [validUntil, setValidUntil] = useState('')
  const [vendedor, setVendedor] = useState('')
  const [descricao, setDescricao] = useState('')
  const [previsaoEntrega, setPrevisaoEntrega] = useState('')
  const [obsPagamento, setObsPagamento] = useState('')
  const [obsNota, setObsNota] = useState('')
  const [items, setItems] = useState<QuoteItemInput[]>([emptyItem()])
  const [sellers, setSellers] = useState<{ id: string; name: string }[]>([])
  const [saving, setSaving] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [novoClienteOpen, setNovoClienteOpen] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setTipoVenda(quote?.tipo_venda || 'orcamento')
    const st = String(quote?.status || 'aberto')
    setSituacao((SITUACAO_OPTIONS.some((o) => o.value === st) ? st : 'aberto') as QuoteStatus)
    setNumero(quote?.number && quote.number > 0 ? String(quote.number) : '')
    setCustomerId(quote?.customer_id || '')
    setIssueDate((quote?.issue_date || todayISO()).slice(0, 10))
    setValidUntil((quote?.valid_until || '').slice(0, 10))
    setVendedor(quote?.vendedor || '')
    setDescricao(quote?.descricao || '')
    setPrevisaoEntrega((quote?.previsao_entrega || '').slice(0, 10))
    setObsPagamento(quote?.obs_pagamento || '')
    setObsNota(quote?.obs_nota || quote?.notes || '')
    setItems(
      quote?.items?.length
        ? quote.items.map((it) => ({
            ...it,
            discount_kind: it.discount_kind === '%' ? '%' : 'R$',
          }))
        : [emptyItem()],
    )
  }, [open, quote])

  useEffect(() => {
    if (!open) return
    pb.collection('sellers')
      .getFullList({ sort: 'name', filter: withCompanyFilter() })
      .then((res: any) => {
        const list = Array.isArray(res) ? res : (res?.items ?? [])
        setSellers(list.map((s: any) => ({ id: String(s.id), name: String(s.name || '') })))
      })
      .catch(() => setSellers([]))
  }, [open])

  const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100

  const totals = useMemo(() => {
    let bruto = 0
    let desconto = 0
    for (const it of items) {
      const gross = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0)
      const desc =
        it.discount_kind === '%'
          ? (gross * (Number(it.discount) || 0)) / 100
          : Number(it.discount) || 0
      bruto += gross
      desconto += Math.min(desc, gross)
    }
    return { bruto: round2(bruto), desconto: round2(desconto), liquido: round2(bruto - desconto) }
  }, [items])

  const setItem = (idx: number, patch: Partial<QuoteItemInput>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it
        const next = { ...it, ...patch }
        const gross = (Number(next.quantity) || 0) * (Number(next.unit_price) || 0)
        const desc =
          next.discount_kind === '%'
            ? (gross * (Number(next.discount) || 0)) / 100
            : Number(next.discount) || 0
        next.total_price = round2(gross - Math.min(desc, gross))
        return next
      }),
    )
  }

  const pickProduct = (idx: number, productId: string) => {
    const p = produtos.find((x) => x.id === productId)
    setItem(idx, {
      product_id: productId,
      description: p?.name || '',
      unit_price: p ? Number(p.price) || 0 : it_unit(idx),
    })
  }
  const it_unit = (idx: number) => items[idx]?.unit_price || 0

  const save = async () => {
    // Defesa: orçamento já convertido não se edita nem converte de novo —
    // a venda dele existe (status 'convertido' + converted_sale_id); nova
    // venda viria de um orçamento NOVO (duplicar).
    if (String(quote?.status) === 'convertido') {
      toast({
        title: 'Orçamento já convertido em venda.',
        description: 'Para uma nova venda, duplique o orçamento ou crie um novo.',
        variant: 'destructive',
      })
      return
    }
    if (!customerId) {
      toast({ title: 'Escolha o cliente do orçamento.', variant: 'destructive' })
      return
    }
    if (!items.some((it) => it.product_id)) {
      toast({ title: 'Inclua pelo menos um item no orçamento.', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const cliente = clientes.find((c) => c.id === customerId)
      const input: ProductQuoteInput = {
        customer_id: customerId,
        customer_name: cliente?.name,
        issue_date: issueDate,
        valid_until: validUntil,
        tipo_venda: tipoVenda,
        status: situacao,
        numero: numero ? Number(numero) : undefined,
        vendedor,
        descricao,
        previsao_entrega: previsaoEntrega,
        obs_pagamento: obsPagamento,
        obs_nota: obsNota,
        items: items.filter((it) => it.product_id),
      }
      await saveProductQuote(input, quote?.id)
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

  const clienteOptions = clientes.map((c) => ({ value: c.id, label: c.name }))
  const produtoOptions = produtos.map((p) => ({ value: p.id, label: p.name }))
  const sellerOptions = sellers.map((s) => ({ value: s.name, label: s.name }))
  const isEdit = !!quote?.id

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent ref={contentRef} className="max-w-4xl max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Editar orçamento' : 'Novo orçamento'}{' '}
            {numero && numero !== '0' ? numero : ''}
          </DialogTitle>
          <DialogDescription>
            A baixa de estoque e o financeiro acontecem só ao gerar a venda.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5">
          <section className="grid gap-3">
            <h3 className="text-sm font-semibold text-[#024756]">Informações</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label>Tipo da venda</Label>
                <Select value={tipoVenda} onValueChange={setTipoVenda}>
                  <SelectTrigger aria-label="Tipo da venda">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="orcamento">Orçamento</SelectItem>
                    <SelectItem value="venda_avulsa">Venda avulsa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Situação da negociação *</Label>
                <Select
                  value={situacao}
                  onValueChange={(v) => setSituacao(v as QuoteStatus)}
                  disabled={String(quote?.status) === 'convertido'}
                >
                  <SelectTrigger aria-label="Situação da negociação">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SITUACAO_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pq-numero">Número do orçamento *</Label>
                <Input
                  id="pq-numero"
                  type="number"
                  inputMode="numeric"
                  placeholder="Automático"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label>Cliente *</Label>
                <div className="flex gap-2">
                  <Combobox
                    options={clienteOptions}
                    value={customerId}
                    onChange={setCustomerId}
                    placeholder="Selecione ou busque o cliente"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Cadastrar novo cliente"
                    title="Cadastrar novo cliente"
                    className="shrink-0"
                    onClick={() => setNovoClienteOpen(true)}
                  >
                    <UserPlus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pq-issue">Data do orçamento *</Label>
                <Input
                  id="pq-issue"
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pq-valid">Validade do orçamento</Label>
                <Input
                  id="pq-valid"
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label>Vendedor responsável</Label>
                {sellers.length > 0 ? (
                  <Combobox
                    options={sellerOptions}
                    value={vendedor}
                    onChange={setVendedor}
                    placeholder="Selecione o vendedor"
                  />
                ) : (
                  <Input
                    value={vendedor}
                    onChange={(e) => setVendedor(e.target.value)}
                    placeholder="Nome do vendedor"
                    autoComplete="off"
                  />
                )}
              </div>
              <div className="grid gap-2 content-end">
                <Button variant="outline" disabled title="Integração não disponível">
                  Consultar cliente no Serasa
                </Button>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pq-descricao">Descrição</Label>
              <Textarea
                id="pq-descricao"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Faça uma breve descrição sobre a sua empresa e os produtos que você vende."
                rows={3}
              />
            </div>
          </section>

          <section className="grid gap-2">
            <h3 className="text-sm font-semibold text-[#024756]">
              Previsão de entrega do produto ou serviço
            </h3>
            <div className="grid gap-2 sm:w-64">
              <Label htmlFor="pq-previsao">Previsão de entrega</Label>
              <Input
                id="pq-previsao"
                type="date"
                value={previsaoEntrega}
                onChange={(e) => setPrevisaoEntrega(e.target.value)}
              />
            </div>
          </section>

          <section className="grid gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#024756]">Itens</h3>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setItems((prev) => [...prev, emptyItem()])}
              >
                <Plus className="mr-1 size-4" /> Adicionar item
              </Button>
            </div>
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-left">
                    <th className="p-2 font-medium">Item</th>
                    <th className="p-2 font-medium w-28">Valor unitário</th>
                    <th className="p-2 font-medium w-20">Qtd.</th>
                    <th className="p-2 font-medium w-36">Desconto</th>
                    <th className="p-2 font-medium w-28 text-right">Total</th>
                    <th className="w-10" aria-hidden />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2">
                        <Combobox
                          options={produtoOptions}
                          value={it.product_id}
                          onChange={(v) => pickProduct(idx, v)}
                          placeholder="Selecione ou crie um novo item"
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          inputMode="decimal"
                          aria-label={`Valor unitário do item ${idx + 1}`}
                          value={it.unit_price}
                          onChange={(e) =>
                            setItem(idx, { unit_price: Number(e.target.value) || 0 })
                          }
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min={1}
                          inputMode="decimal"
                          aria-label={`Quantidade do item ${idx + 1}`}
                          value={it.quantity}
                          onChange={(e) => setItem(idx, { quantity: Number(e.target.value) || 0 })}
                        />
                      </td>
                      <td className="p-2">
                        <div className="flex gap-1">
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            inputMode="decimal"
                            aria-label={`Desconto do item ${idx + 1}`}
                            value={it.discount}
                            onChange={(e) =>
                              setItem(idx, { discount: Number(e.target.value) || 0 })
                            }
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-10 shrink-0 px-0"
                            aria-label={`Alternar tipo de desconto do item ${idx + 1}`}
                            onClick={() =>
                              setItem(idx, {
                                discount_kind: it.discount_kind === '%' ? 'R$' : '%',
                              })
                            }
                          >
                            {it.discount_kind === '%' ? '%' : 'R$'}
                          </Button>
                        </div>
                      </td>
                      <td className="p-2 text-right tabular-nums pt-4">
                        {brl(Number(it.total_price) || 0)}
                      </td>
                      <td className="p-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remover item ${idx + 1}`}
                          onClick={() =>
                            setItems((prev) =>
                              prev.length > 1 ? prev.filter((_, i) => i !== idx) : [emptyItem()],
                            )
                          }
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="pq-obs-pag">Observações de pagamento</Label>
              <Textarea
                id="pq-obs-pag"
                value={obsPagamento}
                onChange={(e) => setObsPagamento(e.target.value)}
                placeholder="Inclua informações sobre o pagamento que podem ser relevantes para você e seu cliente."
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pq-obs-nota">Observações complementares da nota fiscal</Label>
              <Textarea
                id="pq-obs-nota"
                value={obsNota}
                onChange={(e) => setObsNota(e.target.value)}
                placeholder="Inclua informações relevantes para seu cliente. Elas aparecerão na nota fiscal."
                rows={3}
              />
            </div>
          </section>

          <section className="ml-auto grid w-full max-w-xs gap-1 rounded-md border p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total do Orçamento Itens (R$)</span>
              <span className="tabular-nums">{brl(totals.bruto)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Desconto (R$)</span>
              <span className="tabular-nums">{brl(totals.desconto)}</span>
            </div>
            <div className="flex justify-between border-t pt-1 font-semibold">
              <span>Total líquido (R$)</span>
              <span className="tabular-nums">{brl(totals.liquido)}</span>
            </div>
          </section>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {/* Modelo Conta Azul: com a negociação FECHADA (Ganho) o usuário
              pode gerar a venda direto do formulário — mesmo fluxo de sempre
              (createProductQuoteSale: venda + títulos 'Pendente' + baixa de
              estoque server-side). Salva antes, para não perder as edições. */}
          {/* Nunca oferecer conversão de um orçamento JÁ convertido — a venda
              dele existe; gerar de novo duplicaria títulos e baixaria estoque
              duas vezes (o servidor não bloqueia segundo converted_sale_id). */}
          {situacao === 'aprovado' && String(quote?.status) !== 'convertido' && (
            <Button
              variant="secondary"
              onClick={async () => {
                if (gerando) return
                setGerando(true)
                try {
                  // Sempre salva antes de converter (o save é idempotente),
                  // para não converter o orçamento com dados antigos na tela.
                  const cliente = clientes.find((c) => c.id === customerId)
                  const input: ProductQuoteInput = {
                    customer_id: customerId,
                    customer_name: cliente?.name,
                    issue_date: issueDate,
                    valid_until: validUntil,
                    tipo_venda: tipoVenda,
                    status: situacao,
                    numero: numero ? Number(numero) : undefined,
                    vendedor,
                    descricao,
                    previsao_entrega: previsaoEntrega,
                    obs_pagamento: obsPagamento,
                    obs_nota: obsNota,
                    items: items.filter((it) => it.product_id),
                  }
                  const idSalvo = await saveProductQuote(input, quote?.id)
                  if (!idSalvo) throw new Error('Salve o orçamento antes de gerar a venda.')
                  if (!onGenerateSale) throw new Error('Tela não preparada para gerar a venda.')
                  onOpenChange(false)
                  onGenerateSale(idSalvo)
                } catch (err) {
                  toast({
                    title: 'Falha ao preparar a venda',
                    description: err instanceof Error ? err.message : String(err),
                    variant: 'destructive',
                  })
                } finally {
                  setGerando(false)
                }
              }}
              disabled={saving || gerando}
            >
              {gerando ? 'Preparando...' : 'Gerar venda'}
            </Button>
          )}
          <Button
            onClick={save}
            disabled={saving}
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Atalho "Novo cliente": modal de cadastro em camada sobre o orçamento.
          stopPropagation no Enter/Escape (padrão de modais aninhados do ERP)
          impede que as teclas borbulhem e fechem o dialog do orçamento. O
          estado do orçamento fica intacto — o modal só é montado por cima. */}
      <ClienteFormModal
        open={novoClienteOpen}
        onOpenChange={(v) => {
          setNovoClienteOpen(v)
          // Devolve o foco ao dialog do orçamento ao fechar (Radix move o
          // foco para o body quando o dialog de cima fecha).
          if (!v) {
            requestAnimationFrame(() => contentRef.current?.focus())
          }
        }}
        onSaved={(cliente) => {
          setCustomerId(cliente.id)
          setNovoClienteOpen(false)
          onClienteCriado?.(cliente)
        }}
      />
    </Dialog>
  )
}

export type { QuoteStatus }
