import React, { useState, useRef } from 'react'
import { UploadCloud, Loader2, FileText, CheckCircle2, AlertCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { parseNFeXML, ParsedXML } from '@/lib/xml-parser'
import { useAuth } from '@/hooks/use-auth'
import { runNfeImport, describeImportErrorFull, ImportLog } from '@/services/nfe-import'

export default function ImportarXML() {
  const [parsedData, setParsedData] = useState<ParsedXML | null>(null)
  const [category, setCategory] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [importLogs, setImportLogs] = useState<ImportLog[]>([])
  const [importComplete, setImportComplete] = useState(false)
  const [completedPartial, setCompletedPartial] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()
  const navigate = useNavigate()
  const { user } = useAuth()

  // Guarda única para o emitente — XML de Sefaz sem a tag emit não pode
  // estourar o render (crash → ErrorBoundary na rota inteira).
  const emitente = parsedData?.emitente ?? {
    cnpj: '',
    nome: '',
    fone: '',
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    municipio: '',
    uf: '',
  }

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.xml')) {
      toast({
        title: 'Formato inválido',
        description: 'Selecione um arquivo XML.',
        variant: 'destructive',
      })
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      try {
        const parsed = parseNFeXML(content)
        if (parsed) {
          setParsedData(parsed)
          setImportLogs([])
          setImportComplete(false)
          setCompletedPartial(false)
        } else {
          toast({
            title: 'XML Inválido',
            description: 'Não foi possível ler a NFe ou o arquivo está malformado.',
            variant: 'destructive',
          })
        }
      } catch {
        toast({
          title: 'XML Inválido',
          description: 'Não foi possível ler a NFe ou o arquivo está malformado.',
          variant: 'destructive',
        })
      }
    }
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files?.length) handleFile(e.dataTransfer.files[0])
  }

  const resetImport = () => {
    setParsedData(null)
    setImportLogs([])
    setImportComplete(false)
    setCompletedPartial(false)
    setCategory('')
  }

  const handleImport = async () => {
    if (!parsedData || !category || !user) return
    setLoading(true)
    setImportLogs([])
    setImportComplete(false)
    setCompletedPartial(false)

    try {
      const result = await runNfeImport(parsedData, category, user.id)
      setCompletedPartial(!!result.completedFromPartial)
      setImportLogs(result.logs)
      setImportComplete(true)
      if (result.completedFromPartial) {
        toast({
          title: 'Importação anterior incompleta — complementada',
          description: `Esta NFe já tinha lançamentos: nada foi duplicado. O que faltava foi completado — ${result.supplierOk ? 'fornecedor criado/vinculado' : 'fornecedor NÃO criado'} e parcelas sem fornecedor atualizadas. Confira o log abaixo.`,
        })
      } else if (result.logs.some((l) => l.status === 'error')) {
        toast({
          title: 'Importação concluída com ressalvas',
          description: `${result.processedItems} itens processados e ${result.financialsCreated} parcelas geradas (${formatCurrency(result.totalNF)}). Verifique o log abaixo para os itens com erro.`,
        })
      } else {
        toast({
          title: 'Sucesso!',
          description: `${result.processedItems} itens processados e ${result.financialsCreated} parcelas geradas no valor total de ${formatCurrency(result.totalNF)}.`,
        })
      }
    } catch (error: unknown) {
      const fullMessage = describeImportErrorFull(error)
      setImportLogs([
        {
          name: 'Importação',
          status: 'error',
          details: fullMessage,
        },
      ])
      toast({
        title: 'Erro na importação',
        description: fullMessage,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

  return (
    <div className="flex flex-col gap-6 p-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Importar NFe</h1>
        <p className="text-muted-foreground mt-1">
          Importe arquivos XML para processar compras, atualizar estoque e gerar contas a pagar
          automaticamente.
        </p>
      </div>

      <div className="space-y-6">
        {!parsedData ? (
          <Card className="border-dashed shadow-sm">
            <CardContent
              className={`flex flex-col items-center justify-center p-16 transition-colors rounded-xl ${isDragging ? 'bg-primary/5 border-primary' : 'bg-muted/30'}`}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <div className="p-5 rounded-full bg-primary/10 mb-6">
                <UploadCloud className="w-12 h-12 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold mb-2">Arraste seu arquivo XML aqui</h3>
              <p className="text-muted-foreground mb-8 text-center max-w-sm">
                Suporta arquivos padrão Sefaz contendo a tag de faturamento.
              </p>
              <Button onClick={() => fileInputRef.current?.click()} size="lg">
                Selecionar Arquivo
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xml"
                className="hidden"
                onChange={(e) => e.target.files && handleFile(e.target.files[0])}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 animate-fade-in-up">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3 bg-muted/20 border-b">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-[#024756]" /> Dados do Fornecedor
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Razão Social:</span>
                    <span className="font-medium">{emitente.nome || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">CNPJ:</span>
                    <span className="font-medium">{emitente.cnpj || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cidade/UF:</span>
                    <span className="font-medium">
                      {emitente.municipio || '—'}/{emitente.uf || '—'}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3 bg-muted/20 border-b">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-emerald-500" /> Resumo Financeiro
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Chave NFe:</span>
                    <span className="font-medium truncate max-w-[150px]">{parsedData.nfeKey}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Valor Total:</span>
                    <span className="font-medium text-lg text-emerald-600">
                      {formatCurrency(parsedData.totalNF)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Parcelas:</span>
                    <span className="font-medium">{parsedData.cobranca.length}</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {!importLogs.length && (
              <Card>
                <CardHeader>
                  <CardTitle>Produtos Identificados ({parsedData.produtos.length})</CardTitle>
                  <CardDescription>
                    Resumo dos itens encontrados no XML para pré-validação.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="max-h-[300px] overflow-auto border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>SKU</TableHead>
                          <TableHead>Descrição</TableHead>
                          <TableHead>Unid</TableHead>
                          <TableHead className="text-right">Qtd</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedData.produtos.map((p, i) => (
                          <TableRow key={i}>
                            <TableCell className="font-mono text-xs">{p.cProd}</TableCell>
                            <TableCell className="max-w-[200px] truncate">{p.xProd}</TableCell>
                            <TableCell>{p.uCom}</TableCell>
                            <TableCell className="text-right">{p.qCom}</TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(p.vProd)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}

            {importLogs.length > 0 && (
              <Card className="border-primary/20 shadow-sm animate-fade-in-up">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Log de Importação</CardTitle>
                    <CardDescription>Status do processamento em tempo real</CardDescription>
                  </div>
                  {!importComplete && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
                </CardHeader>
                <CardContent>
                  <div className="max-h-[400px] overflow-auto border rounded-md mb-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Detalhes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importLogs.map((log, i) => (
                          <TableRow key={i}>
                            <TableCell className="max-w-[200px] truncate">{log.name}</TableCell>
                            <TableCell>
                              {log.status === 'success' ? (
                                <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                                  Sucesso
                                </Badge>
                              ) : (
                                <Badge variant="destructive">Erro</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {log.details}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {importComplete && (
                    <div className="mt-4 flex flex-col md:flex-row gap-3 justify-end items-center bg-muted/20 p-4 rounded-lg border">
                      <CheckCircle2 className="h-8 w-8 text-emerald-500 mr-2" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-emerald-700">Importação Concluída</h4>
                        <p className="text-sm text-muted-foreground">
                          {completedPartial
                            ? 'Importação anterior incompleta foi complementada (fornecedor e vínculos). Nada foi duplicado.'
                            : 'Todos os itens foram processados e os lançamentos financeiros gerados.'}
                        </p>
                      </div>
                      <Button onClick={resetImport} variant="outline" className="w-full md:w-auto">
                        Nova Importação
                      </Button>
                      <Button
                        onClick={() => navigate('/financeiro/pagar')}
                        className="w-full md:w-auto"
                      >
                        Ver Contas a Pagar
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {!importLogs.length && (
              <Card className="border-primary/20 bg-primary/5 shadow-sm">
                <CardContent className="flex flex-col md:flex-row items-end gap-4 pt-6">
                  <div className="flex-1 w-full space-y-2">
                    <Label>Categoria da Despesa</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="bg-background">
                        <SelectValue placeholder="Selecione a categoria para os lançamentos financeiros" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Mercadorias para Revenda">
                          Mercadorias para Revenda
                        </SelectItem>
                        <SelectItem value="Matéria Prima">Matéria Prima</SelectItem>
                        <SelectItem value="Consumo">Material de Consumo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-3 w-full md:w-auto">
                    <Button
                      variant="outline"
                      className="w-full md:w-auto bg-background"
                      onClick={resetImport}
                    >
                      Cancelar
                    </Button>
                    <Button
                      className="w-full md:w-auto"
                      onClick={handleImport}
                      disabled={!category || loading}
                    >
                      {loading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      Confirmar Importação
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
