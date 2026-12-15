import { useState, useEffect, useMemo } from 'react'
import {
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  FileText,
  Check,
  Edit,
  Trash,
  AlertCircle,
  RotateCcw,
  Eye,
  Receipt,
  Wallet,
  Eraser,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  getAccountsReceivable,
  updateAccountReceivable,
  deleteAccountReceivable,
  getBankAccounts,
  getFinancialCategories,
} from '@/services/financial'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/hooks/use-auth'
import { ContaReceberFormSheet } from '@/components/financeiro/ContaReceberFormSheet'
import { ReceivableDetailsDialog } from '@/components/financeiro/ReceivableDetailsDialog'
import { ReceivableReceiptDialog } from '@/components/financeiro/ReceivableReceiptDialog'
import {
  ReceivableBatchDialog,
  type ReceberBatchAction,
} from '@/components/financeiro/ReceivableBatchDialog'
import { ReceberKpis, type ReceberKpiValues } from '@/components/financeiro/ReceberKpis'
import { MonthNavigator, currentMonthValue } from '@/components/financeiro/MonthNavigator'
import { findNoteByReceivableId, getNfseEmitter, type NfseEmitter } from '@/services/nfse'
import NfseForm, { type NfseFromReceivable } from '@/components/notas/NfseForm'
import { servicoFiscalOf } from '@/services/catalog'
import { getSaleItems } from '@/services/sales'
import { brl, todayISO } from '@/lib/format'
import { Loader2, ScrollText } from 'lucide-react'

