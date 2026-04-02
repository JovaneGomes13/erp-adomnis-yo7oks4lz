import { useState, useEffect } from 'react'
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  Upload,
  FileUp,
  Link as LinkIcon,
  Plus,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const PLANO_DE_CONTAS = [
  'Despesas com Pessoal',
  'Impostos e Taxas',
  'Despesas Administrativas',
  'Despesas com Vendas',
  'Despesas Financeiras',
  'Custo da Mercadoria Vendida (CMV)',
  'Matéria Prima',
  'Consumo',
  'Outras Despesas',
  'Vendas',
  'Receitas Diversas',
]

export default function ConciliacaoBancaria() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [transactions, setTransactions] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState<string>('all')

  const [payables, setPayables] = useState<any[]>([])
  const [receivables, setReceivables] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])

  const loadData = async () => {
    try {
      const acc = await pb.collection('bank_accounts').getFullList({ sort: '-created' })
      setAccounts(acc)

      const tx = await pb.collection('bank_transactions').getFullList({
        filter: `payable_id = "" && receivable_id = ""`,
        sort: '-date',
        expand: 'bank_account_id',
      })
      setTransactions(tx)

      const p = await pb
        .collection('accounts_payable')
        .getFullList({ filter: `status = "Pendente"`, expand: 'supplier_id' })
      setPayables(p)

      const r = await pb
        .collection('accounts_receivable')
        .getFullList({ filter: `status = "Pendente"`, expand: 'customer_id' })
      setReceivables(r)

      const s = await pb.collection('suppliers').getFullList()
      setSuppliers(s)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('bank_transactions', loadData)
  useRealtime('accounts_payable', loadData)
  useRealtime('accounts_receivable', loadData)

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
        console.error('Ignored error, likely duplicate ofx_id', err)
      }
    }

    toast({
      title: 'Processado',
      description: `${imported} transações importadas com sucesso.`,
      className: 'bg-emerald-50',
    })
    loadData()
  }

  const handleConciliate = async (
    txId: string,
    systemRecordId: string,
    type: 'payable' | 'receivable',
  ) => {
    try {
      const tx = transactions.find((t) => t.id === txId)
      if (!tx) return

      if (type === 'payable') {
        await pb.collection('bank_transactions').update(txId, { payable_id: systemRecordId })
        await pb
          .collection('accounts_payable')
          .update(systemRecordId, { status: 'Pago', bank_account_id: tx.bank_account_id })
      } else {
        await pb.collection('bank_transactions').update(txId, { receivable_id: systemRecordId })
        await pb
          .collection('accounts_receivable')
          .update(systemRecordId, { status: 'Recebido', bank_account_id: tx.bank_account_id })
      }

      const acc = accounts.find((a) => a.id === tx.bank_account_id)
      if (acc) {
        const diff = tx.type === 'Entrada' ? tx.amount : -tx.amount
        await pb
          .collection('bank_accounts')
          .update(acc.id, { current_balance: acc.current_balance + diff })
      }

      toast({ title: 'Conciliado', description: 'Registro vinculado com sucesso.' })
      loadData()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const handleManualEntry = async (e: React.FormEvent, tx: any) => {
    e.preventDefault()
    const fd = new FormData(e.target as HTMLFormElement)

    try {
      if (tx.type === 'Saída') {
        const p = await pb.collection('accounts_payable').create({
          user_id: user?.id,
          supplier_id: fd.get('supplier_id') || null,
          bank_account_id: tx.bank_account_id,
          description: fd.get('description'),
          amount: tx.amount,
          due_date: tx.date,
          status: 'Pago',
          category: fd.get('category'),
        })
        await pb.collection('bank_transactions').update(tx.id, { payable_id: p.id })
      } else {
        const r = await pb.collection('accounts_receivable').create({
          user_id: user?.id,
          bank_account_id: tx.bank_account_id,
          description: fd.get('description'),
          amount: tx.amount,
          due_date: tx.date,
          status: 'Recebido',
        })
        await pb.collection('bank_transactions').update(tx.id, { receivable_id: r.id })
      }

      const acc = accounts.find((a) => a.id === tx.bank_account_id)
      if (acc) {
        const diff = tx.type === 'Entrada' ? tx.amount : -tx.amount
        await pb
          .collection('bank_accounts')
          .update(acc.id, { current_balance: acc.current_balance + diff })
      }

      toast({ title: 'Sucesso', description: 'Registro criado e conciliado.' })
      loadData()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleIgnore = async (txId: string) => {
    try {
      await pb.collection('bank_transactions').delete(txId)
      toast({ title: 'Ignorado', description: 'Transação removida.' })
      loadData()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const displayTxs =
    selectedAccount && selectedAccount !== 'all'
      ? transactions.filter((t) => t.bank_account_id === selectedAccount)
      : transactions

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Conciliação Bancária</h1>
          <p className="text-muted-foreground">
            Vincule os lançamentos do banco com os registros do sistema.
          </p>
        </div>
      </div>

      <Card className="border-[#e6e6e6] bg-[#fdfdfd]">
        <CardContent className="p-4 flex flex-col md:flex-row items-center gap-4">
          <Select value={selectedAccount} onValueChange={setSelectedAccount}>
            <SelectTrigger className="w-[300px]">
              <SelectValue placeholder="Selecione a conta bancária..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              {accounts.map((a) => {
                if (!a.id) return null
                return (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>

          <Button
            className="relative bg-[#024756] hover:bg-[#024756]/90 text-white ml-auto"
            disabled={!selectedAccount || selectedAccount === 'all'}
          >
            <Upload className="w-4 h-4 mr-2" /> Importar OFX
            <input
              type="file"
              accept=".ofx"
              onChange={handleUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={!selectedAccount || selectedAccount === 'all'}
            />
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h3 className="font-semibold text-lg text-slate-800">
          Conciliações pendentes <Badge variant="secondary">{displayTxs.length}</Badge>
        </h3>

        {displayTxs.map((tx) => {
          const amountDiffMargin = 0.05
          let suggestions: any[] = []
          if (tx.type === 'Saída') {
            suggestions = payables.filter((p) => Math.abs(p.amount - tx.amount) <= amountDiffMargin)
          } else {
            suggestions = receivables.filter(
              (r) => Math.abs(r.amount - tx.amount) <= amountDiffMargin,
            )
          }

          return (
            <div
              key={tx.id}
              className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-stretch border rounded-xl p-4 bg-white shadow-sm"
            >
              <div className="border border-blue-100 bg-blue-50/30 rounded-lg p-4 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-sm">
                      {new Date(tx.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </span>
                    <span
                      className={`font-bold ${tx.type === 'Entrada' ? 'text-emerald-600' : 'text-rose-600'}`}
                    >
                      {tx.type === 'Entrada' ? '+' : '-'} R${' '}
                      {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <p className="text-sm font-mono text-slate-600">{tx.description}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {tx.expand?.bank_account_id?.name}
                  </p>
                </div>
                <div className="mt-4 pt-4 border-t flex justify-between">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() => handleIgnore(tx.id)}
                  >
                    Ignorar
                  </Button>
                </div>
              </div>

              <div className="hidden lg:flex flex-col items-center justify-center px-4">
                <LinkIcon className="text-muted-foreground w-6 h-6 mb-2 opacity-50" />
              </div>

              <div className="border border-slate-200 rounded-lg p-4">
                <Tabs defaultValue={suggestions.length > 0 ? 'sugestoes' : 'manual'}>
                  <TabsList className="w-full grid grid-cols-2 mb-4">
                    <TabsTrigger value="sugestoes">Sugestões ({suggestions.length})</TabsTrigger>
                    <TabsTrigger value="manual">Integração Manual</TabsTrigger>
                  </TabsList>

                  <TabsContent value="sugestoes" className="space-y-3">
                    {suggestions.length > 0 ? (
                      suggestions.map((s) => (
                        <div
                          key={s.id}
                          className="border border-emerald-100 bg-emerald-50/50 p-3 rounded-md flex justify-between items-center"
                        >
                          <div>
                            <p className="text-sm font-medium">{s.description}</p>
                            <p className="text-xs text-muted-foreground">
                              {s.expand?.supplier_id?.name ||
                                s.expand?.customer_id?.name ||
                                s.category}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <span className="font-semibold text-sm">
                              R$ {s.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 h-7 text-xs"
                              onClick={() =>
                                handleConciliate(
                                  tx.id,
                                  s.id,
                                  tx.type === 'Saída' ? 'payable' : 'receivable',
                                )
                              }
                            >
                              Conciliar
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-center py-4 text-muted-foreground">
                        Nenhum registro compatível encontrado.
                      </p>
                    )}
                  </TabsContent>

                  <TabsContent value="manual">
                    <form onSubmit={(e) => handleManualEntry(e, tx)} className="space-y-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Descrição</Label>
                        <Input
                          name="description"
                          required
                          defaultValue={tx.description}
                          className="h-8 text-sm"
                        />
                      </div>
                      {tx.type === 'Saída' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Categoria</Label>
                            <Select name="category" required defaultValue="Outras Despesas">
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PLANO_DE_CONTAS.map((c) => {
                                  if (!c) return null
                                  return (
                                    <SelectItem key={c} value={c}>
                                      {c}
                                    </SelectItem>
                                  )
                                })}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Fornecedor (Opcional)</Label>
                            <Select name="supplier_id">
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder="Nenhum" />
                              </SelectTrigger>
                              <SelectContent>
                                {suppliers.map((s) => {
                                  if (!s.id) return null
                                  return (
                                    <SelectItem key={s.id} value={s.id}>
                                      {s.name}
                                    </SelectItem>
                                  )
                                })}
                              </SelectContent>
                            </Select>
                          </div>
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
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          )
        })}

        {displayTxs.length === 0 && (
          <Card className="bg-slate-50 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-4" />
              <p className="text-lg font-medium text-slate-700">Tudo conciliado!</p>
              <p className="text-muted-foreground">Não há transações pendentes de conciliação.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
