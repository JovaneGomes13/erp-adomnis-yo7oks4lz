import { useState, useEffect } from 'react'
import { Download, FileText, Printer, XCircle, Search, AlertCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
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
import useFiscalStore, { cancelInvoice } from '@/stores/useFiscalStore'
import { useToast } from '@/hooks/use-toast'

export default function HistoricoNotas() {
  const { invoices } = useFiscalStore()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('Todos')

  useEffect(() => {
    if (useFiscalStore.getState) {
      useFiscalStore.setState({ invoices: [] })
    }
  }, [])

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.numero.includes(searchTerm) ||
      inv.clienteNome.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = typeFilter === 'Todos' || inv.type === typeFilter
    return matchesSearch && matchesType
  })

  const handleCancel = (id: string) => {
    cancelInvoice(id)
    toast({
      title: 'Nota Cancelada',
      description: 'O evento de cancelamento foi registrado.',
      className: 'bg-amber-50 border-amber-200',
    })
  }

  const handleDownload = (type: 'xml' | 'pdf') => {
    toast({
      title: 'Download Iniciado',
      description: `O arquivo ${type.toUpperCase()} está sendo baixado.`,
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
          Gestão de Notas Fiscais
        </h1>
        <p className="text-muted-foreground">
          Acompanhe o status das emissões, baixe XMLs ou realize cancelamentos.
        </p>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <div className="p-4 border-b border-[#e6e6e6] bg-[#fdfdfd] flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por número ou cliente..."
                className="pl-9 border-[#e6e6e6]"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="h-10 border border-[#e6e6e6] rounded-md px-3 text-sm bg-white min-w-[150px]"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="Todos">Todos os Tipos</option>
              <option value="NFe">NFe (Produto)</option>
              <option value="NFSe">NFSe (Serviço)</option>
            </select>
          </div>
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Cliente / Tomador</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status Sefaz/Pref.</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.map((nota) => (
                <TableRow key={nota.id}>
                  <TableCell className="font-mono font-medium text-[#024756]">
                    {nota.numero}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal border-[#e6e6e6] bg-white">
                      {nota.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">{nota.clienteNome}</TableCell>
                  <TableCell className="text-muted-foreground">{nota.data}</TableCell>
                  <TableCell className="text-right font-medium">
                    R$ {nota.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    {nota.status === 'Autorizada' && (
                      <Badge className="bg-emerald-500 hover:bg-emerald-600 font-normal">
                        Autorizada
                      </Badge>
                    )}
                    {nota.status === 'Cancelada' && (
                      <Badge variant="destructive" className="font-normal opacity-80">
                        Cancelada
                      </Badge>
                    )}
                    {nota.status === 'Erro' && (
                      <Tooltip>
                        <TooltipTrigger className="flex items-center gap-1 cursor-help">
                          <Badge className="bg-amber-500 hover:bg-amber-600 font-normal">
                            <AlertCircle className="w-3 h-3 mr-1" /> Rejeitada
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs bg-amber-50 text-amber-900 border-amber-200">
                          <p className="font-semibold text-sm mb-1">Motivo da Rejeição:</p>
                          <p className="text-xs">{nota.errorMsg}</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-[#024756]">
                          <FileText className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuLabel>Ações da Nota</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDownload('xml')}
                          disabled={nota.status === 'Erro'}
                        >
                          <Download className="mr-2 h-4 w-4" /> Baixar XML
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDownload('pdf')}
                          disabled={nota.status === 'Erro'}
                        >
                          <Printer className="mr-2 h-4 w-4" /> Imprimir{' '}
                          {nota.type === 'NFe' ? 'DANFE' : 'DANFSE'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          disabled={nota.status === 'Cancelada' || nota.status === 'Erro'}
                          onClick={() => handleCancel(nota.id)}
                        >
                          <XCircle className="mr-2 h-4 w-4" /> Cancelar Nota
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filteredInvoices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Nenhuma nota fiscal encontrada com os filtros atuais.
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
