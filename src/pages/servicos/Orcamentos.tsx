import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  HandCoins,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'
import {
  QUOTE_STATUS_LABEL,
  deleteQuote,
  getQuoteItems,
  getQuotes,
  updateQuoteStatus,
  type QuoteRecord,
  type QuoteStatus,
} from '@/services/quotes'
import { createQuoteSale } from '@/services/quote-conversion'
import { brl, fmtDate } from '@/lib/format'
import { OrcamentoFormModal } from '@/components/orcamentos/OrcamentoFormModal'

const STATUS_FILTRO: { value: string; label: string }[] = [
  { value: 'todos', label: 'Todos os status' },
  { value: 'aberto', label: QUOTE_STATUS_LABEL.aberto },
  { value: 'aprovado', label: QUOTE_STATUS_LABEL.aprovado },
  { value: 'rejeitado', label: QUOTE_STATUS_LABEL.rejeitado },
  { value: 'convertido', label: QUOTE_STATUS_LABEL.convertido },
]

export function Orcamentos() {
  const { toast } = useToast()

  const [quotes, setQuotes] = useState<QuoteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('todos')
  const [clienteFiltro, setClienteFiltro] = useState('todos')
  const [dataDe, setDataDe] = useState('')
  const [dataAte, setDataAte] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<QuoteRecord | null>(null)
  const [converting, setConverting] = useState<QuoteRecord | null>(null)
  const [excluindo, setExcluindo] = useState<QuoteRecord | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const lista = await getQuotes()
      setQuotes(lista)
    } catch (err) {
      console.error('Falha ao carregar orçamentos', err)
      toast({
        title: 'Erro ao carregar orçamentos',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    reload()
  }, [reload])

  const clientes = useMemo(() => {
    const map = new Map<string, string>()
    for (const q of quotes) {
      if (q.customer_id && q.customer_name) map.set(q.customer_id, q.customer_name)
    }
    return Array.from(map.entries())
  }, [quotes])

  const quotesFiltrados = useMemo(() => {
    return quotes.filter((q) => {
      if (statusFiltro !== 'todos' && q.status !== statusFiltro) return false
      if (clienteFiltro !== 'todos' && q.customer_id !== clienteFiltro) return false
      // Período sobre a data de emissão do orçamento.
      const data = (q.issue_date || '').slice(0, 10)
      if (dataDe && (!data || data < dataDe)) return false
      if (dataAte && (!data || data > dataAte)) return false
      if (busca.trim()) {
        const termo = busca.trim().toLowerCase()
        const num = String(q.number || '')
        const nome = (q.customer_name || '').toLowerCase()
        if (!num.includes(termo) && !nome.includes(termo)) return false
      }
      return true
    })
  }, [quotes, statusFiltro, clienteFiltro, busca, dataDe, dataAte])

  const kpis = useMemo(() => {
    const total = quotes.length
    const aprovados = quotes.filter((q) => q.status === 'aprovado').length
    const valorTotal = quotes.reduce((s, q) => s + (Number(q.total) || 0), 0)
    return { total, aprovados, valorTotal }
  }, [quotes])

  const abrirNovo = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const abrirEdicao = (q: QuoteRecord) => {
    setEditing(q)
    setFormOpen(true)
  }

  const handleConvert = async () => {
    if (!converting) return
    setBusyId(converting.id)
    try {
      const saleId = await createQuoteSale(converting)
      // Marca o orçamento como convertido já com o id da venda gerada.
      await updateQuoteStatus(converting.id, 'convertido', { converted_sale_id: saleId })
      toast({
        title: 'Orçamento convertido em venda!',
        description:
          'Venda criada e título a receber em aberto gerado — receba-o em Financeiro > Contas a Receber para registrar a entrada no caixa.',
        className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      })
      setConverting(null)
      await reload()
    } catch (err: any) {
      toast({
        title: 'Falha ao converter orçamento',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async () => {
    if (!excluindo) return
    setBusyId(excluindo.id)
    try {
      await deleteQuote(excluindo.id)
      toast({ title: 'Orçamento excluído.' })
      setExcluindo(null)
      await reload()
    } catch (err: any) {
      toast({
        title: 'Falha ao excluir orçamento',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-[#024756]" /> Orçamentos
          </h1>
          <p className="text-sm text-muted-foreground">
            Crie propostas para seus clientes e converta em venda quando aprovadas.
          </p>
        </div>
        <Button onClick={abrirNovo} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <Plus className="h-4 w-4 mr-1" /> Novo orçamento
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <FileText className="h-8 w-8 text-[#024756]" />
            <div>
              <div className="text-sm text-muted-foreground">Total de orçamentos</div>
              <div className="text-2xl font-semibold">{kpis.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            <div>
              <div className="text-sm text-muted-foreground">Aprovados</div>
              <div className="text-2xl font-semibold">{kpis.aprovados}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <HandCoins className="h-8 w-8 text-[#024756]" />
            <div>
              <div className="text-sm text-muted-foreground">Valor total</div>
              <div className="text-2xl font-semibold">{brl(Number(kpis.valorTotal) || 0)}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 py-4">
          <div className="space-y-1 w-full sm:w-56">
            <Label htmlFor="filtro-busca">Buscar</Label>
            <Input
              id="filtro-busca"
              placeholder="Nº ou cliente"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div className="space-y-1 w-full sm:w-44">
            <Label>Status</Label>
            <Select value={statusFiltro} onValueChange={setStatusFiltro}>
              <SelectTrigger aria-label="Filtrar por status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTRO.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1 w-full sm:w-36">
            <Label htmlFor="filtro-data-de">Período de</Label>
            <Input
              id="filtro-data-de"
              type="date"
              value={dataDe}
              onChange={(e) => setDataDe(e.target.value)}
            />
          </div>
          <div className="space-y-1 w-full sm:w-36">
            <Label htmlFor="filtro-data-ate">até</Label>
            <Input
              id="filtro-data-ate"
              type="date"
              value={dataAte}
              onChange={(e) => setDataAte(e.target.value)}
            />
          </div>
          <div className="space-y-1 w-full sm:w-56">
            <Label>Cliente</Label>
            <Select value={clienteFiltro} onValueChange={setClienteFiltro}>
              <SelectTrigger aria-label="Filtrar por cliente">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os clientes</SelectItem>
                {clientes.map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" /> Carregando orçamentos...
            </div>
          ) : quotesFiltrados.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              {quotes.length === 0
                ? 'Nenhum orçamento ainda. Clique em "Novo orçamento" para criar o primeiro.'
                : 'Nenhum orçamento para os filtros selecionados.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 border-b">
                    <th className="p-3 text-left font-medium">Número</th>
                    <th className="p-3 text-left font-medium">Cliente</th>
                    <th className="p-3 text-left font-medium">Emissão</th>
                    <th className="p-3 text-left font-medium">Válido até</th>
                    <th className="p-3 text-right font-medium">Total</th>
                    <th className="p-3 text-left font-medium">Status</th>
                    <th className="p-3 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {quotesFiltrados.map((q) => {
                    const aprovado = q.status === 'aprovado'
                    const convertido = q.status === 'convertido'
                    return (
                      <tr key={q.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="p-3 whitespace-nowrap font-medium">
                          {String(q.number).padStart(4, '0')}
                        </td>
                        <td className="p-3">{q.customer_name || '—'}</td>
                        <td className="p-3 whitespace-nowrap">{fmtDate(q.issue_date)}</td>
                        <td className="p-3 whitespace-nowrap">{fmtDate(q.valid_until)}</td>
                        <td className="p-3 text-right whitespace-nowrap font-medium">
                          {brl(Number(q.total) || 0)}
                        </td>
                        <td className="p-3">
                          <span
                            className={
                              'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ' +
                              (q.status === 'aprovado'
                                ? 'bg-emerald-100 text-emerald-800'
                                : q.status === 'convertido'
                                  ? 'bg-sky-100 text-sky-800'
                                  : q.status === 'rejeitado'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800')
                            }
                          >
                            {QUOTE_STATUS_LABEL[q.status] || q.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-1">
                            {aprovado && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                                disabled={busyId === q.id}
                                onClick={() => setConverting(q)}
                              >
                                {busyId === q.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                ) : (
                                  <HandCoins className="h-4 w-4 mr-1" />
                                )}
                                Converter em venda
                              </Button>
                            )}
                            {!convertido && (
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Editar orçamento ${q.number}`}
                                onClick={() => abrirEdicao(q)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-rose-500"
                              aria-label={`Excluir orçamento ${q.number}`}
                              onClick={() => setExcluindo(q)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Formulário */}
      <OrcamentoFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={reload}
        editing={editing}
      />

      {/* Conversão em venda */}
      <AlertDialog
        open={!!converting}
        onOpenChange={(o) => {
          if (!o) setConverting(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Converter orçamento nº {converting?.number} em venda?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Será criada uma venda de serviço com os itens e valores do orçamento e um título a
              receber EM ABERTO no valor de <strong>{brl(Number(converting?.total) || 0)}</strong>{' '}
              (vencimento em 30 dias). Depois, receba o título em{' '}
              <strong>Financeiro &gt; Contas a Receber</strong> (escolha a conta bancária/caixa e a
              data) — é isso que registra a entrada no caixa. O status do orçamento passará a ser{' '}
              <strong>Convertido</strong>. Esta ação não pode ser desfeita pelo orçamento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={(e) => {
                e.preventDefault()
                handleConvert()
              }}
            >
              {busyId === converting?.id ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : (
                <HandCoins className="h-4 w-4 mr-1" />
              )}
              Converter
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Exclusão */}
      <AlertDialog
        open={!!excluindo}
        onOpenChange={(o) => {
          if (!o) setExcluindo(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir orçamento nº {excluindo?.number}?</AlertDialogTitle>
            <AlertDialogDescription>
              <XCircle className="inline h-4 w-4 mr-1 text-rose-500" />
              Esta ação é permanente e remove também os itens do orçamento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
            >
              {busyId === excluindo?.id ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : (
                <Trash2 className="h-4 w-4 mr-1" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default Orcamentos
