import { useEffect, useMemo, useState } from 'react'
import { Loader2, Plus, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { strictCompanyFilter } from '@/lib/company'
import { getCustomers, type CustomerRecord } from '@/services/customers'
import type { QuoteRecord, QuoteStatus, QuoteItemInput } from '@/services/quotes'
import { createQuote, updateQuote, getQuoteItems, QUOTE_STATUS_LABEL } from '@/services/quotes'
import { brl, todayISO } from '@/lib/format'
import { SaveErrorPanel } from '@/components/cadastros/SaveErrorPanel'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
  /** Orçamento em edição (null = novo). */
  editing?: QuoteRecord | null
}

type ItemLinha = {
  product_id: string
  descricao: string
  qtd: number
  valorUnit: number
}

type ClienteOption = Pick<CustomerRecord, 'id' | 'name'>

const STATUS_CRIACAO: QuoteStatus[] = ['aberto', 'aprovado', 'rejeitado']

function emptyItem(): ItemLinha {
  return { product_id: '', descricao: '', qtd: 1, valorUnit: 0 }
}

export function OrcamentoFormModal({ open, onOpenChange, onSaved, editing }: Props) {
  const { user } = useAuth()
  const { toast } = useToast()

  const [clientes, setClientes] = useState<ClienteOption[]>([])
  const [servicos, setServicos] = useState<{ id: string; name: string; price: number }[]>([])
  const [numero, setNumero] = useState(1)
  const [clienteId, setClienteId] = useState('')
  const [emissao, setEmissao] = useState(todayISO())
  const [validade, setValidade] = useState('')
  const [status, setStatus] = useState<QuoteStatus>('aberto')
  const [desconto, setDesconto] = useState('0')
  const [itens, setItens] = useState<ItemLinha[]>([emptyItem()])
  const [observacoes, setObservacoes] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<unknown>(null)

  const editando = !!editing

  // Catálogos: clientes e serviços do catálogo (item_kind='servico') com o
  // mesmo filtro de empresa usado na venda de serviço.
  useEffect(() => {
    if (!open) return
    getCustomers()
      .then((cs) => setClientes(cs.map((c) => ({ id: c.id, name: c.name }))))
      .catch(() => setClientes([]))
    pb.collection('products')
      .getList(1, 200, {
        filter: strictCompanyFilter("item_kind = 'servico'"),
        sort: 'name',
      })
      .then((res) =>
        setServicos(
          res.items.map((p: any) => ({
            id: p.id,
            name: String(p.name ?? ''),
            price: Number(p.price) || 0,
          })),
        ),
      )
      .catch(() => setServicos([]))
  }, [open])

  // Numeração: maior número existente + 1 (só ao abrir como novo).
  useEffect(() => {
    if (!open || editando) return
    let vivo = true
    pb.collection('quotes')
      .getFullList({ filter: strictCompanyFilter(), sort: '-number', fields: 'number' })
      .then((qs: any[]) => {
        if (!vivo) return
        const max = qs.reduce((m, q) => Math.max(m, Number(q.number) || 0), 0)
        setNumero(max + 1)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [open, editando])

  // Preenche o formulário ao abrir (edição) ou reseta (novo).
  useEffect(() => {
    if (!open) return
    setSaveError(null)
    if (editing) {
      setNumero(editing.number || 0)
      setClienteId(editing.customer_id || '')
      setEmissao(editing.issue_date ? editing.issue_date.slice(0, 10) : todayISO())
      setValidade(editing.valid_until ? editing.valid_until.slice(0, 10) : '')
      setStatus(editing.status || 'aberto')
      setDesconto(String(editing.discount || 0))
      setObservacoes(editing.notes || '')
      let vivo = true
      getQuoteItems(editing.id)
        .then((db) => {
          if (!vivo) return
          setItens(
            db.length
              ? db.map((it) => ({
                  product_id: it.product_id || '',
                  descricao: it.description || '',
                  qtd: Number(it.quantity) || 1,
                  valorUnit: Number(it.unit_price) || 0,
                }))
              : [emptyItem()],
          )
        })
        .catch(() => {})
      return () => {
        vivo = false
      }
    }
    setClienteId('')
    setEmissao(todayISO())
    setValidade('')
    setStatus('aberto')
    setDesconto('0')
    setItens([emptyItem()])
    setObservacoes('')
  }, [open, editing])

  const totalItens = useMemo(
    () => itens.reduce((sum, it) => sum + (Number(it.qtd) || 0) * (Number(it.valorUnit) || 0), 0),
    [itens],
  )

  const descontoValor = Number(desconto) || 0
  const totalLiquido = Math.max(0, Math.round((totalItens - descontoValor) * 100) / 100)

  const handleSelecionarServico = (idx: number, servicoId: string) => {
    if (servicoId === '__outro__') {
      setItens((prev) => prev.map((x, i) => (i === idx ? emptyItem() : x)))
      return
    }
    const svc = servicos.find((s) => s.id === servicoId)
    setItens((prev) =>
      prev.map((x, i) =>
        i === idx
          ? {
              product_id: svc?.id || '',
              descricao: svc?.name || '',
              qtd: Number(x.qtd) || 1,
              valorUnit: Number(svc?.price) || 0,
            }
          : x,
      ),
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError(null)

    const validadeMsg: string[] = []
    if (!clienteId) validadeMsg.push('Selecione o cliente.')
    const itensValidos = itens.filter(
      (it) => it.descricao.trim() || (Number(it.qtd) || 0) > 0 || (Number(it.valorUnit) || 0) > 0,
    )
    if (!itensValidos.length) validadeMsg.push('Inclua pelo menos um item com descrição ou valor.')
    if (validadeMsg.length) {
      toast({
        title: 'Campos obrigatórios',
        description: validadeMsg.join(' '),
        variant: 'destructive',
      })
      return
    }

    const header = {
      customer_id: clienteId,
      customer_name: clientes.find((c) => c.id === clienteId)?.name || '',
      issue_date: emissao,
      valid_until: validade,
      discount: descontoValor,
      total: totalLiquido,
      notes: observacoes,
      status,
    }
    const linhas: QuoteItemInput[] = itensValidos.map((it) => ({
      product_id: it.product_id || '',
      description: it.descricao,
      quantity: Number(it.qtd) || 1,
      unit_price: Number(it.valorUnit) || 0,
      discount: 0,
      total_price: Math.round((Number(it.qtd) || 1) * (Number(it.valorUnit) || 0) * 100) / 100,
    }))

    setSaving(true)
    try {
      if (editing) {
        await updateQuote(editing.id, header, linhas)
        toast({
          title: 'Orçamento atualizado!',
          className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        })
      } else {
        await createQuote(header, linhas)
        toast({
          title: 'Orçamento salvo!',
          className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        })
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      setSaveError(err ?? new Error('Falha ao salvar o orçamento.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        // Evita fechar por Escape enquanto salva (padrão dos modais do ERP).
        if (!o && saving) return
        onOpenChange(o)
      }}
    >
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editando ? `Editar orçamento nº ${numero || editing?.number}` : 'Novo orçamento'}
          </DialogTitle>
          <DialogDescription>
            Orçamentos não geram títulos a receber nem movimentam estoque. Ao aprovar, use
            "Converter em venda" para faturar.
          </DialogDescription>
        </DialogHeader>

        <form
          id="orcamento-form"
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            // stopPropagation no Enter/Escape: evita que o dialog feche ao
            // digitar nos campos (mesmo padrão do modal de venda de serviço).
            if (e.key === 'Enter' || e.key === 'Escape') e.stopPropagation()
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label>Número</Label>
              <Input value={numero} readOnly className="bg-muted/40" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="orc-status">Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as QuoteStatus)}
                disabled={editando && status === 'convertido'}
              >
                <SelectTrigger id="orc-status">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {(editando
                    ? (['aberto', 'aprovado', 'rejeitado', 'convertido'] as QuoteStatus[])
                    : STATUS_CRIACAO
                  ).map((s) => (
                    <SelectItem key={s} value={s} disabled={s === 'convertido'}>
                      {QUOTE_STATUS_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="orc-emissao">
                Data de emissão <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="orc-emissao"
                type="date"
                required
                value={emissao}
                onChange={(e) => setEmissao(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="orc-validade">
                Válido até <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="orc-validade"
                type="date"
                required
                value={validade}
                onChange={(e) => setValidade(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="orc-cliente">
              Cliente <span className="text-rose-500">*</span>
            </Label>
            <Select value={clienteId} onValueChange={setClienteId}>
              <SelectTrigger id="orc-cliente">
                <SelectValue placeholder="Selecione o cliente" />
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

          {/* Itens */}
          <fieldset className="border rounded-lg p-4 space-y-3">
            <legend className="px-2 text-sm font-medium">Itens</legend>
            <div className="border rounded-md overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 border-b">
                    <th className="p-2 text-left font-medium">Serviço do catálogo</th>
                    <th className="p-2 text-left font-medium">Descrição</th>
                    <th className="p-2 w-20 text-left font-medium">Qtd</th>
                    <th className="p-2 w-32 text-left font-medium">Valor unitário</th>
                    <th className="p-2 w-32 text-right font-medium">Subtotal</th>
                    <th className="p-2 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {itens.map((it, idx) => (
                    <tr key={idx} className="border-b last:border-0">
                      <td className="p-2 min-w-52">
                        <Select
                          value={it.product_id || '__outro__'}
                          onValueChange={(v) => handleSelecionarServico(idx, v)}
                        >
                          <SelectTrigger aria-label={`Serviço do item ${idx + 1}`}>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__outro__">— Livre (digitar) —</SelectItem>
                            {servicos.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2">
                        <Input
                          value={it.descricao}
                          aria-label={`Descrição do item ${idx + 1}`}
                          onChange={(e) =>
                            setItens((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, descricao: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          min="1"
                          aria-label={`Quantidade do item ${idx + 1}`}
                          value={it.qtd}
                          onChange={(e) =>
                            setItens((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, qtd: Number(e.target.value) } : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          aria-label={`Valor unitário do item ${idx + 1}`}
                          value={it.valorUnit}
                          onChange={(e) =>
                            setItens((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, valorUnit: Number(e.target.value) } : x,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="p-2 text-right whitespace-nowrap">
                        {brl((Number(it.qtd) || 0) * (Number(it.valorUnit) || 0))}
                      </td>
                      <td className="p-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-rose-500"
                          aria-label={`Remover item ${idx + 1}`}
                          onClick={() => setItens((prev) => prev.filter((_, i) => i !== idx))}
                          disabled={itens.length <= 1}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setItens((prev) => [...prev, emptyItem()])}
            >
              <Plus className="h-4 w-4 mr-1" /> Adicionar item
            </Button>
          </fieldset>

          {/* Valores */}
          <div className="border rounded-md px-4 py-3 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 text-sm">
            <div>
              <div className="font-medium">Total dos itens</div>
              <div className="text-right text-muted-foreground">{brl(totalItens)}</div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="orc-desconto">Desconto (R$)</Label>
              <Input
                id="orc-desconto"
                type="number"
                step="0.01"
                min="0"
                className="w-32"
                value={desconto}
                onChange={(e) => setDesconto(e.target.value)}
              />
            </div>
            <span className="text-muted-foreground">=</span>
            <div>
              <div className="text-muted-foreground">Total líquido</div>
              <div className="text-right font-medium">{brl(totalLiquido)}</div>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="orc-obs">Observações</Label>
            <Textarea
              id="orc-obs"
              rows={3}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Condições, prazo de entrega, garantia..."
            />
          </div>

          {saveError && <SaveErrorPanel error={saveError} onDismiss={() => setSaveError(null)} />}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="orcamento-form"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={saving}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              {editando ? 'Salvar alterações' : 'Salvar orçamento'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
