import { useState, useEffect } from 'react'
import { Plus, Search } from 'lucide-react'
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
import { Card, CardContent } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { getAccountsPayable } from '@/services/financial'
import { useRealtime } from '@/hooks/use-realtime'
import { ContasPagarSummary } from '@/components/financeiro/ContasPagarSummary'
import { ContasPagarRowActions } from '@/components/financeiro/ContasPagarRowActions'
import { ContasPagarActionModals } from '@/components/financeiro/ContasPagarActionModals'
import { ContaPagarFormSheet } from '@/components/financeiro/ContaPagarFormSheet'

export default function ContasPagar() {
  const { toast } = useToast()
  const [payables, setPayables] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [scheduledIds, setScheduledIds] = useState<Set<string>>(new Set())

  const [formModal, setFormModal] = useState<{
    open: boolean
    mode: 'create' | 'edit' | 'clone'
    record?: any
  }>({ open: false, mode: 'create' })
  const [actionModal, setActionModal] = useState<{
    type: 'pay' | 'details' | 'delete' | null
    record?: any
  }>({ type: null })

  const loadData = async () => {
    try {
      const data = await getAccountsPayable()
      setPayables(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('accounts_payable', loadData)

  const handleAction = async (action: string, record: any) => {
    if (action === 'edit' || action === 'clone') {
      setFormModal({ open: true, mode: action as any, record })
    } else if (action === 'schedule') {
      setScheduledIds((prev) => {
        const next = new Set(prev)
        next.add(record.id)
        return next
      })
      toast({ title: 'Agendado', description: 'Lançamento marcado como agendado visualmente.' })
    } else if (action === 'pay_ca') {
      toast({ title: 'Aviso', description: 'Integração bancária em breve.' })
    } else if (action === 'revert') {
      try {
        await pb.collection('accounts_payable').update(record.id, { status: 'Pendente' })

        const txs = await pb
          .collection('bank_transactions')
          .getFullList({ filter: `payable_id = "${record.id}"` })
        for (const tx of txs) {
          if (tx.bank_account_id) {
            const acc = await pb.collection('bank_accounts').getOne(tx.bank_account_id)
            await pb
              .collection('bank_accounts')
              .update(acc.id, { current_balance: acc.current_balance + tx.amount })
          }
          await pb.collection('bank_transactions').delete(tx.id)
        }

        toast({ title: 'Revertido', description: 'Lançamento voltou para em aberto.' })
        loadData()
      } catch (e: any) {
        toast({ title: 'Erro', description: e.message, variant: 'destructive' })
      }
    } else {
      setActionModal({ type: action as any, record })
    }
  }

  const filtered = payables.filter(
    (p) =>
      p.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.expand?.supplier_id?.name?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
  }

  const formatCurrency = (val: number) =>
    val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const getStatusBadge = (p: any) => {
    if (p.status === 'Pago')
      return (
        <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-transparent">
          Pago
        </Badge>
      )
    if (p.status === 'Cancelado') return <Badge variant="secondary">Cancelado</Badge>
    if (scheduledIds.has(p.id))
      return (
        <Badge className="bg-blue-500 hover:bg-blue-600 text-white border-transparent">
          Agendado
        </Badge>
      )
    return (
      <Badge className="bg-amber-100 hover:bg-amber-200 text-amber-800 border-transparent">
        Em Aberto
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas a pagar</h1>
          <p className="text-muted-foreground">Gerencie suas despesas e obrigações financeiras.</p>
        </div>
        <Button
          onClick={() => setFormModal({ open: true, mode: 'create' })}
          className="bg-rose-600 hover:bg-rose-700 text-white"
        >
          <Plus className="mr-2 h-4 w-4" /> Nova despesa
        </Button>
      </div>

      <ContasPagarSummary payables={filtered} />

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <div className="flex items-center gap-4 p-4 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar lançamento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 border-[#e6e6e6]"
              />
            </div>
          </div>
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Vencimento</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Resumo do lançamento</TableHead>
                <TableHead className="text-right">Total (R$)</TableHead>
                <TableHead className="text-right">A pagar (R$)</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="w-[80px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((conta) => (
                <TableRow key={conta.id} className={conta.status === 'Pago' ? 'opacity-80' : ''}>
                  <TableCell className="font-medium whitespace-nowrap">
                    {formatDate(conta.due_date)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {conta.status === 'Pago' ? formatDate(conta.updated) : '-'}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col max-w-[280px] sm:max-w-md truncate">
                      <span
                        className="font-medium text-slate-800 truncate"
                        title={conta.description}
                      >
                        {conta.description}
                      </span>
                      <span className="text-xs text-muted-foreground truncate">
                        {conta.expand?.category_id?.name || conta.category}{' '}
                        {conta.expand?.supplier_id ? `• ${conta.expand.supplier_id.name}` : ''}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(conta.amount)}
                  </TableCell>
                  <TableCell className="text-right font-medium text-rose-600">
                    {formatCurrency(conta.status === 'Pago' ? 0 : conta.amount)}
                  </TableCell>
                  <TableCell>{getStatusBadge(conta)}</TableCell>
                  <TableCell>
                    <ContasPagarRowActions record={conta} onAction={handleAction} />
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Nenhuma despesa encontrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ContaPagarFormSheet
        modal={formModal}
        onClose={() => setFormModal({ open: false, mode: 'create' })}
        onSuccess={() => {
          setFormModal({ open: false, mode: 'create' })
          loadData()
        }}
        toast={toast}
      />

      <ContasPagarActionModals
        modal={actionModal}
        onClose={() => setActionModal({ type: null })}
        onSuccess={() => {
          setActionModal({ type: null })
          loadData()
        }}
        toast={toast}
      />
    </div>
  )
}
