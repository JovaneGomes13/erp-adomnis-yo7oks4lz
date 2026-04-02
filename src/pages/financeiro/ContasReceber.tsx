import { useState, useEffect } from 'react'
import { Filter, Check, Trash } from 'lucide-react'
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
import {
  getAccountsReceivable,
  updateAccountReceivable,
  deleteAccountReceivable,
} from '@/services/financial'
import { NovaContaReceberModal } from '@/components/financeiro/NovaContaReceberModal'
import { useRealtime } from '@/hooks/use-realtime'

export default function ContasReceber() {
  const { toast } = useToast()
  const [receivables, setReceivables] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')

  const loadData = async () => {
    try {
      const data = await getAccountsReceivable()
      setReceivables(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('accounts_receivable', loadData)

  const handleAction = async (id: string, action: 'receive' | 'delete') => {
    try {
      if (action === 'receive') {
        await updateAccountReceivable(id, { status: 'Recebido' })
        toast({
          title: 'Baixado',
          description: 'Conta marcada como recebida.',
          className: 'bg-emerald-50 border-emerald-200',
        })
      } else {
        await deleteAccountReceivable(id)
        toast({ title: 'Excluído', description: 'Registro removido com sucesso.' })
      }
    } catch (e) {
      console.error(e)
    }
  }

  const getStatusBadge = (status: string) => {
    if (status === 'Recebido')
      return (
        <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-transparent">
          Recebido
        </Badge>
      )
    if (status === 'Cancelado') return <Badge variant="secondary">Cancelado</Badge>
    return (
      <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-transparent">
        Pendente
      </Badge>
    )
  }

  const filtered = receivables.filter(
    (r) =>
      r.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.expand?.customer_id?.name?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas a Receber</h1>
          <p className="text-muted-foreground">
            Acompanhe as entradas previstas no caixa (Receitas/Entradas).
          </p>
        </div>
        <NovaContaReceberModal />
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <div className="flex items-center gap-4 p-4 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <div className="relative flex-1 max-w-sm">
              <Input
                placeholder="Buscar por descrição ou cliente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="border-[#e6e6e6]"
              />
            </div>
          </div>
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Descrição / Cliente</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{conta.description}</span>
                      <span className="text-xs text-muted-foreground font-normal">
                        {conta.expand?.category_id?.name}{' '}
                        {conta.expand?.customer_id ? `• ${conta.expand.customer_id.name}` : ''}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(conta.due_date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                  </TableCell>
                  <TableCell className="text-right font-medium text-emerald-600">
                    R$ {conta.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>{getStatusBadge(conta.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {conta.status === 'Pendente' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAction(conta.id, 'receive')}
                        >
                          <Check className="h-4 w-4 mr-1 text-emerald-600" /> Receber
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleAction(conta.id, 'delete')}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                    Nenhuma conta a receber encontrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
