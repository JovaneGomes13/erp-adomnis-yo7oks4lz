import { useState } from 'react'
import { Filter, MoreHorizontal } from 'lucide-react'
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
import useFinancialStore, { addReceivable } from '@/stores/useFinancialStore'
import { NovaContaReceberModal } from '@/components/financeiro/NovaContaReceberModal'

export default function ContasReceber() {
  const { toast } = useToast()
  const { receivables } = useFinancialStore()
  const [searchTerm, setSearchTerm] = useState('')

  const handleSave = (data: any) => {
    addReceivable(data)
    toast({
      title: 'Recebimento Registrado',
      description: 'O lançamento foi adicionado com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Recebido':
        return (
          <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-transparent">
            Recebido
          </Badge>
        )
      case 'Atrasado':
        return <Badge variant="destructive">Atrasado</Badge>
      default:
        return (
          <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-transparent">
            Aguardando
          </Badge>
        )
    }
  }

  const filteredReceivables = receivables.filter(
    (r) =>
      r.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.clienteName?.toLowerCase().includes(searchTerm.toLowerCase()),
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

        <NovaContaReceberModal onSave={handleSave} />
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <div className="flex items-center gap-4 p-4 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <div className="relative flex-1 max-w-sm">
              <Input
                placeholder="Buscar por cliente, origem ou categoria..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="border-[#e6e6e6]"
              />
            </div>
            <Button variant="outline" size="icon" className="border-[#e6e6e6]">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Origem / Cliente</TableHead>
                <TableHead>Plano de Contas</TableHead>
                <TableHead>Previsão</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReceivables.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{conta.description}</span>
                      {conta.clienteName && (
                        <span className="text-xs text-muted-foreground font-normal">
                          {conta.clienteName}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    <Badge variant="outline" className="font-normal border-[#e6e6e6] bg-slate-50">
                      {conta.accountId} - {conta.accountName}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(conta.dueDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                  </TableCell>
                  <TableCell className="text-right font-medium text-emerald-600">
                    R$ {conta.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>{getStatusBadge(conta.status)}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredReceivables.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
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
