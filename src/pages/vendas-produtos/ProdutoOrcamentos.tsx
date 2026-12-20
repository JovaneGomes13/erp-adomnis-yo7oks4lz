import { useCallback, useEffect, useMemo, useState } from 'react'
import { FileText, Pencil, Plus, ShoppingCart, Trash2 } from 'lucide-react'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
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
import { ProductQuoteFormModal } from '@/components/vendas-produtos/ProductQuoteFormModal'
import { ProductQuoteConvertModal } from '@/components/vendas-produtos/ProductQuoteConvertModal'
import NfeEmitDialog from '@/components/vendas-produtos/NfeEmitDialog'
import {
  deleteProductQuote,
  getProductQuotes,
  getQuoteItemsOf,
  type ProductQuoteRecord,
} from '@/services/product-quotes'
import type { QuoteItemInput, QuoteStatus } from '@/services/quotes'

// Situação da negociação — rótulos do modelo Conta Azul. O valor gravado é o
// status da coleção (aberto / aprovado / rejeitado / convertido).
const STATUS_LABEL: Record<string, string> = {
  aberto: 'Em andamento',
  aprovado: 'Fechado/Ganho',
  rejeitado: 'Perdido/Cancelado',
  convertido: 'Convertido',
}

const BADGE_VARIANT: Record<string, 'default' | 'secondary' | 'destructive'> = {
  aberto: 'secondary',
  aprovado: 'default',
  rejeitado: 'destructive',
  convertido: 'default',
}

/**
 * ORÇAMENTOS DE PRODUTOS (modelo Conta Azul) — coleção `quotes` com
 * module='produto' (distinta do orçamento de serviços, mesmo módulo de dados).
 * Situação Fechado (Ganho) libera "Gerar venda": fluxo EXISTENTE
 * (createProductQuoteSale → venda + títulos 'Pendente' no Contas a Receber +
 * sale_items item_kind='produto' com baixa de estoque server-side). Orçamento
 * NÃO convertido não aparece como venda nem no Dashboard.
 */
