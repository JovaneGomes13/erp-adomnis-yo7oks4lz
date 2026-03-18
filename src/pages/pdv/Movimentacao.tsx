import { useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, Search, Filter } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { NovaMovimentacaoModal } from '@/components/pdv/NovaMovimentacaoModal'

const MOCK_MOVIMENTACAO = [
  {
    id: 1,
    date: '18/03/2026 08:30',
    desc: 'Abertura de Caixa (João)',
    cat: 'Abertura',
    method: '-',
    val: 150.0,
    type: 'in',
    status: 'Confirmado',
  },
  {
    id: 2,
    date: '18/03/2026 09:15',
    desc: 'Venda Balcão #00124',
    cat: 'Venda',
    method: 'Dinheiro',
    val: 45.9,
    type: 'in',
    status: 'Confirmado',
  },
  {
    id: 3,
    date: '18/03/2026 11:00',
    desc: 'Retirada pagamento água',
    cat: 'Sangria',
    method: 'Dinheiro',
    val: 50.0,
    type: 'out',
    status: 'Confirmado',
  },
  {
    id: 4,
    date: '18/03/2026 14:20',
    desc: 'Venda Balcão #00125',
    cat: 'Venda',
    method: 'PIX',
    val: 120.5,
    type: 'in',
    status: 'Pendente',
  },
  {
    id: 5,
    date: '18/03/2026 15:10',
    desc: 'Venda Cancelada #00126',
    cat: 'Venda',
    method: 'Cartão',
    val: 89.9,
    type: 'in',
    status: 'Cancelado',
  },
]

export default function Movimentacao() {
  const [movimentos, setMovimentos] = useState(MOCK_MOVIMENTACAO)
  const { toast } = useToast()

  const handleSaveMovimentacao = (novoMov: any) => {
    setMovimentos([novoMov, ...movimentos])
    toast({
      title: 'Movimentação Registrada',
      description: 'Registro adicionado ao fluxo do caixa com sucesso.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Confirmado':
        return (
          <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-transparent">
            Confirmado
          </Badge>
        )
      case 'Pendente':
        return (
          <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-transparent">
            Pendente
          </Badge>
        )
      case 'Cancelado':
        return <Badge variant="destructive">Cancelado</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Movimentação de Caixa
          </h1>
          <p className="text-muted-foreground">Acompanhe entradas e saídas do terminal PDV.</p>
        </div>
        <NovaMovimentacaoModal onSave={handleSaveMovimentacao} />
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por descrição..." className="pl-9 border-[#e6e6e6]" />
            </div>
            <div className="flex gap-2">
              <Select defaultValue="diario">
                <SelectTrigger className="w-[180px] border-[#e6e6e6]">
                  <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="Período" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="diario">Hoje</SelectItem>
                  <SelectItem value="semanal">Últimos 7 dias</SelectItem>
                  <SelectItem value="mensal">Este mês</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-[#fdfdfd]">
              <TableRow>
                <TableHead>Data / Hora</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movimentos.map((mov) => (
                <TableRow key={mov.id}>
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {mov.date}
                  </TableCell>
                  <TableCell className="font-medium">{mov.desc}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal border-[#e6e6e6]">
                      {mov.cat}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{mov.method}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-2 font-medium">
                      {mov.type === 'in' ? (
                        <>
                          <ArrowUpCircle className="w-4 h-4 text-emerald-500" />{' '}
                          <span
                            className={cn(
                              mov.status === 'Cancelado'
                                ? 'line-through text-muted-foreground'
                                : 'text-emerald-600',
                            )}
                          >
                            R$ {mov.val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      ) : (
                        <>
                          <ArrowDownCircle className="w-4 h-4 text-rose-500" />{' '}
                          <span className="text-rose-600">
                            - R$ {mov.val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(mov.status)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