/** '2026-11-30 12:00:00.000Z' | ISO 'T' | Date -> 'YYYY-MM-DD' (sem deslocar fuso). */
function dayOf(value: unknown): string {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(
      value.getDate(),
    ).padStart(2, '0')}`
  }
  return String(value ?? '').slice(0, 10)
}

export default function ContasReceber() {
  const { toast } = useToast()
  const { user } = useAuth()
  const [receivables, setReceivables] = useState<any[]>([])
  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Filtros estilo Conta Azul
  const [monthValue, setMonthValue] = useState(currentMonthValue())
  const [searchTerm, setSearchTerm] = useState('')
  const [contaFiltro, setContaFiltro] = useState<string>('todas')
  const [situacaoFiltro, setSituacaoFiltro] = useState<string>('todas')
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas')
  const [clienteFiltro, setClienteFiltro] = useState<string>('todos')
  const [maisFiltrosAberto, setMaisFiltrosAberto] = useState(false)

  // Seleção em lote
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [batchAction, setBatchAction] = useState<ReceberBatchAction | null>(null)
  const [batchBusy, setBatchBusy] = useState(false)
  const [batchResult, setBatchResult] = useState<{ ok: number; fail: number; msg?: string } | null>(
    null,
  )

  const [formModal, setFormModal] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    record?: any
  }>({ open: false, mode: 'create' })
  const [receiveModal, setReceiveModal] = useState<{ open: boolean; record?: any }>({ open: false })
  const [detailsRecord, setDetailsRecord] = useState<any>(null)
  const [receiptRecord, setReceiptRecord] = useState<any>(null)
  // Fluxo venda de serviços -> cobrança -> NFS-e: emissão de nota VINCULADA a um
  // título existente (sem criar segundo título).
  const [nfseEmitter, setNfseEmitter] = useState<NfseEmitter | null>(null)
  const [nfseCheckBusy, setNfseCheckBusy] = useState(false)
  const [nfseFrom, setNfseFrom] = useState<NfseFromReceivable | null>(null)
  const [nfseOpen, setNfseOpen] = useState(false)
  const [nfseBlockMsg, setNfseBlockMsg] = useState('')

  const loadData = async () => {
    try {
      const [data, accs, cats] = await Promise.all([
        getAccountsReceivable(),
        getBankAccounts(),
        getFinancialCategories().catch(() => []),
      ])
      setReceivables(data)
      setBankAccounts(accs)
      setCategories(Array.isArray(cats) ? cats : [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('accounts_receivable', loadData)

  const handleAction = async (id: string, action: 'delete' | 'loss' | 'revert' | 'reabrir') => {
    try {
      if (action === 'loss') {
        await updateAccountReceivable(id, { status: 'Perda' })
        toast({ title: 'Atualizado', description: 'Registro marcado como perda.' })
      } else if (action === 'revert' || action === 'reabrir') {
        // Apenas troca o status: o hook on_receivable_update no backend exclui o
        // lançamento bancário vinculado (criado pela própria baixa) e o hook
        // on_bank_transaction_balance reverte o saldo da conta — sem ajuste
        // manual aqui. Linha do OFX (com ofx_id) só perde a relação.
        await updateAccountReceivable(id, { status: 'Pendente' })
        toast({
          title: 'Título reaberto',
          description: 'Recebimento estornado e movimento de caixa revertido.',
        })
      } else {
        if (!confirm('Tem certeza que deseja excluir?')) return
        await deleteAccountReceivable(id)
        toast({ title: 'Excluído', description: 'Registro removido com sucesso.' })
      }
    } catch (e: any) {
      console.error(e)
      toast({
        title: 'Erro',
        description: e?.message || 'Falha na operação.',
        variant: 'destructive',
      })
    }
  }

  // ===== Ações em lote =====
  const openBatch = (action: ReceberBatchAction) => {
    setBatchResult(null)
    setBatchAction(action)
  }

  const executeBatch = async () => {
    if (!batchAction) return
    setBatchBusy(true)
    let ok = 0
    let fail = 0
    let msg = ''
    try {
      const selected = receivables.filter((r) => selectedIds.has(r.id))
      for (const r of selected) {
        try {
          if (batchAction === 'receber') {
            if (r.status !== 'Pendente') continue
            // Baixa em lote usa a primeira conta cadastrada; o hook do servidor
            // cria o bank_transaction e o saldo é atualizado por ele.
            const accId = r.bank_account_id || bankAccounts[0]?.id
            if (!accId) {
              fail++
              continue
            }
            await updateAccountReceivable(r.id, {
              status: 'Recebido',
              bank_account_id: accId,
              receipt_date: new Date().toISOString().split('T')[0] + ' 12:00:00.000Z',
            })
            ok++
          } else if (batchAction === 'reabrir') {
            if (r.status !== 'Recebido') continue
            await updateAccountReceivable(r.id, { status: 'Pendente' })
            ok++
          } else if (batchAction === 'excluir') {
            await deleteAccountReceivable(r.id)
            ok++
          }
        } catch {
          fail++
        }
      }
      if (batchAction === 'receber' && fail > 0) {
        msg = 'Títulos sem conta de recebimento disponível foram pulados.'
      }
      setBatchResult({ ok, fail, msg })
      toast({ title: 'Lote concluído', description: `${ok} processado(s), ${fail} falha(s).` })
      loadData()
      setSelectedIds(new Set())
    } finally {
      setBatchBusy(false)
    }
  }

  // Ação "Emitir NFS-e" sobre um título: valida emissor configurado, valida
  // bloqueio de segunda emissão e abre o form pré-preenchido.
  const handleEmitirNfse = async (conta: any) => {
    setNfseCheckBusy(true)
    setNfseBlockMsg('')
    try {
      const emitterCfg = await getNfseEmitter()
      if (!emitterCfg) {
        toast({
          title: 'Emissor não configurado',
          description:
            'Configure os dados do emissor em Notas > NFS-e > Configurações antes de emitir.',
          variant: 'destructive',
        })
        return
      }
      setNfseEmitter(emitterCfg)

      const existing = await findNoteByReceivableId(conta.id)
      if (existing) {
        setNfseBlockMsg(
          `O título "${conta.description}" já possui a NFS-e nº ${existing.number} emitida (${existing.status === 'pronta_para_transmissao' ? 'pronta para transmissão' : existing.status}). Não é permitido emitir outra nota para o mesmo título.`,
        )
        return
      }

      // Serviço da venda vinculada (conta.sale_id -> sale_items -> products): a
      // emissão direta de Contas a Receber herda os MESMOS dados fiscais da
      // emissão pela tela de Vendas de Serviços.
      let service: NfseFromReceivable['service'] = undefined
      let issCities: NfseFromReceivable['issCities'] = undefined
      try {
        if (conta.sale_id) {
          const saleItems = await getSaleItems(conta.sale_id)
          const serviceProduct: any = saleItems.find((it) => it.product_id)?.expand?.product_id
          if (serviceProduct) {
            const fiscal = servicoFiscalOf(serviceProduct)
            service = { name: serviceProduct.name || 'Serviço', fiscal }
            issCities = fiscal.iss_cities
          }
        }
      } catch (errFiscal) {
        console.error('Falha ao carregar fiscais do serviço da venda', errFiscal)
      }

      setNfseFrom({
        receivableId: conta.id,
        description: conta.description,
        amount: conta.amount,
        competence: conta.competence_date,
        dueDate: conta.due_date,
        customerName: conta.expand?.customer_id?.name,
        customerDoc: conta.expand?.customer_id?.document || conta.expand?.customer_id?.cpf_cnpj,
        service,
        issCities,
      })
      setNfseOpen(true)
    } catch (err: any) {
      toast({
        title: 'Erro',
        description: err?.message || 'Falha ao abrir a emissão.',
        variant: 'destructive',
      })
    } finally {
      setNfseCheckBusy(false)
    }
  }

  const handleReceiveSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!receiveModal.record) return
    const fd = new FormData(e.currentTarget)
    const bank_account_id = fd.get('bank_account_id') as string
    const receipt_date = fd.get('receipt_date') as string

    try {
      // Apenas baixa o título: o hook on_receivable_update no backend cria o
      // lançamento bancário na data informada (receipt_date) e o hook
      // on_bank_transaction_balance atualiza o saldo da conta.
      await updateAccountReceivable(receiveModal.record.id, {
        status: 'Recebido',
        bank_account_id,
        receipt_date: receipt_date ? receipt_date + ' 12:00:00.000Z' : undefined,
      })
      toast({
        title: 'Recebido',
        description: 'Baixa realizada e saldo atualizado.',
        className: 'bg-emerald-50 border-emerald-200',
      })
      setReceiveModal({ open: false })
      loadData()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  // ===== Período (mês de VENCIMENTO) + filtros =====
  const [ano, mes] = monthValue.split('-').map(Number)
  const noPeriodo = (r: any) => {
    const d = dayOf(r.due_date)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false
    return Number(d.slice(0, 4)) === ano && Number(d.slice(5, 7)) === mes
  }

  const clientesDisponiveis = useMemo(() => {
    const map = new Map<string, string>()
    receivables.forEach((r) => {
      const c = r.expand?.customer_id
      if (c) map.set(c.id, c.name)
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [receivables])

  const filtrados = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    return receivables.filter((r) => {
      if (!noPeriodo(r)) return false
      if (contaFiltro !== 'todas' && r.bank_account_id !== contaFiltro) return false
      if (situacaoFiltro !== 'todas' && r.status !== situacaoFiltro) return false
      if (categoriaFiltro !== 'todas' && r.category_id !== categoriaFiltro) return false
      if (clienteFiltro !== 'todos' && r.customer_id !== clienteFiltro) return false
      if (term) {
        const desc = String(r.description ?? '').toLowerCase()
        const cli = String(r.expand?.customer_id?.name ?? '').toLowerCase()
        if (!desc.includes(term) && !cli.includes(term)) return false
      }
      return true
    })
  }, [
    receivables,
    monthValue,
    contaFiltro,
    situacaoFiltro,
    categoriaFiltro,
    clienteFiltro,
    searchTerm,
  ])

  // ===== KPIs sobre o período filtrado =====
  const kpis: ReceberKpiValues = useMemo(() => {
    const today = todayISO()
    const v: ReceberKpiValues = { vencidos: 0, vencemHoje: 0, aVencer: 0, recebidos: 0, total: 0 }
    filtrados.forEach((r) => {
      const amt = Number(r.amount) || 0
      const d = dayOf(r.due_date)
      if (r.status === 'Recebido') {
        v.recebidos += amt
      } else if (r.status === 'Pendente' || r.status === 'Parcial') {
        if (d < today) v.vencidos += amt
        else if (d === today) v.vencemHoje += amt
        else v.aVencer += amt
      }
      v.total += amt
    })
    return v
  }, [filtrados])

  const limparFiltros = () => {
    setMonthValue(currentMonthValue())
    setSearchTerm('')
    setContaFiltro('todas')
    setSituacaoFiltro('todas')
    setCategoriaFiltro('todas')
    setClienteFiltro('todos')
  }

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? new Set(filtrados.map((r) => r.id)) : new Set())
  }
  const toggleOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const selectedCount = selectedIds.size
  const selectedTotal = filtrados
    .filter((r) => selectedIds.has(r.id))
    .reduce((acc, r) => acc + (Number(r.amount) || 0), 0)

  const getStatusBadge = (status: string, vencido: boolean) => {
    if (status === 'Recebido')
      return (
        <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-transparent">
          Recebido
        </Badge>
      )
    if (status === 'Cancelado') return <Badge variant="secondary">Cancelado</Badge>
    if (status === 'Perda')
      return (
        <Badge className="bg-slate-800 hover:bg-slate-900 text-white border-transparent">
          Perda
        </Badge>
      )
    return (
      <Badge
        className={
          vencido
            ? 'bg-rose-500 hover:bg-rose-600 text-white border-transparent'
            : 'bg-amber-500 hover:bg-amber-600 text-white border-transparent'
        }
      >
        {vencido ? 'Vencido' : 'Em aberto'}
      </Badge>
    )
  }

  const temFiltroAtivo =
    searchTerm !== '' ||
    contaFiltro !== 'todas' ||
    situacaoFiltro !== 'todas' ||
    categoriaFiltro !== 'todas' ||
    clienteFiltro !== 'todos'

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas a Receber</h1>
          <p className="text-muted-foreground">Gerencie as entradas e faturamentos.</p>
        </div>
        <Button
          onClick={() => setFormModal({ open: true, mode: 'create' })}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <Plus className="mr-2 h-4 w-4" /> Nova Venda / Receita
        </Button>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          {/* Faixa de filtros estilo Conta Azul */}
          <div className="p-4 border-b border-[#e6e6e6] bg-[#fdfdfd] space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Vencimento</Label>
                <MonthNavigator
                  value={monthValue}
                  onChange={setMonthValue}
                  ariaLabel="Mês de vencimento"
                />
              </div>
              <div className="space-y-1 flex-1 min-w-[200px] max-w-xs">
                <Label htmlFor="receber-busca" className="text-xs text-muted-foreground">
                  Pesquisar no período selecionado
                </Label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="receber-busca"
                    placeholder="Pesquisar"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 border-[#e6e6e6]"
                  />
                </div>
              </div>
              <div className="space-y-1 min-w-[180px]">
                <Label className="text-xs text-muted-foreground">Conta</Label>
                <Select value={contaFiltro} onValueChange={setContaFiltro}>
                  <SelectTrigger aria-label="Filtrar por conta">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Selecionar todas</SelectItem>
                    {bankAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMaisFiltrosAberto((o) => !o)}
                aria-expanded={maisFiltrosAberto}
              >
                <Filter className="w-4 h-4 mr-2" /> Mais filtros
              </Button>
            </div>
            {maisFiltrosAberto && (
              <div className="flex flex-wrap items-end gap-3 pt-1 border-t border-dashed border-[#e6e6e6] mt-1">
                <div className="space-y-1 min-w-[150px]">
                  <Label className="text-xs text-muted-foreground">Situação</Label>
                  <Select value={situacaoFiltro} onValueChange={setSituacaoFiltro}>
                    <SelectTrigger aria-label="Filtrar por situação">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas</SelectItem>
                      <SelectItem value="Pendente">Em aberto</SelectItem>
                      <SelectItem value="Recebido">Recebido</SelectItem>
                      <SelectItem value="Perda">Perda</SelectItem>
                      <SelectItem value="Cancelado">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1 min-w-[170px]">
                  <Label className="text-xs text-muted-foreground">Categoria</Label>
                  <Select value={categoriaFiltro} onValueChange={setCategoriaFiltro}>
                    <SelectTrigger aria-label="Filtrar por categoria">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1 min-w-[170px]">
                  <Label className="text-xs text-muted-foreground">Cliente</Label>
                  <Select value={clienteFiltro} onValueChange={setClienteFiltro}>
                    <SelectTrigger aria-label="Filtrar por cliente">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      {clientesDisponiveis.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            {temFiltroAtivo && (
              <Button
                type="button"
                variant="link"
                className="px-0 h-6 text-[#024756]"
                onClick={limparFiltros}
              >
                <Eraser className="w-3.5 h-3.5 mr-1" /> Limpar filtros
              </Button>
            )}
          </div>

          {/* KPIs sobre o período filtrado */}
          <div className="p-4 border-b border-[#e6e6e6] bg-white">
            <ReceberKpis values={kpis} />
          </div>

          {/* Barra de ações em lote */}
          <div className="flex items-center gap-3 px-4 py-2 border-b border-[#e6e6e6] bg-[#f8fafb] text-sm">
            <span className="text-muted-foreground">
              {selectedCount} registro(s) selecionado(s)
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={selectedCount === 0}
              onClick={() => {
                toast({
                  title: 'Renegociar',
                  description: 'Edite o vencimento/valor do título selecionado para renegociar.',
                })
                const first = filtrados.find((r) => selectedIds.has(r.id))
                if (first) setFormModal({ open: true, mode: 'edit', record: first })
              }}
            >
              Renegociar
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" size="sm" disabled={selectedCount === 0}>
                  Ações em lote
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => openBatch('receber')}>
                  <Check className="w-4 h-4 mr-2 text-emerald-600" /> Marcar como recebido
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openBatch('reabrir')}>
                  <RotateCcw className="w-4 h-4 mr-2" /> Voltar para em aberto
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => openBatch('excluir')} className="text-rose-600">
                  <Trash className="w-4 h-4 mr-2" /> Excluir selecionados
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-[40px]">
                  <Checkbox
                    aria-label="Selecionar todos"
                    checked={filtrados.length > 0 && selectedIds.size === filtrados.length}
                    onCheckedChange={(v) => toggleAll(v === true)}
                  />
                </TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Recebimento</TableHead>
                <TableHead className="min-w-[260px]">Resumo do lançamento</TableHead>
                <TableHead className="text-right">Total (R$)</TableHead>
                <TableHead className="text-right">A receber (R$)</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right w-[90px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : (
                filtrados.map((conta) => {
                  const hoje = todayISO()
                  const vencido = conta.status !== 'Recebido' && dayOf(conta.due_date) < hoje
                  const isRecebido = conta.status === 'Recebido'
                  const aReceber = isRecebido ? 0 : Number(conta.amount) || 0
                  return (
                    <TableRow
                      key={conta.id}
                      data-status={conta.status}
                      className={vencido ? 'bg-rose-50/40' : isRecebido ? 'opacity-80' : ''}
                    >
                      <TableCell>
                        <Checkbox
                          aria-label={`Selecionar lançamento ${conta.description}`}
                          checked={selectedIds.has(conta.id)}
                          onCheckedChange={(v) => toggleOne(conta.id, v === true)}
                        />
                      </TableCell>
                      <TableCell>
                        {new Date(conta.due_date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                      </TableCell>
                      <TableCell>
                        {conta.receipt_date
                          ? new Date(conta.receipt_date).toLocaleDateString('pt-BR', {
                              timeZone: 'UTC',
                            })
                          : '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {conta.sale_id ? 'Venda' : 'Lançamento'}{' '}
                            {conta.expand?.sale_id?.number ? `#${conta.expand.sale_id.number}` : ''}
                          </span>
                          <span className="text-xs text-muted-foreground font-normal">
                            {conta.description}
                            {conta.expand?.customer_id ? ` • ${conta.expand.customer_id.name}` : ''}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {brl(Number(conta.amount) || 0)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-emerald-600">
                        {brl(aReceber)}
                      </TableCell>
                      <TableCell>{getStatusBadge(conta.status, vencido)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label={`Ações para ${conta.description}`}
                            >
                              Ações <MoreHorizontal className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() =>
                                setFormModal({ open: true, mode: 'edit', record: conta })
                              }
                            >
                              <Edit className="w-4 h-4 mr-2" /> Editar lançamento
                            </DropdownMenuItem>
                            {isRecebido && (
                              <DropdownMenuItem
                                onClick={() => setReceiveModal({ open: true, record: conta })}
                              >
                                <Wallet className="w-4 h-4 mr-2" /> Editar recebimento
                              </DropdownMenuItem>
                            )}
                            {!isRecebido && (
                              <DropdownMenuItem
                                onClick={() => setReceiveModal({ open: true, record: conta })}
                              >
                                <Check className="w-4 h-4 mr-2 text-emerald-600" /> Informar
                                recebimento
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => setReceiptRecord(conta)}>
                              <Receipt className="w-4 h-4 mr-2" /> Emitir recibo
                            </DropdownMenuItem>
                            {isRecebido && (
                              <DropdownMenuItem onClick={() => handleAction(conta.id, 'reabrir')}>
                                <RotateCcw className="w-4 h-4 mr-2" /> Voltar para em aberto
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => setDetailsRecord(conta)}>
                              <Eye className="w-4 h-4 mr-2" /> Ver detalhes do lançamento
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleEmitirNfse(conta)}
                              disabled={nfseCheckBusy}
                            >
                              <ScrollText className="w-4 h-4 mr-2 text-[#024756]" /> Emitir NFS-e
                            </DropdownMenuItem>
                            {!isRecebido && (
                              <DropdownMenuItem onClick={() => handleAction(conta.id, 'loss')}>
                                <AlertCircle className="w-4 h-4 mr-2 text-amber-600" /> Marcar como
                                perda
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleAction(conta.id, 'delete')}
                              className="text-rose-600"
                            >
                              <Trash className="w-4 h-4 mr-2" /> Excluir lançamento
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
              {!loading && filtrados.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                    Nenhum lançamento no período selecionado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ContaReceberFormSheet
        modal={formModal}
        onClose={() => setFormModal({ open: false, mode: 'create' })}
        onSuccess={() => {
          setFormModal({ open: false, mode: 'create' })
          loadData()
        }}
        toast={toast}
      />

      <ReceivableDetailsDialog
        record={detailsRecord}
        open={!!detailsRecord}
        onOpenChange={(o) => !o && setDetailsRecord(null)}
      />
      <ReceivableReceiptDialog
        record={receiptRecord}
        open={!!receiptRecord}
        onOpenChange={(o) => !o && setReceiptRecord(null)}
      />
      <ReceivableBatchDialog
        open={!!batchAction}
        onOpenChange={(o) => !o && setBatchAction(null)}
        action={batchAction}
        count={selectedCount}
        total={selectedTotal}
        busy={batchBusy}
        result={batchResult}
        onConfirm={executeBatch}
      />

      {/* Emissão de NFS-e vinculada ao título (fluxo venda -> cobrança -> NFS-e) */}
      <Dialog open={nfseOpen} onOpenChange={setNfseOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Emitir NFS-e para o título</DialogTitle>
          </DialogHeader>
          {nfseEmitter && nfseFrom && (
            <div className="max-h-[70vh] overflow-y-auto pr-2">
              <NfseForm
                emitter={nfseEmitter}
                fromReceivable={nfseFrom}
                onEmitted={() => {
                  setNfseOpen(false)
                  loadData()
                }}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bloqueio: título que já tem nota vinculada */}
      <Dialog open={!!nfseBlockMsg} onOpenChange={(o) => !o && setNfseBlockMsg('')}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>NFS-e já emitida para este título</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{nfseBlockMsg}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNfseBlockMsg('')}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={receiveModal.open} onOpenChange={(o) => !o && setReceiveModal({ open: false })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {receiveModal.record?.status === 'Recebido'
                ? 'Editar Recebimento'
                : 'Informar Recebimento'}
            </DialogTitle>
          </DialogHeader>
          {receiveModal.record?.status === 'Recebido' ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                const bank = fd.get('bank_account_id') as string
                const rdate = fd.get('receipt_date') as string
                try {
                  // Recebido -> Recebido: o hook só cria/exclui bank_transaction
                  // na MUDANÇA de status; aqui atualizamos dados da baixa e
                  // movemos a movimentação vinculada manualmente (mesma conta/
                  // data), preservando conciliação.
                  const rec = receiveModal.record
                  const oldBank = rec.bank_account_id
                  const oldDate = rec.receipt_date
                  await updateAccountReceivable(rec.id, {
                    bank_account_id: bank,
                    receipt_date: rdate ? rdate + ' 12:00:00.000Z' : undefined,
                  })
                  const linked = await pb
                    .collection('bank_transactions')
                    .getFullList({ filter: `receivable_id = '${rec.id}'` })
                  for (const bt of linked) {
                    if (!bt.ofx_id) {
                      await pb.collection('bank_transactions').update(bt.id, {
                        bank_account_id: bank || oldBank,
                        date: rdate ? rdate + ' 12:00:00.000Z' : oldDate,
                      })
                    }
                  }
                  toast({ title: 'Recebimento atualizado' })
                  setReceiveModal({ open: false })
                  loadData()
                } catch (err: any) {
                  toast({ title: 'Erro', description: err.message, variant: 'destructive' })
                }
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="rec-edit-date">Data de Recebimento</Label>
                <Input
                  id="rec-edit-date"
                  name="receipt_date"
                  type="date"
                  required
                  defaultValue={receiveModal.record.receipt_date?.split(' ')[0] ?? todayISO()}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rec-edit-conta">Conta Bancária / Caixa</Label>
                <Select
                  name="bank_account_id"
                  defaultValue={receiveModal.record.bank_account_id || undefined}
                >
                  <SelectTrigger id="rec-edit-conta">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                  Salvar recebimento
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <form onSubmit={handleReceiveSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rec-new-date">Data de Recebimento</Label>
                <Input
                  id="rec-new-date"
                  name="receipt_date"
                  type="date"
                  required
                  defaultValue={todayISO()}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rec-new-conta">Conta Bancária / Caixa</Label>
                <Select name="bank_account_id" required>
                  <SelectTrigger id="rec-new-conta">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name} (R$ {Number(a.current_balance ?? 0).toLocaleString('pt-BR')})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                  Confirmar Baixa
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
