import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRightLeft, Pencil, Plus, Trash2 } from 'lucide-react'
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
import {
  deleteProductQuote,
  getProductQuotes,
  getQuoteItemsOf,
  type ProductQuoteRecord,
} from '@/services/product-quotes'
import type { QuoteItemInput, QuoteStatus } from '@/services/quotes'

const STATUS_LABEL: Record<string, string> = {
  rascunho: 'Rascunho',
  aprovado: 'Aprovado',
  convertido: 'Convertido',
  cancelado: 'Cancelado',
  reprovado: 'Reprovado',
}

/**
 * ORÇAMENTOS DE PRODUTOS — coleção `quotes` própria da 0072 (distinta do
 * orçamento de serviços). Conversão via createProductQuoteSale: venda +
 * títulos 'Pendente' no Contas a Receber + baixa de estoque server-side.
 * Orçamento NÃO convertido não aparece como venda nem no Dashboard.
 */
export default function ProdutoOrcamentos() {
  const { toast } = useToast()
  const { produtos, clientes, categoriasReceita, loading: dadosLoading } = useProductSaleData()
  const [quotes, setQuotes] = useState<ProductQuoteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [status, setStatus] = useState('todos')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<null | {
    id: string
    customer_id: string
    issue_date: string
    valid_until: string
    notes: string
    items: QuoteItemInput[]
  }>(null)

  const [convertTarget, setConvertTarget] = useState<ProductQuoteRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProductQuoteRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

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

  const abrirEdicao = async (q: ProductQuoteRecord) => {
    try {
      const items = await getQuoteItemsOf(q.id)
      setEditing({
        id: q.id,
        customer_id: String(q.customer_id || ''),
        issue_date: String(q.issue_date || ''),
        valid_until: String(q.valid_until || ''),
        notes: String(q.notes || ''),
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
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger aria-label="Filtrar por status">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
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
                        <Badge
                          variant={
                            q.status === 'convertido'
                              ? 'default'
                              : q.status === 'cancelado' || q.status === 'reprovado'
                                ? 'destructive'
                                : 'secondary'
                          }
                        >
                          {STATUS_LABEL[String(q.status)] || String(q.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {brl(Number(q.total) || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex gap-1">
                          {q.status !== 'convertido' && q.status !== 'cancelado' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Converter orçamento ${q.number ?? ''} em venda`}
                              onClick={() => setConvertTarget(q)}
                            >
                              <ArrowRightLeft className="mr-1 size-4" /> Converter
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Editar orçamento ${q.number ?? ''}`}
                            disabled={q.status === 'convertido'}
                            onClick={() => void abrirEdicao(q)}
                          >
                            <Pencil className="size-4" />
                          </Button>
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

      <ProductQuoteFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={() => void load()}
        quote={editing}
        produtos={produtos}
        clientes={clientes}
      />

      <ProductQuoteConvertModal
        open={!!convertTarget}
        onOpenChange={(v) => !v && setConvertTarget(null)}
        onConverted={() => void load()}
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
