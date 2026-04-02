import { useState, useEffect } from 'react'
import { CheckCircle2, Upload, Link as LinkIcon, Edit, Unlink, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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

  const [payables, setPayables] = useState<any[]>([])
  const [receivables, setReceivables] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])

  const loadData = async () => {
    try {
      const acc = await pb.collection('bank_accounts').getFullList()
      setAccounts(acc)

      const tx = await pb
        .collection('bank_transactions')
        .getFullList({
          sort: '-date',
          expand: 'bank_account_id,payable_id.supplier_id,receivable_id.customer_id',
        })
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
        await pb.collection('bank_transactions').create({
          user_id: user?.id,
          bank_account_id: selectedAccount,
          ...t,
        })
        imported++
      } catch (err) {
        console.error(err)
      }
    }
    toast({ title: 'Importação concluída', description: `${imported} transações OFX importadas.` })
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
      if (acc) {
        const diff = selectedTx.type === 'Entrada' ? selectedTx.amount : -selectedTx.amount
        await pb
          .collection('bank_accounts')
          .update(acc.id, { current_balance: acc.current_balance + diff })
      }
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
      if (acc) {
        const diff = selectedTx.type === 'Entrada' ? -selectedTx.amount : selectedTx.amount
        await pb
          .collection('bank_accounts')
          .update(acc.id, { current_balance: acc.current_balance + diff })
      }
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
      if (acc) {
        const diff = selectedTx.type === 'Entrada' ? selectedTx.amount : -selectedTx.amount
        await pb
          .collection('bank_accounts')
          .update(acc.id, { current_balance: acc.current_balance + diff })
      }
      toast({ title: 'Criado e Conciliado' })
      setSelectedTx(null)
      loadData()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const displayTxs = transactions.filter(
    (t) => selectedAccount === 'all' || t.bank_account_id === selectedAccount,
  )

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

      <div className="flex flex-1 gap-4 overflow-hidden">
        <Card className="w-1/3 flex flex-col border-[#e6e6e6]">
          <div className="p-3 border-b bg-slate-50 font-semibold text-sm">Extrato Bancário</div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-2">
              {displayTxs.map((tx) => {
                const isLinked = tx.payable_id || tx.receivable_id
                const isSelected = selectedTx?.id === tx.id
                return (
                  <div
                    key={tx.id}
                    onClick={() => setSelectedTx(tx)}
                    className={`p-3 rounded-md cursor-pointer border transition-colors ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-transparent hover:bg-slate-100'}`}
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
                    {isLinked ? (
                      <Badge
                        variant="outline"
                        className="mt-2 bg-emerald-50 text-emerald-700 border-emerald-200"
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Conciliado
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="mt-2 bg-slate-100 text-slate-500 border-slate-200"
                      >
                        Pendente
                      </Badge>
                    )}
                  </div>
                )
              })}
              {displayTxs.length === 0 && (
                <p className="text-sm text-center py-8 text-muted-foreground">
                  Nenhuma transação encontrada.
                </p>
              )}
            </div>
          </ScrollArea>
        </Card>

        <Card className="w-2/3 flex flex-col border-[#e6e6e6]">
          <div className="p-3 border-b bg-slate-50 font-semibold text-sm">Área de Conciliação</div>
          <div className="flex-1 overflow-y-auto p-6 bg-[#fdfdfd]">
            {!selectedTx ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                <LinkIcon className="w-12 h-12 mb-4 opacity-20" />
                <p>Selecione uma transação à esquerda para conciliar.</p>
              </div>
            ) : selectedTx.payable_id || selectedTx.receivable_id ? (
              <div className="space-y-6">
                <div className="border border-emerald-200 bg-emerald-50 p-6 rounded-lg text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                  <h3 className="text-lg font-bold text-emerald-800">Transação Conciliada</h3>
                  <p className="text-sm text-emerald-600 mt-1">
                    Este lançamento já possui um registro correspondente no sistema.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="border rounded-md p-4 bg-white">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">
                      Dados do Banco
                    </h4>
                    <p className="font-medium text-lg">{selectedTx.description}</p>
                    <p className="text-sm mt-1">
                      {new Date(selectedTx.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </p>
                    <p
                      className={`text-xl font-bold mt-2 ${selectedTx.type === 'Entrada' ? 'text-emerald-600' : 'text-rose-600'}`}
                    >
                      R$ {selectedTx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="border rounded-md p-4 bg-white">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">
                      Registro no Sistema
                    </h4>
                    <p className="font-medium text-lg">
                      {selectedTx.payable_id
                        ? selectedTx.expand?.payable_id?.description
                        : selectedTx.expand?.receivable_id?.description}
                    </p>
                    <p className="text-sm mt-1 text-slate-600">
                      Entidade:{' '}
                      {selectedTx.payable_id
                        ? selectedTx.expand?.payable_id?.expand?.supplier_id?.name || '-'
                        : selectedTx.expand?.receivable_id?.expand?.customer_id?.name || '-'}
                    </p>
                    <Button
                      variant="outline"
                      className="w-full mt-4 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                      onClick={handleUnlink}
                    >
                      <Unlink className="w-4 h-4 mr-2" /> Desvincular Lançamento
                    </Button>
                  </div>
                </div>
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

                <div className="border-t pt-6">
                  <h3 className="font-semibold mb-4">Escolha uma ação para esta transação:</h3>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="text-sm font-medium flex items-center">
                        <Search className="w-4 h-4 mr-2" /> Registros Compatíveis
                      </h4>
                      {(() => {
                        const amountDiffMargin = 0.1
                        const suggestions =
                          selectedTx.type === 'Saída'
                            ? payables.filter(
                                (p) =>
                                  Math.abs(p.amount - selectedTx.amount) <=
                                    amountDiffMargin * selectedTx.amount ||
                                  Math.abs(p.amount - selectedTx.amount) < 5,
                              )
                            : receivables.filter(
                                (r) =>
                                  Math.abs(r.amount - selectedTx.amount) <=
                                    amountDiffMargin * selectedTx.amount ||
                                  Math.abs(r.amount - selectedTx.amount) < 5,
                              )

                        if (suggestions.length === 0)
                          return (
                            <p className="text-sm text-muted-foreground bg-slate-50 p-4 rounded border border-dashed">
                              Nenhum registro pendente similar encontrado no sistema.
                            </p>
                          )

                        return suggestions.map((s) => {
                          const isExact = s.amount === selectedTx.amount
                          return (
                            <div
                              key={s.id}
                              className="border p-3 rounded-md hover:border-blue-300 transition-colors"
                            >
                              <p className="font-medium text-sm">{s.description}</p>
                              <div className="flex justify-between items-center mt-2">
                                <span className="text-xs text-muted-foreground">
                                  {s.expand?.supplier_id?.name ||
                                    s.expand?.customer_id?.name ||
                                    s.expand?.category_id?.name ||
                                    '-'}
                                </span>
                                <span className="font-semibold text-sm">
                                  R${' '}
                                  {s.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </span>
                              </div>
                              {!isExact && (
                                <p className="text-[10px] text-amber-600 mt-1">
                                  Diferença de Juros/Multa/Desconto: R${' '}
                                  {Math.abs(s.amount - selectedTx.amount).toLocaleString('pt-BR', {
                                    minimumFractionDigits: 2,
                                  })}
                                </p>
                              )}
                              <Button
                                size="sm"
                                className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white"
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
                          )
                        })
                      })()}
                    </div>

                    <div className="border-l pl-6 space-y-4">
                      <h4 className="text-sm font-medium flex items-center">
                        <Plus className="w-4 h-4 mr-2" /> Criar Novo Lançamento
                      </h4>
                      <form onSubmit={handleNewEntry} className="space-y-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Descrição</Label>
                          <Input
                            name="description"
                            required
                            defaultValue={selectedTx.description}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Categoria</Label>
                          <Select name="category_id">
                            <SelectTrigger className="h-8 text-xs">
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
                        {selectedTx.type === 'Saída' ? (
                          <div className="space-y-1">
                            <Label className="text-xs">Fornecedor</Label>
                            <Select name="supplier_id">
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder="Opcional" />
                              </SelectTrigger>
                              <SelectContent>
                                {suppliers.map((s) => (
                                  <SelectItem key={s.id} value={s.id}>
                                    {s.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <Label className="text-xs">Cliente</Label>
                            <Select name="customer_id">
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder="Opcional" />
                              </SelectTrigger>
                              <SelectContent>
                                {customers.map((c) => (
                                  <SelectItem key={c.id} value={c.id}>
                                    {c.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <Button
                          type="submit"
                          size="sm"
                          className="w-full bg-[#024756] hover:bg-[#024756]/90 mt-2"
                        >
                          Criar e Conciliar
                        </Button>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
