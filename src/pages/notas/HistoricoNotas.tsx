import { Download, FileText, Printer, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const MOCK_NOTAS = [
  {
    numero: '000145',
    tipo: 'NFe',
    cliente: 'Comércio Varejista Ltda',
    data: '12/03/2026',
    valor: 12500.0,
    status: 'Autorizada',
  },
  {
    numero: '000892',
    tipo: 'NFSe',
    cliente: 'Tech Solutions S/A',
    data: '10/03/2026',
    valor: 4500.0,
    status: 'Autorizada',
  },
  {
    numero: '000144',
    tipo: 'NFe',
    cliente: 'Indústria ABC',
    data: '08/03/2026',
    valor: 3200.5,
    status: 'Cancelada',
  },
]

export default function HistoricoNotas() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Histórico de Notas Fiscais</h1>
        <p className="text-muted-foreground">
          Consulte, baixe XMLs ou cancele documentos emitidos.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b flex gap-4">
            <Input placeholder="Buscar por número, cliente ou CNPJ..." className="max-w-md" />
            <select className="border border-input rounded-md px-3 text-sm bg-background">
              <option>Todos os Tipos</option>
              <option>NFe (Produto)</option>
              <option>NFSe (Serviço)</option>
            </select>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Cliente / Tomador</TableHead>
                <TableHead>Emissão</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_NOTAS.map((nota, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono">{nota.numero}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{nota.tipo}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{nota.cliente}</TableCell>
                  <TableCell>{nota.data}</TableCell>
                  <TableCell className="text-right font-medium">
                    R$ {nota.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    {nota.status === 'Autorizada' ? (
                      <Badge className="bg-emerald-500">Autorizada</Badge>
                    ) : (
                      <Badge variant="destructive">Cancelada</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <FileText className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Ações da Nota</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>
                          <Download className="mr-2 h-4 w-4" /> Baixar XML
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Printer className="mr-2 h-4 w-4" /> Imprimir DANFE
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          disabled={nota.status === 'Cancelada'}
                        >
                          <XCircle className="mr-2 h-4 w-4" /> Cancelar Nota
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