export default function ProdutoOrcamentos() {
  const { toast } = useToast()
  const {
    produtos,
    clientes,
    categoriasReceita,
    loading: dadosLoading,
    reload,
  } = useProductSaleData()
  const [quotes, setQuotes] = useState<ProductQuoteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [status, setStatus] = useState('todos')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<null | {
    id: string
    number?: number
    status?: string
    tipo_venda?: string
    customer_id: string
    issue_date: string
    valid_until: string
    vendedor?: string
    descricao?: string
    previsao_entrega?: string
    obs_pagamento?: string
    obs_nota?: string
    items: QuoteItemInput[]
  }>(null)

  const [convertTarget, setConvertTarget] = useState<ProductQuoteRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProductQuoteRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Emissão de NFe da venda gerada do orçamento — diálogo no próprio contexto
  // da tela (sem navegação para a listagem de notas).
  const [emitTarget, setEmitTarget] = useState<ProductQuoteRecord | null>(null)

  const load = useCallback(async () => {
    try {
      const list = await getProductQuotes()
      setQuotes(list)
      setErro('')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao carregar orçamentos.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRealtime('quotes', load)

  const quotesFiltrados = useMemo(
    () => quotes.filter((q) => status === 'todos' || q.status === status),
    [quotes, status],
  )

  // Refetch do orçamento antes de abrir (edição ou conversão): a lista pode
  // estar stale (realtime atrasado) e mostrar 'aprovado' para um orçamento que
  // JÁ FOI convertido em outra aba/sessão — editar/converter do dado velho
  // duplicaria a venda. Estado do servidor decide, não o da tela.
  const refetchQuote = async (id: string): Promise<ProductQuoteRecord | null> => {
    try {
      const list = await getProductQuotes(`id = "${id}"`)
      return list[0] || null
    } catch {
      return null
    }
  }

  const abrirEdicao = async (q: ProductQuoteRecord) => {
    try {
      const atual = (await refetchQuote(q.id)) || q
      if (String(atual.status) === 'convertido') {
        toast({
          title: 'Orçamento já convertido em venda.',
          description: 'Para uma nova venda, duplique o orçamento ou crie um novo.',
          variant: 'destructive',
        })
        return
      }
      const items = await getQuoteItemsOf(atual.id)
      setEditing({
        id: atual.id,
        number: atual.number,
        status: atual.status,
        tipo_venda: atual.tipo_venda,
        customer_id: String(atual.customer_id || ''),
        issue_date: String(atual.issue_date || ''),
        valid_until: String(atual.valid_until || ''),
        vendedor: atual.vendedor || '',
        descricao: atual.descricao || '',
        previsao_entrega: String(atual.previsao_entrega || ''),
        obs_pagamento: atual.obs_pagamento || '',
        obs_nota: atual.obs_nota || atual.notes || '',
        items,
      })
      setFormOpen(true)
    } catch (err) {
      toast({
        title: 'Falha ao abrir o orçamento',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    }
  }

  const excluir = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteProductQuote(deleteTarget)
      toast({ title: 'Orçamento excluído.' })
      setDeleteTarget(null)
      void load()
    } catch (err) {
      toast({
        title: 'Falha ao excluir o orçamento',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  // Gerar venda: só quando a negociação foi FECHADA (Ganho) e ainda não tem
  // venda. Reusa o fluxo existente — nada novo de financeiro/estoque aqui.
  const podeGerarVenda = (q: ProductQuoteRecord) => q.status === 'aprovado' && !q.converted_sale_id

  const gerarVenda = async (q: ProductQuoteRecord) => {
    // Mesma defesa do refetchQuote: decide pelo estado do servidor.
    const atual = (await refetchQuote(q.id)) || q
    if (String(atual.status) === 'convertido' || atual.converted_sale_id) {
      toast({
        title: 'Orçamento já convertido em venda.',
        description: 'Para uma nova venda, duplique o orçamento ou crie um novo.',
        variant: 'destructive',
      })
      void load()
      return
    }
    setConvertTarget(atual)
  }

  // Emitir NFe: só quando o orçamento já tem venda gerada (converted_sale_id) —
  // abre o diálogo de emissão da venda vinculada, no contexto da tela.
  const podeEmitirNfe = (q: ProductQuoteRecord) => Boolean(q.converted_sale_id)

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Orçamentos de produtos</CardTitle>
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
          >
            <Plus className="mr-1 size-4" /> Novo orçamento
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label>Situação</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger aria-label="Filtrar por situação">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas</SelectItem>
                  {Object.entries(STATUS_LABEL).map(([v, l]) => (
                    <SelectItem key={v} value={v}>
                      {l}
                    </SelectItem>
                  ))}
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
                  <TableHead>Cliente</TableHead>
                  <TableHead>Emissão</TableHead>
                  <TableHead>Válido até</TableHead>
                  <TableHead>Situação</TableHead>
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
                ) : quotesFiltrados.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                      Nenhum orçamento de produto encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  quotesFiltrados.map((q) => (
                    <TableRow key={q.id}>
                      <TableCell className="font-medium">{q.number ?? '—'}</TableCell>
                      <TableCell>{q.customer_name || '—'}</TableCell>
                      <TableCell>{fmtDate(String(q.issue_date || ''))}</TableCell>
                      <TableCell>{fmtDate(String(q.valid_until || ''))}</TableCell>
                      <TableCell>
                        <Badge variant={BADGE_VARIANT[String(q.status)] || 'secondary'}>
                          {STATUS_LABEL[String(q.status)] || String(q.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {brl(Number(q.total) || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex gap-1">
                          {podeGerarVenda(q) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#024756]"
                              aria-label={`Gerar venda do orçamento ${q.number ?? ''}`}
                              onClick={() => void gerarVenda(q)}
                            >
                              <ShoppingCart className="mr-1 size-4" /> Gerar venda
                            </Button>
                          )}
                          {podeEmitirNfe(q) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#024756]"
                              aria-label={`Emitir NFe da venda do orçamento ${q.number ?? ''}`}
                              onClick={() => setEmitTarget(q)}
                            >
                              <FileText className="mr-1 size-4" /> Emitir NFe
                            </Button>
                          )}
                          {!q.converted_sale_id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Editar orçamento ${q.number ?? ''}`}
                              onClick={() => void abrirEdicao(q)}
                            >
                              <Pencil className="size-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Excluir orçamento ${q.number ?? ''}`}
                            onClick={() => setDeleteTarget(q)}
                          >
                            <Trash2 className="size-4" />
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

      <NfeEmitDialog
        open={!!emitTarget}
        onOpenChange={(v) => {
          if (!v) setEmitTarget(null)
        }}
        saleId={String(emitTarget?.converted_sale_id || '')}
        title={`Venda do orçamento nº ${emitTarget?.number ?? '—'}`}
        customerName={emitTarget?.customer_name}
        total={Number(emitTarget?.total) || 0}
        onAuthorized={() => void load()}
      />

      <ProductQuoteFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={() => void load()}
        onGenerateSale={async (quoteId) => {
          // "Gerar venda" do formulário: recarrega a lista e abre o modal de
          // conversão com o orçamento recém-salvo (fluxo existente).
          const list = await getProductQuotes().catch(() => [])
          const salvo = list.find((x) => x.id === quoteId) || null
          if (salvo) setConvertTarget(salvo)
          void load()
        }}
        quote={editing}
        produtos={produtos}
        clientes={clientes}
        onClienteCriado={() => void reload()}
      />

      {/* produtos é obrigatório ao modal de conversão: a defesa de estoque
          (pedido x estoque atual, bloqueando com o nome do produto) roda na
          renderização — sem a lista, produtos.find derrubava a página inteira
          (ErrorBoundary) exatamente ao clicar em "Gerar venda". */}
      <ProductQuoteConvertModal
        open={!!convertTarget}
        onOpenChange={(v) => !v && setConvertTarget(null)}
        onConverted={() => void load()}
        produtos={produtos}
        quote={
          convertTarget
            ? {
                id: convertTarget.id,
                number: convertTarget.number,
                customer_id: String(convertTarget.customer_id || ''),
                customer_name: convertTarget.customer_name,
                total: Number(convertTarget.total) || 0,
                issue_date: String(convertTarget.issue_date || todayISO()),
              }
            : null
        }
        categories={categoriasReceita}
      />

      <Dialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir orçamento?</DialogTitle>
            <DialogDescription>
              {deleteTarget?.converted_sale_id
                ? 'Este orçamento foi convertido: a venda gerada será cancelada em cascata (títulos não recebidos removidos e estoque devolvido). Título Recebido ou NFS-e autorizada bloqueia a exclusão.'
                : 'O orçamento não convertido não tem efeito em estoque ou financeiro.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={excluir} disabled={deleting}>
              {deleting ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export type { QuoteStatus }
