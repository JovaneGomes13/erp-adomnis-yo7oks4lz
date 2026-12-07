import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Upload,
  Link as LinkIcon,
  Unlink,
  Loader2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { pb } from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany, getUserCompanyId } from '@/lib/company'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRealtime } from '@/hooks/use-realtime'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseOfx } from '@/lib/ofx-parser'
import { brl } from '@/lib/format'
import { round2 } from '@/services/daily-balances'
import { cn } from '@/lib/utils'
import { scoreCandidates, type SuggestionScore } from '@/services/conciliation'
import {
  PERIOD_PRESETS,
  presetRange,
  dayInRange,
  shiftRangeMonth,
  rangeLabel,
  titleDateOf,
  isAllTime,
  type PeriodPreset,
  type DateRange,
} from '@/services/period-filter'
import {
  ConciliateDifferenceDialog,
  type ConciliateDifferenceTarget,
} from '@/components/financeiro/ConciliateDifferenceDialog'
import {
  MonthNavigator,
  currentMonthValue,
  formatMonthLabel,
} from '@/components/financeiro/MonthNavigator'
import {
  buildDailyBalances,
  impliedOpeningBalance,
  impliedBankOpeningBalance,
  postMonthSystemOnlyNet,
  postMonthNet,
  summarizeDaily,
  type AccountBalanceAnchor,
} from '@/services/daily-balances'
import { ComparacaoSaldos } from '@/components/financeiro/ComparacaoSaldos'

