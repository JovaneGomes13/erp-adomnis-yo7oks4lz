import { Download, FileText, Printer, Search } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const MOCK_NOTAS = [
  {
    numero: '001542',
    serie: '1',
    data: '18/03/2026 14:20',
    cliente: 'Consumidor Final',
    valor: 120.5,
    status: 'Autorizada',
  },
  {
    numero: '001541',
    serie: '1',
    data: '18/03/2026 13:10',
    cliente: 'Empresa Local LTDA',
    valor: 850.0,
    status: 'Autorizada',
  },
  {
    numero: '001540',
    serie: '1',
    data: '18/03/2026 11:45',
    cliente: 'Consumidor Final',
    valor: 45.9,
    status: 'Cancelada',
  },
]

export default function NotasFiscaisPDV() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Notas Fiscais (NFC-e)</h1>
        <p className="text-muted-foreground">Histórico de cupons fiscais emitidos no PDV.</p>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por número ou cliente..."
                className="pl-9 border-[#e6e6e6]"
              />
            </div>
            <select className="h-10 px-3 py-2 rounded-md border border-[#e6e6e6] bg-white text-sm">
              <option>Hoje</option>
              <option>Últimos 7 dias</option>
              <option>Este mês</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Número/Série</TableHead>
                <TableHead>Data Emissão</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_NOTAS.map((nota, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono font-medium text-[#024756]">
                    {nota.numero} / {nota.serie}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{nota.data}</TableCell>
                  <TableCell>{nota.cliente}</TableCell>
                  <TableCell className="text-right font-medium">
                    R$ {nota.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    {nota.status === 'Autorizada' ? (
                      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200">
                        Autorizada
                      </Badge>
                    ) : (
                      <Badge
                        variant="destructive"
                        className="bg-rose-100 text-rose-800 hover:bg-rose-100 border-rose-200"
                      >
                        Cancelada
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Baixar XML"
                      className="text-[#024756]"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Imprimir Cupom"
                      className="text-[#024756]"
                    >
                      <Printer className="h-4 w-4" />
                    </Button>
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
