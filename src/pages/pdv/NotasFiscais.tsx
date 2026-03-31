import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Loader2, AlertCircle, Send, Receipt } from 'lucide-react'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { ConfiguracoesNfce } from '@/components/pdv/ConfiguracoesNfce'

export default function NotasFiscaisPDV() {
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [sales, setSales] = useState<any[]>([])
  const [transmitting, setTransmitting] = useState<Record<string, boolean>>({})

  const loadData = async () => {
    try {
      const data = await pb.collection('sales').getFullList({ sort: '-created' })
      setSales(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('sales', loadData)

  const handleTransmit = (saleId: string) => {
    setTransmitting((p) => ({ ...p, [saleId]: true }))
    toast({
      title: 'Gerando XML...',
      description: `Assinando nota da venda ${saleId.slice(0, 8)}.`,
    })

    setTimeout(() => {
      setTransmitting((p) => ({ ...p, [saleId]: false }))
      toast({
        title: 'NFC-e Autorizada!',
        description: `Nota emitida com sucesso na Sefaz. (Simulação)`,
        className: 'bg-emerald-50 border-emerald-200',
      })
    }, 1800)
  }

  const filtered = sales.filter((s) => s.id.includes(searchTerm))

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
          <Receipt className="w-6 h-6" /> Gestão de NFC-e
        </h1>
        <p className="text-muted-foreground">Emissão e gerenciamento de cupons fiscais do PDV.</p>
      </div>

      <Tabs defaultValue="emissoes" className="w-full">
        <TabsList className="mb-4 bg-muted/50 p-1">
          <TabsTrigger value="emissoes" className="data-[state=active]:bg-white">
            Emissões Pendentes
          </TabsTrigger>
          <TabsTrigger value="configuracoes" className="data-[state=active]:bg-white">
            Configurações NFC-e
          </TabsTrigger>
        </TabsList>

        <TabsContent value="emissoes">
          <Card className="border-[#e6e6e6]">
            <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por ID da Venda..."
                  className="pl-9 border-[#e6e6e6]"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead>Venda Ref.</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Valor Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-mono font-medium text-[#024756]">
                        {sale.id.slice(0, 8)}
                      </TableCell>
                      <TableCell>{new Date(sale.created).toLocaleString()}</TableCell>
                      <TableCell className="text-right font-semibold">
                        R$ {sale.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="font-normal text-amber-700 bg-amber-50"
                        >
                          Pendente
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => handleTransmit(sale.id)}
                          disabled={transmitting[sale.id]}
                          className="bg-[#024756] hover:bg-[#024756]/90 text-white min-w-[100px]"
                        >
                          {transmitting[sale.id] ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5 mr-1.5" /> Emitir
                            </>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filtered.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <Receipt className="h-12 w-12 text-muted-foreground opacity-50" />
                          <div className="space-y-1">
                            <p className="text-lg font-medium text-foreground">
                              Nenhuma venda pendente de nota.
                            </p>
                          </div>
                          <Button
                            asChild
                            className="mt-4 bg-[#024756] text-white hover:bg-[#024756]/90"
                          >
                            <Link to="/pdv">Ir para o PDV e realizar vendas</Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="configuracoes">
          <ConfiguracoesNfce />
        </TabsContent>
      </Tabs>
    </div>
  )
}
