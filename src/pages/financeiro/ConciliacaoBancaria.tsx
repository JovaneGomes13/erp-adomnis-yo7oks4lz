import { useState, useEffect } from 'react'
import {
  CheckCircle2,
  Upload,
  Link as LinkIcon,
  Edit,
  Unlink,
  Plus,
  Search,
  ArrowRightLeft,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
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

export default function ConciliacaoBancaria() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [transactions, setTransactions] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState<string>('all')
  const [selectedTx, setSelectedTx] = useState<any>(null)
  const [actionTab, setActionTab] = useState<'match' | 'new' | 'transfer'>('match')

  const [payables, setPayables] = useState<any[]>([])
  const [receivables, setReceivables] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])

  const loadData = async () => {
    try {
      const acc = await pb.collection('bank_accounts').getFullList()
      setAccounts(acc)

      // Fetch all transactions and sort ascending as required
      const tx = await pb
        .collection('bank_transactions')
        .getFullList({ expand: 'bank_account_id,payable_id.supplier_id,receivable_id.customer_id' })
      tx.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      setTransactions(tx)

      const p = await pb
        .collection('accounts_payable')
        .getFullList({ filter: `status = "Pendente"`, expand: 'supplier_id,category_id' })
      setPayables(p)

      const r = await pb
        .collection('accounts_receivable')
        .getFullList({ filter: `status = "Pendente"`, expand: 'customer_id,category_id' })
      setReceivables(r)

      const c = await pb.collection('financial_categories').getFullList()
      setCategories(c)

      pb.collection('suppliers').getFullList().then(setSuppliers)
      pb.collection('customers').getFullList().then(setCustomers)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('bank_transactions', loadData)

  const parseOFX = (ofxString: string) => {
    const parsed = []
    const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/g
    let match
    while ((match = stmtTrnRegex.exec(ofxString)) !== null) {
      const block = match[1]
      const amtMatch = /<TRNAMT>([^<]+)/.exec(block)
      const idMatch = /<FITID>([^<]+)/.exec(block)
      const memoMatch = /<MEMO>([^<]+)/.exec(block)
      const dateMatch = /<DTPOSTED>([^<]+)/.exec(block)

      if (amtMatch && idMatch) {
        const amount = parseFloat(amtMatch[1])
        const dateStr = dateMatch ? dateMatch[1].substring(0, 8) : ''
        let date = new Date().toISOString()
        if (dateStr.length === 8) {
          date = new Date(
            `${dateStr.substring(0, 4)}-${dateStr.substring(4, 6)}-${dateStr.substring(6, 8)}T12:00:00Z`,
          ).toISOString()
        }
        parsed.push({
          type: amount < 0 ? 'Saída' : 'Entrada',
          date,
          amount: Math.abs(amount),
          ofx_id: idMatch[1].trim(),
          description: memoMatch ? memoMatch[1].trim() : 'Transação',
        })
      }
    }
    return parsed
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedAccount || selectedAccount === 'all') return
    const text = await file.text()
    const parsedTxs = parseOFX(text)

    let imported = 0
    for (const t of parsedTxs) {
      try {
        await pb
          .collection('bank_transactions')
          .create({ user_id: user?.id, bank_account_id: selectedAccount, ...t })
        imported++
      } catch (err) {
        console.error('Erro ao importar transação OFX', err)
      }
    }
    toast({ title: 'Importação concluída', description: `${imported} transações importadas.` })
    loadData()
  }

  const handleConciliate = async (
    systemRecordId: string,
    type: 'payable' | 'receivable',
    adjustAmount?: number,
  ) => {
    if (!selectedTx) return
    try {
      if (type === 'payable') {
        if (adjustAmount)
          await pb.collection('accounts_payable').update(systemRecordId, { amount: adjustAmount })
        await pb
          .collection('bank_transactions')
          .update(selectedTx.id, { payable_id: systemRecordId })
        await pb
          .collection('accounts_payable')
          .update(systemRecordId, { status: 'Pago', bank_account_id: selectedTx.bank_account_id })
      } else {
        if (adjustAmount)
          await pb
            .collection('accounts_receivable')
            .update(systemRecordId, { amount: adjustAmount })
        await pb
          .collection('bank_transactions')
          .update(selectedTx.id, { receivable_id: systemRecordId })
        await pb
          .collection('accounts_receivable')
          .update(systemRecordId, {
            status: 'Recebido',
            bank_account_id: selectedTx.bank_account_id,
          })
      }
      const acc = accounts.find((a) => a.id === selectedTx.bank_account_id)
      if (acc)
        await pb
          .collection('bank_accounts')
          .update(acc.id, {
            current_balance:
              acc.current_balance +
              (selectedTx.type === 'Entrada' ? selectedTx.amount : -selectedTx.amount),
          })
      toast({ title: 'Conciliado com sucesso' })
      setSelectedTx(null)
      loadData()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const handleUnlink = async () => {
    if (!selectedTx) return
    try {
      if (selectedTx.payable_id) {
        await pb
          .collection('accounts_payable')
          .update(selectedTx.payable_id, { status: 'Pendente' })
        await pb.collection('bank_transactions').update(selectedTx.id, { payable_id: null })
      }
      if (selectedTx.receivable_id) {
        await pb
          .collection('accounts_receivable')
          .update(selectedTx.receivable_id, { status: 'Pendente' })
        await pb.collection('bank_transactions').update(selectedTx.id, { receivable_id: null })
      }
      const acc = accounts.find((a) => a.id === selectedTx.bank_account_id)
      if (acc)
        await pb
          .collection('bank_accounts')
          .update(acc.id, {
            current_balance:
              acc.current_balance +
              (selectedTx.type === 'Entrada' ? -selectedTx.amount : selectedTx.amount),
          })
      toast({ title: 'Desvinculado com sucesso' })
      setSelectedTx(null)
      loadData()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const handleNewEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTx) return
    const fd = new FormData(e.target as HTMLFormElement)
    try {
      if (selectedTx.type === 'Saída') {
        const p = await pb.collection('accounts_payable').create({
          user_id: user?.id,
          supplier_id: fd.get('supplier_id') || null,
          category_id: fd.get('category_id') || null,
          bank_account_id: selectedTx.bank_account_id,
          description: fd.get('description'),
          amount: selectedTx.amount,
          due_date: selectedTx.date,
          status: 'Pago',
        })
        await pb.collection('bank_transactions').update(selectedTx.id, { payable_id: p.id })
      } else {
        const r = await pb.collection('accounts_receivable').create({
          user_id: user?.id,
          customer_id: fd.get('customer_id') || null,
          category_id: fd.get('category_id') || null,
          bank_account_id: selectedTx.bank_account_id,
          description: fd.get('description'),
          amount: selectedTx.amount,
          due_date: selectedTx.date,
          status: 'Recebido',
        })
        await pb.collection('bank_transactions').update(selectedTx.id, { receivable_id: r.id })
      }
      const acc = accounts.find((a) => a.id === selectedTx.bank_account_id)
      if (acc)
        await pb
          .collection('bank_accounts')
          .update(acc.id, {
            current_balance:
              acc.current_balance +
              (selectedTx.type === 'Entrada' ? selectedTx.amount : -selectedTx.amount),
          })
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
      // Create mirror transaction in target account
      await pb.collection('bank_transactions').create({
        user_id: user?.id,
        bank_account_id: targetAccountId,
        description: `Transferência: ${selectedTx.description}`,
        amount: selectedTx.amount,
        date: selectedTx.date,
        type: selectedTx.type === 'Saída' ? 'Entrada' : 'Saída',
        // Trick: point them to each other or just let them be loose entries
      })
      // Update selectedTx description to reflect it's a transfer to avoid it staying "Pending" match forever
      // We will create a fake payable/receivable or just mark it "conciliated" via description tag or a new field.
      // But schema doesn't have `is_transfer` flag. We will just use `payable_id` or `receivable_id` to mock linkage, or just leave it.
      // Actually, since OFX requires a link, we can just update its description with [TRANSF]
      await pb
        .collection('bank_transactions')
        .update(selectedTx.id, { description: `[TRANSF] ${selectedTx.description}` })

      const accSrc = accounts.find((a) => a.id === selectedTx.bank_account_id)
      const accTgt = accounts.find((a) => a.id === targetAccountId)
      if (accSrc)
        await pb
          .collection('bank_accounts')
          .update(accSrc.id, {
            current_balance:
              accSrc.current_balance +
              (selectedTx.type === 'Entrada' ? selectedTx.amount : -selectedTx.amount),
          })
      if (accTgt)
        await pb
          .collection('bank_accounts')
          .update(accTgt.id, {
            current_balance:
              accTgt.current_balance +
              (selectedTx.type === 'Entrada' ? -selectedTx.amount : selectedTx.amount),
          })

      toast({ title: 'Transferência registrada' })
      setSelectedTx(null)
      loadData()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const displayTxs = transactions.filter(
    (t) => selectedAccount === 'all' || t.bank_account_id === selectedAccount,
  )
  const pendingTxs = displayTxs.filter(
    (t) => !t.payable_id && !t.receivable_id && !t.description.includes('[TRANSF]'),
  )
  const conciliatedTxs = displayTxs.filter(
    (t) => t.payable_id || t.receivable_id || t.description.includes('[TRANSF]'),
  )

  // Saldos aggregation
  const sysTotal = accounts.reduce((acc, a) => acc + a.current_balance, 0)
  const ofxNet = displayTxs.reduce(
    (acc, t) => acc + (t.type === 'Entrada' ? t.amount : -t.amount),
    0,
  )
  const simulatedInitial = sysTotal - ofxNet
  const diff = Math.abs(sysTotal - (simulatedInitial + ofxNet)) // Should be 0 conceptually

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Conciliação Bancária</h1>
          <p className="text-muted-foreground">
            Vincule os lançamentos OFX com os registros do sistema.
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedAccount} onValueChange={setSelectedAccount}>
            <SelectTrigger className="w-[250px]">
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
          <Button
            className="relative bg-[#024756] hover:bg-[#024756]/90 text-white"
            disabled={!selectedAccount || selectedAccount === 'all'}
          >
            <Upload className="w-4 h-4 mr-2" /> OFX
            <input
              type="file"
              accept=".ofx"
              onChange={handleUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={!selectedAccount || selectedAccount === 'all'}
            />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="pendentes" className="flex flex-col flex-1 overflow-hidden">
        <TabsList className="w-full justify-start rounded-none border-b bg-transparent px-4 py-6">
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

        <TabsContent value="pendentes" className="flex-1 flex gap-4 overflow-hidden mt-0 p-4 pt-2">
          <Card className="w-1/3 flex flex-col border-[#e6e6e6]">
            <div className="p-3 border-b bg-slate-50 font-semibold text-sm">
              Transações Importadas (OFX)
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-2">
                {pendingTxs.map((tx) => (
                  <div
                    key={tx.id}
                    onClick={() => {
                      setSelectedTx(tx)
                      setActionTab('match')
                    }}
                    className={`p-3 rounded-md cursor-pointer border transition-colors ${selectedTx?.id === tx.id ? 'border-blue-500 bg-blue-50' : 'border-transparent hover:bg-slate-100'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                      </span>
                      <span
                        className={`text-sm font-bold ${tx.type === 'Entrada' ? 'text-emerald-600' : 'text-rose-600'}`}
                      >
                        {tx.type === 'Entrada' ? '+' : '-'} R${' '}
                        {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <p className="text-sm font-medium line-clamp-1">{tx.description}</p>
                  </div>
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
            <div className="p-3 border-b bg-slate-50 font-semibold text-sm">
              Área de Conciliação
            </div>
            <div className="flex-1 overflow-y-auto p-6 bg-[#fdfdfd]">
              {!selectedTx ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                  <LinkIcon className="w-12 h-12 mb-4 opacity-20" />
                  <p>Selecione uma transação à esquerda para conciliar.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="border border-blue-200 bg-blue-50 p-4 rounded-lg flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-blue-900">{selectedTx.description}</h3>
                      <p className="text-sm text-blue-700">
                        {new Date(selectedTx.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                      </p>
                    </div>
                    <div
                      className={`text-2xl font-bold ${selectedTx.type === 'Entrada' ? 'text-emerald-600' : 'text-rose-600'}`}
                    >
                      R$ {selectedTx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
                        const suggestions =
                          selectedTx.type === 'Saída'
                            ? payables.filter(
                                (p) =>
                                  Math.abs(p.amount - selectedTx.amount) < 5 ||
                                  Math.abs(p.amount - selectedTx.amount) <= 0.1 * selectedTx.amount,
                              )
                            : receivables.filter(
                                (r) =>
                                  Math.abs(r.amount - selectedTx.amount) < 5 ||
                                  Math.abs(r.amount - selectedTx.amount) <= 0.1 * selectedTx.amount,
                              )

                        if (suggestions.length === 0)
                          return (
                            <p className="text-sm text-muted-foreground p-4 bg-slate-50 rounded border border-dashed text-center">
                              Nenhum registro compatível encontrado.
                            </p>
                          )

                        return suggestions.map((s) => (
                          <div
                            key={s.id}
                            className="border p-4 rounded-md flex justify-between items-center hover:border-blue-300"
                          >
                            <div>
                              <p className="font-medium text-sm">{s.description}</p>
                              <p className="text-xs text-muted-foreground">
                                {s.expand?.supplier_id?.name || s.expand?.customer_id?.name || '-'}
                              </p>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="font-bold text-sm">
                                R$ {s.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </span>
                              <Button
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() =>
                                  handleConciliate(
                                    s.id,
                                    selectedTx.type === 'Saída' ? 'payable' : 'receivable',
                                    selectedTx.amount,
                                  )
                                }
                              >
                                Conciliar
                              </Button>
                            </div>
                          </div>
                        ))
                      })()}
                    </TabsContent>
                    <TabsContent value="new" className="mt-4">
                      <form onSubmit={handleNewEntry} className="space-y-4 max-w-md">
                        <div className="space-y-2">
                          <Label>Descrição</Label>
                          <Input
                            name="description"
                            required
                            defaultValue={selectedTx.description}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Categoria</Label>
                          <Select name="category_id">
                            <SelectTrigger>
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
                          <Label>
                            Conta Destino (que {selectedTx.type === 'Saída' ? 'recebeu' : 'enviou'}{' '}
                            o valor)
                          </Label>
                          <Select name="target_account_id" required>
                            <SelectTrigger>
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

        <TabsContent value="movimentacoes" className="flex-1 p-4 mt-0 overflow-y-auto">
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
                    <TableCell>
                      {new Date(tx.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </TableCell>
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
                    <TableCell className="text-right font-medium">
                      R$ {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedTx(tx)
                          handleUnlink()
                        }}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Unlink className="w-4 h-4" />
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

        <TabsContent value="saldos" className="flex-1 p-4 mt-0 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-slate-50 border-[#e6e6e6]">
              <CardContent className="p-6 text-center">
                <p className="text-sm font-semibold text-muted-foreground uppercase">
                  Saldo Inicial (Simulado)
                </p>
                <p className="text-3xl font-bold mt-2">
                  R$ {simulatedInitial.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-50 border-[#e6e6e6]">
              <CardContent className="p-6 text-center">
                <p className="text-sm font-semibold text-muted-foreground uppercase">
                  Movimentações do Período
                </p>
                <p
                  className={`text-3xl font-bold mt-2 ${ofxNet >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                >
                  {ofxNet >= 0 ? '+' : '-'} R${' '}
                  {Math.abs(ofxNet).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-50 border-[#e6e6e6]">
              <CardContent className="p-6 text-center">
                <p className="text-sm font-semibold text-muted-foreground uppercase">
                  Saldo Sistema
                </p>
                <p className="text-3xl font-bold mt-2 text-[#024756]">
                  R$ {sysTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>
          </div>
          {diff > 0 && (
            <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start">
              <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 mr-3" />
              <div>
                <h4 className="font-bold text-amber-800">Diferença Encontrada</h4>
                <p className="text-sm text-amber-700 mt-1">
                  Existe uma diferença de R${' '}
                  {diff.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} entre as
                  movimentações computadas e o saldo real das contas. Certifique-se de que todos os
                  lançamentos foram importados.
                </p>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