/** "2026-01-05 12:00:00.000Z" → "05/01/2026" sem fuso; nunca lança. */
function safeDay(value: any): string {
  const day = String(value ?? '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '—'
  const [y, m, d] = day.split('-')
  return `${d}/${m}/${y}`
}

export default function ConciliacaoBancaria() {
  const { user } = useAuth()
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [transactions, setTransactions] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState<string>('all')
  const [selectedTx, setSelectedTx] = useState<any>(null)
  const [actionTab, setActionTab] = useState<'match' | 'new' | 'transfer'>('match')
  const [importing, setImporting] = useState(false)
  // Filtro por período dos títulos candidatos (aba "Compatíveis"), estilo Conta
  // Azul: atalhos + navegação ‹ › de mês. Default = Todo o período.
  const [titlePreset, setTitlePreset] = useState<PeriodPreset>('todo_periodo')
  const [titleRange, setTitleRange] = useState<DateRange>({ from: null, to: null })
  const [titleSearch, setTitleSearch] = useState('')
  // Seletor de período POR MÊS: filtra TODAS as abas da conciliação (pendentes,
  // movimentações conciliadas e comparação de saldos) para o mês escolhido.
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthValue())
  // Mês de REFERÊNCIA dos títulos candidatos (aba Compatíveis): posiciona a
  // janela da busca de lançamentos prováveis — navegar ‹ › muda a lista sem
  // digitar data. Ao selecionar uma movimentação, começa no mês dela.
  const [refMonth, setRefMonth] = useState<string>(currentMonthValue())
  const changeRefMonth = (next: string) => {
    setRefMonth(next)
    // O mês de referência passa a definir a janela: limpa o refinamento por
    // atalho para os dois controles não brigar (o atalho continua funcionando
    // e pode ser escolhido novamente a qualquer momento).
    setTitlePreset('todo_periodo')
    setTitleRange({ from: null, to: null })
  }

  const [payables, setPayables] = useState<any[]>([])
  const [receivables, setReceivables] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [adjustTarget, setAdjustTarget] = useState<ConciliateDifferenceTarget | null>(null)

  const loadData = async () => {
    try {
      const acc = await pb.collection('bank_accounts').getFullList({ filter: withCompanyFilter() })
      setAccounts(acc)
      // Com apenas uma conta cadastrada, seleciona automaticamente — o botão de
      // importar OFX exige conta definida (não "Todas as contas").
      setSelectedAccount((prev) => (prev === 'all' && acc.length === 1 ? acc[0].id : prev))

      const tx = await pb.collection('bank_transactions').getFullList({
        expand: 'bank_account_id,payable_id.supplier_id,receivable_id.customer_id',
        filter: withCompanyFilter(),
        sort: 'date',
      })
      setTransactions(tx)

      const p = await pb.collection('accounts_payable').getFullList({
        filter: withCompanyFilter(`status = "Pendente"`),
        expand: 'supplier_id,category_id',
      })
      setPayables(p)

      const r = await pb.collection('accounts_receivable').getFullList({
        filter: withCompanyFilter(`status = "Pendente"`),
        expand: 'customer_id,category_id',
      })
      setReceivables(r)

      const c = await pb.collection('financial_categories').getFullList({
        filter: strictCompanyFilter(),
      })
      setCategories(c)

      pb.collection('suppliers').getFullList({ filter: withCompanyFilter() }).then(setSuppliers)
      pb.collection('customers').getFullList({ filter: withCompanyFilter() }).then(setCustomers)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('bank_transactions', loadData)

  const canImport = !!selectedAccount && selectedAccount !== 'all' && !importing

  /** Motivo pelo qual o botão de importação está desabilitado (para tooltip/dica). */
  const importDisabledReason: string | null = importing
    ? 'Importação em andamento…'
    : !selectedAccount || selectedAccount === 'all'
      ? 'Selecione uma conta bancária para importar o extrato OFX'
      : null

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // FileList é "live": copiar o arquivo de forma síncrona antes de qualquer await
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!selectedAccount || selectedAccount === 'all') {
      toast({
        title: 'Selecione uma conta bancária',
        description: 'Escolha para qual conta o extrato OFX será importado.',
        variant: 'destructive',
      })
      return
    }

    setImporting(true)
    try {
      const text = await file.text()
      const statement = parseOfx(text)

      if (statement.transactions.length === 0) {
        toast({
          title: 'Nenhuma transação encontrada',
          description:
            'O arquivo não contém blocos STMTTRN válidos. Verifique se é um extrato OFX bancário.',
          variant: 'destructive',
        })
        return
      }

      // Dedupe: busca os ofx_id já gravados para esta conta (e em qualquer conta)
      // e reimporta apenas o que não existe — reimportar o mesmo arquivo não duplica.
      const importIds = statement.transactions.map((t) => t.ofxId)
      const existingIds = new Set<string>()
      for (let i = 0; i < importIds.length; i += 60) {
        const chunk = importIds.slice(i, i + 60)
        const chunkFilter = chunk
          .map((id) => `ofx_id = "${id.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`)
          .join(' || ')
        const existing = await pb.collection('bank_transactions').getFullList({
          filter: chunkFilter,
          fields: 'ofx_id',
        })
        for (const t of existing) existingIds.add(t.ofx_id)
      }

      const newTxs = statement.transactions.filter((t) => !existingIds.has(t.ofxId))
      let imported = 0
      for (const t of newTxs) {
        try {
          await pb.collection('bank_transactions').create(
            withCompany({
              user_id: user?.id,
              bank_account_id: selectedAccount,
              description: t.description,
              amount: t.amount,
              date: t.date,
              type: t.type,
              ofx_id: t.ofxId,
            }),
          )
          imported++
        } catch (err: any) {
          // Corrida/conflito com índice único de ofx_id: conta como já existente
          if (err?.status === 400) {
            console.warn('Transação OFX já existia (índice único):', t.ofxId)
          } else {
            console.error('Erro ao importar transação OFX', err)
          }
        }
      }

      toast({
        title: 'Importação concluída',
        description:
          newTxs.length === 0
            ? 'Todas as transações deste arquivo já haviam sido importadas.'
            : `${imported} transações importadas${statement.transactions.length - newTxs.length > 0 ? `, ${statement.transactions.length - newTxs.length} já existentes` : ''}.`,
      })

      // Âncora de saldo real: o OFX Nubank NÃO traz o rendimento/juros da conta
      // como transação — o saldo oficial do extrato (LEDGERBAL) fica acima da
      // soma das movimentações. Sem gravar essa âncora, a Comparação de Saldos
      // derivava TODO dia histórico 0,10–0,22 abaixo do extrato em PDF.
      // current_balance continua propriedade exclusiva do hook de saldo.
      if (statement.ledgerBalance != null) {
        try {
          const acc = accounts.find((a) => a.id === selectedAccount)
          const anchor = round2(Number(statement.ledgerBalance))
          const known = round2(Number(acc?.bank_statement_final_balance) || 0)
          if (acc && anchor > known) {
            await pb.collection('bank_accounts').update(acc.id, {
              bank_statement_final_balance: anchor,
            })
          }
        } catch (e: any) {
          console.warn('Não foi possível gravar a âncora de saldo do extrato:', e?.message)
        }
      }

      loadData()
    } catch (err: any) {
      console.error(err)
      toast({
        title: 'Erro ao ler o arquivo OFX',
        description: err?.message ?? 'Não foi possível processar o extrato.',
        variant: 'destructive',
      })
    } finally {
      setImporting(false)
    }
  }

  const handleSelectFileClick = () => {
    if (!canImport && importDisabledReason) {
      toast({ title: importDisabledReason, variant: 'destructive' })
      return
    }
    fileInputRef.current?.click()
  }

  // Conciliação direta (valor exato): vincula a movimentação ao título e baixa
  // o título pelo fluxo existente. O valor do título NUNCA é alterado — a
  // diferença passa pelo ConciliateDifferenceDialog (ajuste com categoria).
  const handleConciliate = async (systemRecordId: string, type: 'payable' | 'receivable') => {
    if (!selectedTx) return
    try {
      if (type === 'payable') {
        await pb
          .collection('bank_transactions')
          .update(selectedTx.id, { payable_id: systemRecordId })
        await pb
          .collection('accounts_payable')
          .update(systemRecordId, { status: 'Pago', bank_account_id: selectedTx.bank_account_id })
      } else {
        await pb
          .collection('bank_transactions')
          .update(selectedTx.id, { receivable_id: systemRecordId })
        await pb.collection('accounts_receivable').update(systemRecordId, {
          status: 'Recebido',
          bank_account_id: selectedTx.bank_account_id,
        })
      }
      // O saldo é atualizado automaticamente pelo hook on_bank_transaction_balance
      // no backend — único ponto de verdade para current_balance.
      toast({ title: 'Conciliado com sucesso' })
      setSelectedTx(null)
      loadData()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  // Desfaz a conciliação: título volta a Pendente e a movimentação volta para a
  // aba "Conciliações pendentes" (só limpa a relação — a movimentação OFX NUNCA
  // é excluída daqui; exclusão de bt de baixa é papel do hook on_title_settlement).
  const handleUnlink = async (tx?: any) => {
    const t = tx ?? selectedTx
    if (!t) return
    if (isTransfer(t)) {
      toast({
        title: 'Transferência não pode ser desfeita aqui',
        description: 'Exclua as duas movimentações espelhadas no Extrato de movimentações.',
        variant: 'destructive',
      })
      return
    }
    // ORDEM IMPORTA: primeiro limpa a relação na bank_transaction (a bt deixa de
    // estar vinculada — para o hook de reversão ela já não é "movimentação do
    // título"); SÓ DEPOIS marca o título Pendente. Se o título fosse marcado
    // Pendente antes, a reversão disparava a exclusão da bt no hook (defeito que
    // apagou a movimentação de R$ 922,33) e o update seguinte falhava com 404.
    // Cada etapa captura a própria falha para não interromper a sequência.
    const errors: string[] = []
    const fail = (step: string, e: any) => {
      const msg = e?.message ?? String(e)
      errors.push(`${step}: ${msg}`)
      console.error(`[handleUnlink] falha em ${step}`, e)
    }
    if (t.payable_id) {
      try {
        await pb.collection('bank_transactions').update(t.id, { payable_id: null })
      } catch (e: any) {
        fail('limpar relação na movimentação', e)
      }
      try {
        await pb.collection('accounts_payable').update(t.payable_id, { status: 'Pendente' })
      } catch (e: any) {
        fail('voltar conta a pagar para Pendente', e)
      }
    }
    if (t.receivable_id) {
      try {
        await pb.collection('bank_transactions').update(t.id, { receivable_id: null })
      } catch (e: any) {
        fail('limpar relação na movimentação', e)
      }
      try {
        await pb.collection('accounts_receivable').update(t.receivable_id, { status: 'Pendente' })
      } catch (e: any) {
        fail('voltar conta a receber para Pendente', e)
      }
    }
    // O saldo é atualizado automaticamente pelo hook on_bank_transaction_balance
    // no backend — único ponto de verdade para current_balance.
    if (errors.length > 0) {
      toast({
        title: 'Desfeita parcialmente',
        description: `Conciliação desfeita, mas houve falhas: ${errors.join(' | ')}`,
        variant: 'destructive',
      })
    } else {
      toast({ title: 'Conciliação desfeita' })
    }
    setSelectedTx(null)
    loadData()
  }

  const handleNewEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTx) return
    const fd = new FormData(e.target as HTMLFormElement)
    try {
      if (selectedTx.type === 'Saída') {
        const p = await pb.collection('accounts_payable').create(
          withCompany({
            user_id: user?.id,
            supplier_id: fd.get('supplier_id') || null,
            category_id: fd.get('category_id') || null,
            bank_account_id: selectedTx.bank_account_id,
            description: fd.get('description'),
            amount: selectedTx.amount,
            due_date: selectedTx.date,
            status: 'Pago',
          }),
        )
        await pb.collection('bank_transactions').update(selectedTx.id, { payable_id: p.id })
      } else {
        const r = await pb.collection('accounts_receivable').create(
          withCompany({
            user_id: user?.id,
            customer_id: fd.get('customer_id') || null,
            category_id: fd.get('category_id') || null,
            bank_account_id: selectedTx.bank_account_id,
            description: fd.get('description'),
            amount: selectedTx.amount,
            due_date: selectedTx.date,
            status: 'Recebido',
          }),
        )
        await pb.collection('bank_transactions').update(selectedTx.id, { receivable_id: r.id })
      }
      // O saldo é atualizado automaticamente pelo hook on_bank_transaction_balance
      // no backend — único ponto de verdade para current_balance.
      toast({ title: 'Criado e Conciliado' })
      setSelectedTx(null)
      loadData()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTx) return
    const fd = new FormData(e.target as HTMLFormElement)
    const targetAccountId = fd.get('target_account_id') as string
    try {
      const mirror = await pb.collection('bank_transactions').create(
        withCompany({
          user_id: user?.id,
          bank_account_id: targetAccountId,
          description: `Transferência: ${selectedTx.description}`,
          amount: selectedTx.amount,
          date: selectedTx.date,
          type: selectedTx.type === 'Saída' ? 'Entrada' : 'Saída',
          transfer_pair_id: selectedTx.id,
        }),
      )
      await pb.collection('bank_transactions').update(selectedTx.id, {
        transfer_pair_id: mirror.id,
      })

      toast({ title: 'Transferência registrada' })
      setSelectedTx(null)
      loadData()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const isTransfer = (t: any) => !!t.transfer_pair_id
  const [unlinkOpen, setUnlinkOpen] = useState(false)
  const [unlinkTx, setUnlinkTx] = useState<any>(null)
  // "2026-01-05 12:00:00.000Z" → "2026-01"; valor inválido não casa com nenhum
  // mês (linha invisível no filtro de mês, exibição segue segura via safeDay).
  const monthOfTx = (t: any) => String(t?.date ?? '').slice(0, 7)
  // FIX DE VOLUME (crash da conciliação com a empresa real): os derivados da
  // tela eram recalculados A CADA RENDER (cada tecla na busca, cada seleção de
  // linha) sobre TODAS as movimentações. Com milhares de lançamentos isso
  // congelava a tela e a derrubava no ErrorBoundary. useMemo devolve EXATAMENTE
  // os mesmos resultados — nenhum filtro ou lista muda de valor.
  const displayTxs = useMemo(
    () =>
      transactions.filter(
        (t) =>
          (selectedAccount === 'all' || t.bank_account_id === selectedAccount) &&
          monthOfTx(t) === selectedMonth,
      ),
    [transactions, selectedAccount, selectedMonth],
  )
  const pendingTxs = useMemo(
    () => displayTxs.filter((t) => !t.payable_id && !t.receivable_id && !isTransfer(t)),
    [displayTxs],
  )
  const conciliatedTxs = useMemo(
    () => displayTxs.filter((t) => t.payable_id || t.receivable_id || isTransfer(t)),
    [displayTxs],
  )

  // Comparação de saldos DIA A DIA (estilo Conta Azul): a série usa as
  // movimentações da CONTA selecionada (ou de todas) até o fim do mês, com
  // saldo de abertura implícito derivado do current_balance do hook de saldo.
  // Somente leitura — não cria, altera nem exclui movimentação.
  const accountTxs = useMemo(
    () =>
      selectedAccount === 'all'
        ? transactions
        : transactions.filter((t) => t.bank_account_id === selectedAccount),
    [transactions, selectedAccount],
  )
  // Saldo(is) atual(is) da(S) conta(s) em foco — com conta selecionada, NÃO somar
  // as outras contas, senão a abertura implícita sai errada.
  const balances = useMemo(
    () =>
      selectedAccount === 'all'
        ? accounts.map((a) => Number(a.current_balance) || 0)
        : accounts
            .filter((a) => a.id === selectedAccount)
            .map((a) => Number(a.current_balance) || 0),
    [accounts, selectedAccount],
  )
  // Âncora(s) de saldo real da(s) conta(s) em foco: o saldo oficial do extrato
  // (LEDGERBAL, gravado em bank_statement_final_balance na importação do OFX —
  // migração 0049). É ela que classifica o que o banco lançou e o OFX não traz
  // como transação (ex.: rendimento de R$ 0,10 em jan/2026). Contas sem âncora
  // gravada simplesmente não entram na lista — o cálculo segue como antes.
  const balanceAnchors: AccountBalanceAnchor[] = useMemo(
    () =>
      (selectedAccount === 'all' ? accounts : accounts.filter((a) => a.id === selectedAccount))
        .map((a) => ({
          accountId: String(a?.id ?? ''),
          anchor: {
            balance: Number(a?.bank_statement_final_balance) || 0,
            date: String(a?.updated ?? '').slice(0, 10),
          },
        }))
        .filter(
          (a) => !!a.accountId && a.anchor.balance > 0 && /^\d{4}-\d{2}-\d{2}$/.test(a.anchor.date),
        ),
    [accounts, selectedAccount],
  )

  const opening = useMemo(
    () => ({
      openingBalance: impliedOpeningBalance(accountTxs, balances),
      bankOpeningBalance: impliedBankOpeningBalance(accountTxs, balances),
    }),
    [accountTxs, balances],
  )

  const dailyRows = useMemo(
    () =>
      buildDailyBalances({
        transactions: accountTxs,
        month: selectedMonth,
        openingBalance: opening.openingBalance,
        bankOpeningBalance: opening.bankOpeningBalance,
        balanceAnchors,
      }),
    [accountTxs, selectedMonth, opening, balanceAnchors],
  )
  const dailySummary = useMemo(() => summarizeDaily(dailyRows), [dailyRows])
  // Origem da diferença do mês: movimentações pós-mês lançadas só no sistema
  // (sem ofx_id). Só tem efeito quando a conta está selecionada — com "Todas
  // as contas" o comparativo banco↔sistema não fecha por construção.
  const postMonthOrigin = useMemo(
    () => postMonthSystemOnlyNet(accountTxs, selectedMonth),
    [accountTxs, selectedMonth],
  )
  // Reconciliação do saldo ATUAL com o fechamento do mês: inclui TODAS as
  // movimentações pós-mês (OFX e só-sistema) — explica a diferença histórica
  // (ex.: jan/2026: saldo atual 1.216,67 = fechamento 1.484,24 − 267,57 de fev→nov).
  const postMonthAll = useMemo(
    () => postMonthNet(accountTxs, selectedMonth),
    [accountTxs, selectedMonth],
  )

  return (
    <div className="flex flex-col h-[calc(100dvh-80px)] space-y-2 -mt-1">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#024756]">Conciliação Bancária</h1>
          <p className="text-xs text-muted-foreground">
            Vincule os lançamentos OFX com os registros do sistema.
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedAccount} onValueChange={setSelectedAccount}>
            <SelectTrigger className="w-[250px]" aria-label="Conta bancária">
              <SelectValue placeholder="Conta bancária..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span
            className="inline-block"
            title={importDisabledReason ?? 'Selecione o extrato OFX (.ofx) para importar'}
          >
            <Button
              type="button"
              className={cn(
                'relative bg-[#024756] hover:bg-[#024756]/90 text-white',
                !canImport && 'cursor-not-allowed opacity-60',
              )}
              disabled={!canImport}
              aria-disabled={!canImport}
              aria-describedby="ofx-import-hint"
              onClick={handleSelectFileClick}
            >
              {importing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="w-4 h-4 mr-2" aria-hidden="true" />
              )}
              {importing ? 'Importando…' : 'Importar OFX'}
              <input
                ref={fileInputRef}
                type="file"
                accept=".ofx"
                onChange={handleUpload}
                className="hidden"
                aria-hidden="true"
                tabIndex={-1}
              />
            </Button>
          </span>
          <p id="ofx-import-hint" className="sr-only">
            {importDisabledReason ??
              'Com a conta bancária selecionada, clique para escolher o arquivo OFX do extrato.'}
          </p>
        </div>
      </div>
      {!canImport && (
        <p className="text-sm text-amber-700 -mt-2 shrink-0" role="status">
          {importDisabledReason}. Após selecionar a conta, o botão de importar OFX fica ativo.
        </p>
      )}

      {/* Seletor de mês com setas ‹ › — vale para TODAS as abas da conciliação. */}
      <div className="flex items-center gap-3 shrink-0">
        <MonthNavigator value={selectedMonth} onChange={setSelectedMonth} />
        <span className="text-xs text-muted-foreground">
          Exibindo apenas os lançamentos de {formatMonthLabel(selectedMonth)}
        </span>
      </div>

      <Tabs defaultValue="pendentes" className="flex flex-col flex-1 overflow-hidden">
        <TabsList className="w-full justify-start rounded-none border-b bg-transparent px-4 py-1.5 h-auto">
          <TabsTrigger
            value="pendentes"
            className="data-[state=active]:bg-[#024756] data-[state=active]:text-white"
          >
            Conciliações pendentes ({pendingTxs.length})
          </TabsTrigger>
          <TabsTrigger
            value="movimentacoes"
            className="data-[state=active]:bg-[#024756] data-[state=active]:text-white"
          >
            Movimentações
          </TabsTrigger>
          <TabsTrigger
            value="saldos"
            className="data-[state=active]:bg-[#024756] data-[state=active]:text-white"
          >
            Comparação de Saldos
          </TabsTrigger>
        </TabsList>

        {/* data-[state=inactive]:hidden garante que painéis inativos NÃO ocupem
            espaço: as classes flex/overflow sobrescrevem o atributo hidden do
            Radix, empilhando painéis e criando o vão em branco sob as abas. */}
        <TabsContent
          value="pendentes"
          className="flex-1 flex gap-3 overflow-hidden mt-0 px-4 pt-2 pb-4 data-[state=inactive]:hidden"
        >
          <Card className="w-1/3 flex flex-col border-[#e6e6e6]">
            <div className="px-2 py-1 border-b bg-slate-50 font-semibold text-sm">
              Transações Importadas (OFX)
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-2">
                {pendingTxs.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => {
                      setSelectedTx(tx)
                      setActionTab('match')
                      // Referência começa no mês da movimentação: as setas ‹ ›
                      // levam rápido ao período atrasado dos títulos.
                      setRefMonth(monthOfTx(tx) || currentMonthValue())
                    }}
                    className={`w-full text-left p-2 rounded-md cursor-pointer border transition-colors ${selectedTx?.id === tx.id ? 'border-[#024756] bg-[#024756]/5' : 'border-transparent hover:bg-slate-100'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs text-muted-foreground">{safeDay(tx.date)}</span>
                      <span
                        className={`text-sm font-bold ${tx.type === 'Entrada' ? 'text-emerald-600' : 'text-rose-600'}`}
                      >
                        {tx.type === 'Entrada' ? '+' : '-'} {brl(tx.amount)}
                      </span>
                    </div>
                    <p className="text-sm font-medium line-clamp-1">{tx.description}</p>
                  </button>
                ))}
                {pendingTxs.length === 0 && (
                  <p className="text-sm text-center py-8 text-muted-foreground">
                    Nenhuma pendência encontrada.
                  </p>
                )}
              </div>
            </ScrollArea>
          </Card>
          <Card className="w-2/3 flex flex-col border-[#e6e6e6]">
            <div className="px-2 py-1 border-b bg-slate-50 font-semibold text-sm">
              Área de Conciliação
            </div>
            <div className="flex-1 overflow-y-auto p-4 bg-[#fdfdfd]">
              {!selectedTx ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                  <LinkIcon className="w-12 h-12 mb-4 opacity-20" aria-hidden="true" />
                  <p>Selecione uma transação à esquerda para conciliar.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="border border-[#024756]/20 bg-[#024756]/5 p-4 rounded-lg flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-[#024756]">{selectedTx.description}</h3>
                      {/* Data de lançamento no extrato (OFX) em destaque — é a
                          data que o Conta Azul chama de "data de lançamento no
                          extrato" e que rege o critério de data das sugestões. */}
                      <p className="text-sm text-[#024756] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        Data de lançamento no extrato:{' '}
                        <span className="font-bold text-[#024756]">{safeDay(selectedTx.date)}</span>
                      </p>
                    </div>
                    <div
                      className={`text-2xl font-bold ${selectedTx.type === 'Entrada' ? 'text-emerald-600' : 'text-rose-600'}`}
                    >
                      {brl(selectedTx.amount)}
                    </div>
                  </div>
                  <Tabs value={actionTab} onValueChange={(v: any) => setActionTab(v)}>
                    <TabsList className="grid grid-cols-3">
                      <TabsTrigger value="match">Compatíveis</TabsTrigger>
                      <TabsTrigger value="new">Novo Lançamento</TabsTrigger>
                      <TabsTrigger value="transfer">Nova Transferência</TabsTrigger>
                    </TabsList>
                    <TabsContent value="match" className="mt-4 space-y-4">
                      {(() => {
                        const titles = selectedTx.type === 'Saída' ? payables : receivables
                        // Filtro por data (estilo Conta Azul): período do
                        // vencimento/recebimento + busca por texto.
                        const dateFiltered = titles.filter((t) => {
                          const day = titleDateOf(t)
                          // Mês de referência SEMPRE restringe (posiciona o
                          // período); o atalho "Período do vencimento" refinA
                          // dentro dele quando ativo.
                          if (day.slice(0, 7) !== refMonth) return false
                          if (titleRange.from || titleRange.to) {
                            if (!day || !dayInRange(day, titleRange)) return false
                          }
                          const q = titleSearch.trim().toLowerCase()
                          if (!q) return true
                          const party =
                            t.expand?.supplier_id?.name || t.expand?.customer_id?.name || ''
                          return `${t.description ?? ''} ${party}`.toLowerCase().includes(q)
                        })
                        const suggestions = scoreCandidates(dateFiltered, selectedTx)

                        return (
                          <>
                            {/* Seletor de período (estilo Conta Azul): atalhos +
                                navegação ‹ › de mês + busca por texto. */}
                            <div className="flex flex-wrap items-end gap-2 pb-1 border-b">
                              <div className="space-y-1">
                                <Label
                                  htmlFor="title-ref-month"
                                  className="text-xs text-muted-foreground"
                                >
                                  Mês de referência
                                </Label>
                                <MonthNavigator
                                  value={refMonth}
                                  onChange={changeRefMonth}
                                  ariaLabel="Mês de referência dos títulos"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label
                                  htmlFor="title-period-preset"
                                  className="text-xs text-muted-foreground"
                                >
                                  Período do vencimento
                                </Label>
                                <div className="flex items-center gap-1">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label="Mês anterior"
                                    onClick={() => setTitleRange((r) => shiftRangeMonth(r, -1))}
                                  >
                                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                                  </Button>
                                  <Select
                                    value={titlePreset}
                                    onValueChange={(v: PeriodPreset) => {
                                      setTitlePreset(v)
                                      setTitleRange(presetRange(v))
                                    }}
                                  >
                                    <SelectTrigger
                                      id="title-period-preset"
                                      className="h-8 w-[220px]"
                                    >
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {PERIOD_PRESETS.map((p) => (
                                        <SelectItem key={p.value} value={p.value}>
                                          {p.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label="Próximo mês"
                                    onClick={() => setTitleRange((r) => shiftRangeMonth(r, 1))}
                                  >
                                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                                  </Button>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <Label
                                  htmlFor="title-period-search"
                                  className="text-xs text-muted-foreground"
                                >
                                  Pesquisar no período selecionado
                                </Label>
                                <div className="relative">
                                  <Search
                                    className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                  <Input
                                    id="title-period-search"
                                    value={titleSearch}
                                    onChange={(e) => setTitleSearch(e.target.value)}
                                    placeholder="Cliente, descrição, categoria…"
                                    className="h-8 w-[220px] pl-8"
                                  />
                                </div>
                              </div>
                              <span
                                className="text-xs text-muted-foreground pb-1.5"
                                aria-live="polite"
                              >
                                Referência: {formatMonthLabel(refMonth)}
                                {!isAllTime(titleRange) && ` · Período: ${rangeLabel(titleRange)}`}
                              </span>
                            </div>
                            {suggestions.length === 0 && (
                              <p className="text-sm text-muted-foreground p-4 bg-slate-50 rounded border border-dashed text-center">
                                {dateFiltered.length < titles.length
                                  ? 'Nenhum registro compatível no período/pesquisa informados. Ajuste o filtro ou use "Novo Lançamento" para criar um título com o valor exato do banco.'
                                  : 'Nenhum registro compatível encontrado. Use "Novo Lançamento" para criar um título com o valor exato do banco.'}
                              </p>
                            )}
                            {suggestions.map((s: SuggestionScore) => {
                              const exact = s.reason === 'exata'
                              const sameDate = s.dateMatch === 'mesma_data'
                              const nearDate = s.dateMatch === 'proxima'
                              const diffLabel =
                                s.reason === 'exata'
                                  ? 'Valor exato'
                                  : `Diferença: ${brl(s.diff)} ${Number(s.title.amount) > Number(selectedTx.amount) ? '(título maior — desconto)' : '(título menor — acréscimo)'}`
                              return (
                                <div
                                  key={s.title.id}
                                  className={cn(
                                    'border p-4 rounded-md flex justify-between items-center hover:border-[#024756]/40',
                                    sameDate
                                      ? 'border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-200'
                                      : nearDate
                                        ? 'border-emerald-200 bg-emerald-50/30'
                                        : !exact
                                          ? 'border-amber-300 bg-amber-50/50'
                                          : '',
                                  )}
                                >
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className="font-medium text-sm">{s.title.description}</p>
                                      {sameDate && (
                                        <Badge className="text-[10px] border-emerald-500 text-emerald-800 bg-emerald-100">
                                          Mesma data
                                        </Badge>
                                      )}
                                      {nearDate && (
                                        <Badge
                                          variant="outline"
                                          className="text-[10px] border-emerald-300 text-emerald-700 bg-emerald-50"
                                        >
                                          Data próxima ({s.dateDiffDays}d)
                                        </Badge>
                                      )}
                                      {!exact && (
                                        <Badge
                                          variant="outline"
                                          className="text-[10px] border-amber-400 text-amber-700 bg-amber-100"
                                        >
                                          valor diferente
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                      {s.title.expand?.supplier_id?.name ||
                                        s.title.expand?.customer_id?.name ||
                                        '-'}
                                      {' · '}
                                      Venc./Receb.: {safeDay(titleDateOf(s.title))}
                                      {' · '}
                                      {diffLabel}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    <span className="font-bold text-sm">{brl(s.title.amount)}</span>
                                    {exact ? (
                                      <Button
                                        size="sm"
                                        className="bg-[#C4510A] hover:bg-[#a84408] text-white"
                                        onClick={() =>
                                          handleConciliate(
                                            s.title.id,
                                            selectedTx.type === 'Saída' ? 'payable' : 'receivable',
                                          )
                                        }
                                      >
                                        Conciliar
                                      </Button>
                                    ) : (
                                      <Button
                                        size="sm"
                                        className="bg-amber-600 hover:bg-amber-700 text-white"
                                        onClick={() =>
                                          setAdjustTarget({
                                            titleId: s.title.id,
                                            type:
                                              selectedTx.type === 'Saída'
                                                ? 'payable'
                                                : 'receivable',
                                            titleDescription: s.title.description,
                                            titleAmount: Number(s.title.amount),
                                            partyName:
                                              s.title.expand?.supplier_id?.name ||
                                              s.title.expand?.customer_id?.name,
                                          })
                                        }
                                      >
                                        Conciliar com diferença
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </>
                        )
                      })()}
                    </TabsContent>
                    <TabsContent value="new" className="mt-4">
                      <form onSubmit={handleNewEntry} className="space-y-4 max-w-md">
                        <div className="space-y-2">
                          <Label htmlFor="new-entry-description">Descrição</Label>
                          <Input
                            id="new-entry-description"
                            name="description"
                            required
                            defaultValue={selectedTx.description}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-entry-category">Categoria</Label>
                          <Select name="category_id">
                            <SelectTrigger id="new-entry-category">
                              <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                              {categories
                                .filter(
                                  (c) =>
                                    c.type ===
                                    (selectedTx.type === 'Saída' ? 'Despesa' : 'Receita'),
                                )
                                .map((c) => (
                                  <SelectItem key={c.id} value={c.id}>
                                    {c.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button type="submit" className="w-full bg-[#024756] hover:bg-[#024756]/90">
                          Criar e Conciliar
                        </Button>
                      </form>
                    </TabsContent>
                    <TabsContent value="transfer" className="mt-4">
                      <form onSubmit={handleTransfer} className="space-y-4 max-w-md">
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800 mb-4">
                          Será registrado um movimento na conta destino para balancear esta
                          transação.
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="transfer-target">
                            Conta Destino (que {selectedTx.type === 'Saída' ? 'recebeu' : 'enviou'}{' '}
                            o valor)
                          </Label>
                          <Select name="target_account_id" required>
                            <SelectTrigger id="transfer-target">
                              <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                              {accounts
                                .filter((a) => a.id !== selectedTx.bank_account_id)
                                .map((a) => (
                                  <SelectItem key={a.id} value={a.id}>
                                    {a.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button type="submit" className="w-full bg-[#024756] hover:bg-[#024756]/90">
                          Registrar Transferência
                        </Button>
                      </form>
                    </TabsContent>
                  </Tabs>
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent
          value="movimentacoes"
          className="flex-1 px-4 pt-2 pb-4 mt-0 overflow-y-auto data-[state=inactive]:hidden"
        >
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-center">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {conciliatedTxs.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell>{safeDay(tx.date)}</TableCell>
                    <TableCell>
                      <p className="font-medium">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">
                        Sistema:{' '}
                        {tx.expand?.payable_id?.description ||
                          tx.expand?.receivable_id?.description ||
                          'Transferência'}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          tx.type === 'Entrada'
                            ? 'text-emerald-600 bg-emerald-50'
                            : 'text-rose-600 bg-rose-50'
                        }
                      >
                        {tx.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">{brl(tx.amount)}</TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setUnlinkTx(tx)
                          setUnlinkOpen(true)
                        }}
                        className="text-rose-600 hover:bg-rose-50"
                        aria-label={`Desfazer conciliação da movimentação ${tx.description}`}
                      >
                        <Unlink className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {conciliatedTxs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Nenhuma movimentação conciliada.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent
          value="saldos"
          className="flex-1 px-4 pt-2 pb-4 mt-0 overflow-y-auto data-[state=inactive]:hidden"
        >
          <p className="sr-only">
            Colunas: Data, Saldo no sistema, Saldo no banco e Diferença — clique em uma data para
            ver o desmembramento do dia.
          </p>
          <div
            className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 px-3 py-1 text-xs font-medium text-muted-foreground border-b bg-white"
            aria-hidden="true"
          >
            <span>Data</span>
            <span className="w-32 text-right">Saldo no sistema</span>
            <span className="w-32 text-right">Saldo no banco</span>
            <span className="w-24 text-right">Diferença</span>
          </div>
          <ComparacaoSaldos
            rows={dailyRows}
            summary={dailySummary}
            postMonthOrigin={postMonthOrigin}
            postMonth={postMonthAll}
            singleAccount={selectedAccount !== 'all'}
            categories={categories}
            anchors={balanceAnchors}
          />
        </TabsContent>
      </Tabs>

      <ConciliateDifferenceDialog
        open={!!adjustTarget}
        onOpenChange={(o) => !o && setAdjustTarget(null)}
        target={adjustTarget}
        tx={selectedTx}
        categories={categories}
        onDone={loadData}
      />

      <AlertDialog open={unlinkOpen} onOpenChange={setUnlinkOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desfazer conciliação?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  A movimentação "{unlinkTx?.description}" ({unlinkTx ? brl(unlinkTx.amount) : ''})
                  volta para "Conciliações pendentes" e o título vinculado volta para Pendente.
                </p>
                <p>Saldo da conta e DRE são reavaliados automaticamente.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => {
                setUnlinkOpen(false)
                handleUnlink(unlinkTx)
              }}
            >
              Desfazer conciliação
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
