import { ArrowDownCircle, ArrowUpCircle, Calendar } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const MOCK_MOVIMENTACAO = [
  {
    id: 1,
    data: '18/03/2026 08:30',
    tipo: 'Abertura',
    descricao: 'Abertura de Caixa (Operador: João)',
    valor: 150.0,
    natureza: 'entrada',
  },
  {
    id: 2,
    data: '18/03/2026 09:15',
    tipo: 'Venda',
    descricao: 'Venda #00124 (Dinheiro)',
    valor: 45.9,
    natureza: 'entrada',
  },
  {
    id: 3,
    data: '18/03/2026 11:00',
    tipo: 'Sangria',
    descricao: 'Retirada para pagamento fornecedor',
    valor: 50.0,
    natureza: 'saida',
  },
  {
    id: 4,
    data: '18/03/2026 14:20',
    tipo: 'Venda',
    descricao: 'Venda #00125 (PIX)',
    valor: 120.5,
    natureza: 'entrada',
  },
]

export default function Movimentacao() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Movimentação de Caixa
          </h1>
          <p className="text-muted-foreground">
            Acompanhe entradas, saídas, sangrias e suprimentos.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-[#024756] text-[#024756]">
            <Calendar className="mr-2 h-4 w-4" /> Hoje
          </Button>
          <Button className="bg-[#024756] text-white hover:bg-[#024756]/90">
            Nova Movimentação
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-[#e6e6e6]">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Saldo Inicial</p>
            <p className="text-2xl font-bold text-[#024756]">R$ 150,00</p>
          </CardContent>
        </Card>
        <Card className="border-[#e6e6e6]">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Entradas</p>
            <p className="text-2xl font-bold text-emerald-600">R$ 166,40</p>
          </CardContent>
        </Card>
        <Card className="border-[#e6e6e6]">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Saldo Atual</p>
            <p className="text-2xl font-bold text-[#024756]">R$ 266,40</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-[#fdfdfd]">
              <TableRow>
                <TableHead>Data / Hora</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_MOVIMENTACAO.map((mov) => (
                <TableRow key={mov.id}>
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {mov.data}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {mov.tipo}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">{mov.descricao}</TableCell>
                  <TableCell className="text-right flex justify-end items-center gap-2 font-medium">
                    {mov.natureza === 'entrada' ? (
                      <>
                        <ArrowUpCircle className="w-4 h-4 text-emerald-500" />
                        <span className="text-emerald-600">
                          R$ {mov.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </>
                    ) : (
                      <>
                        <ArrowDownCircle className="w-4 h-4 text-rose-500" />
                        <span className="text-rose-600">
                          - R$ {mov.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </>
                    )}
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
