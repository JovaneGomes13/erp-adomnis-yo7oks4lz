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
import useFinancialStore, { addPayable } from '@/stores/useFinancialStore'
import { NovaContaPagarModal } from '@/components/financeiro/NovaContaPagarModal'

export default function ContasPagar() {
  const { toast } = useToast()
  const { payables } = useFinancialStore()
  const [searchTerm, setSearchTerm] = useState('')

  const handleSave = (data: any) => {
    addPayable(data)
    toast({
      title: 'Conta Registrada',
      description: 'A conta a pagar foi adicionada com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Pago':
        return (
          <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-transparent">
            Pago
          </Badge>
        )
      case 'Atrasado':
        return <Badge variant="destructive">Atrasado</Badge>
      default:
        return (
          <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-transparent">
            Pendente
          </Badge>
        )
    }
  }

  const filteredPayables = payables.filter(
    (p) =>
      p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.fornecedorName?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Contas a Pagar</h1>
          <p className="text-muted-foreground">
            Gerencie suas obrigações financeiras (Despesas/Saídas).
          </p>
        </div>

        <NovaContaPagarModal onSave={handleSave} />
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <div className="flex items-center gap-4 p-4 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <div className="relative flex-1 max-w-sm">
              <Input
                placeholder="Filtrar por descrição, fornecedor ou categoria..."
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
                <TableHead>Descrição</TableHead>
                <TableHead>Plano de Contas</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayables.map((conta) => (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{conta.description}</span>
                      {conta.fornecedorName && (
                        <span className="text-xs text-muted-foreground font-normal">
                          {conta.fornecedorName}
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
                  <TableCell className="text-right font-medium text-rose-600">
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
              {filteredPayables.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                    Nenhuma conta a pagar encontrada.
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
