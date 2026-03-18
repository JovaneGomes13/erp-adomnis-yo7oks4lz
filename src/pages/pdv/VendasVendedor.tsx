import { BarChart, Search } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

const MOCK_VENDAS = [
  { id: 1, nome: 'João Silva', qtd: 45, total: 4520.5, comissao: 226.02, status: 'Ativo' },
  { id: 2, nome: 'Maria Santos', qtd: 38, total: 3890.0, comissao: 194.5, status: 'Ativo' },
  { id: 3, nome: 'Pedro Costa', qtd: 12, total: 1150.0, comissao: 57.5, status: 'Férias' },
]

export default function VendasVendedor() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Vendas por Vendedor</h1>
          <p className="text-muted-foreground">
            Acompanhe o desempenho da equipe e comissões do período.
          </p>
        </div>
        <Button className="bg-[#024756] text-white hover:bg-[#024756]/90">
          <BarChart className="mr-2 h-4 w-4" /> Relatório Completo
        </Button>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar vendedor..." className="pl-9 border-[#e6e6e6]" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Vendedor</TableHead>
                <TableHead className="text-center">Qtd. Vendas</TableHead>
                <TableHead className="text-right">Total Vendido</TableHead>
                <TableHead className="text-right">Comissão Estimada</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_VENDAS.map((vendedor) => (
                <TableRow key={vendedor.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-[#e6e6e6] text-[#024756] text-xs font-semibold">
                          {vendedor.nome
                            .split(' ')
                            .map((n) => n[0])
                            .join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-[#024756]">{vendedor.nome}</p>
                        <p className="text-xs text-muted-foreground">{vendedor.status}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-medium">{vendedor.qtd}</TableCell>
                  <TableCell className="text-right font-semibold text-[#024756]">
                    R$ {vendedor.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-emerald-600 font-medium">
                    R$ {vendedor.comissao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
