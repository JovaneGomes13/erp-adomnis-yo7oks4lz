import { useState } from 'react'
import { Search, Loader2, Printer, AlertCircle, Send, RefreshCw, Receipt } from 'lucide-react'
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useToast } from '@/hooks/use-toast'
import useNfceStore, { updateNfceStatus, NfceNote } from '@/stores/useNfceStore'
import { ConfiguracoesNfce } from '@/components/pdv/ConfiguracoesNfce'
import { DanfeModal } from '@/components/pdv/DanfeModal'

export default function NotasFiscaisPDV() {
  const { notes, config } = useNfceStore()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [transmitting, setTransmitting] = useState<Record<string, boolean>>({})
  const [previewNote, setPreviewNote] = useState<NfceNote | null>(null)

  const handleTransmit = (note: NfceNote) => {
    if (!config.cnpj || !config.csc || !config.certificateName) {
      toast({
        title: 'Configuração Incompleta',
        description:
          'Acesse a aba de Configurações NFC-e e preencha os dados da empresa e certificado.',
        variant: 'destructive',
      })
      return
    }

    setTransmitting((p) => ({ ...p, [note.id]: true }))
    toast({
      title: 'Gerando XML...',
      description: `Assinando nota da venda ${note.saleId.slice(0, 8)}.`,
    })

    // Simulate Sefaz Transmission Delay
    setTimeout(() => {
      const success = Math.random() > 0.3 // 70% success rate
      if (success) {
        updateNfceStatus(note.id, {
          status: 'Autorizada',
          numero: String(Math.floor(Math.random() * 10000) + 1000).padStart(6, '0'),
          serie: '1',
          protocol: '1' + String(Math.floor(Math.random() * 100000000000000)),
        })
        toast({
          title: 'NFC-e Autorizada!',
          description: `Nota emitida com sucesso.`,
          className: 'bg-emerald-50 border-emerald-200',
        })
      } else {
        updateNfceStatus(note.id, {
          status: 'Rejeitada',
          errorMsg: 'Rejeição 539: Duplicidade de NFC-e com diferença na Chave de Acesso',
        })
        toast({
          title: 'NFC-e Rejeitada',
          description: 'Houve um erro na validação da SEFAZ.',
          variant: 'destructive',
        })
      }
      setTransmitting((p) => ({ ...p, [note.id]: false }))
    }, 1800)
  }

  const filteredNotes = notes.filter(
    (n) =>
      n.saleId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.cliente.toLowerCase().includes(searchTerm.toLowerCase()),
  )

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
            Emissões Pendentes e Histórico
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
                  placeholder="Buscar por ID da Venda ou Cliente..."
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
                    <TableHead>ID Venda / Data</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Status Fiscal</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredNotes.map((note) => (
                    <TableRow key={note.id}>
                      <TableCell className="font-medium text-[#024756]">
                        <div className="font-mono text-xs" title={note.saleId}>
                          {note.saleId.length > 15 ? note.saleId.slice(0, 15) + '...' : note.saleId}
                        </div>
                        <div className="text-xs text-muted-foreground font-normal">{note.date}</div>
                      </TableCell>
                      <TableCell>{note.cliente}</TableCell>
                      <TableCell className="text-right font-medium">
                        R$ {note.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        {note.status === 'Pendente' && (
                          <Badge
                            variant="secondary"
                            className="font-normal text-amber-700 bg-amber-50"
                          >
                            Pendente Emissão
                          </Badge>
                        )}
                        {note.status === 'Autorizada' && (
                          <Badge className="font-normal bg-emerald-500 hover:bg-emerald-600">
                            Autorizada
                          </Badge>
                        )}
                        {note.status === 'Rejeitada' && (
                          <Tooltip>
                            <TooltipTrigger className="flex items-center gap-1 cursor-help">
                              <Badge variant="destructive" className="font-normal">
                                <AlertCircle className="w-3 h-3 mr-1" /> Rejeitada
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs bg-rose-50 text-rose-900 border-rose-200">
                              <p className="font-semibold text-xs mb-1">Motivo:</p>
                              <p className="text-xs">{note.errorMsg}</p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {note.status === 'Pendente' && (
                          <Button
                            size="sm"
                            onClick={() => handleTransmit(note)}
                            disabled={transmitting[note.id]}
                            className="bg-[#024756] hover:bg-[#024756]/90 text-white min-w-[120px]"
                          >
                            {transmitting[note.id] ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5 mr-1.5" /> Emitir NFC-e
                              </>
                            )}
                          </Button>
                        )}
                        {note.status === 'Rejeitada' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleTransmit(note)}
                            disabled={transmitting[note.id]}
                            className="min-w-[120px]"
                          >
                            {transmitting[note.id] ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Reenviar
                              </>
                            )}
                          </Button>
                        )}
                        {note.status === 'Autorizada' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setPreviewNote(note)}
                            className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 min-w-[120px]"
                          >
                            <Printer className="w-3.5 h-3.5 mr-1.5" /> Imprimir DANFE
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredNotes.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Nenhuma nota ou venda pendente encontrada.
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

      <DanfeModal
        open={!!previewNote}
        onOpenChange={(o) => !o && setPreviewNote(null)}
        note={previewNote}
        config={config}
      />
    </div>
  )
}
