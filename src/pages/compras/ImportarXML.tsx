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
import { useToast } from '@/hooks/use-toast'
import { parseNFeXML, ParsedXML } from '@/lib/xml-parser'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/hooks/use-auth'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { addPayable } from '@/stores/useFinancialStore'
import { addProduct, adjustStock } from '@/stores/useInventoryStore'

export default function ImportarXML() {
  const [parsedData, setParsedData] = useState<ParsedXML | null>(null)
  const [category, setCategory] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { toast } = useToast()
  const navigate = useNavigate()
  const { user } = useAuth()

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.xml')) {
      toast({
        title: 'Formato inválido',
        description: 'Por favor, selecione um arquivo XML.',
        variant: 'destructive',
      })
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      const parsed = parseNFeXML(content)
      if (parsed) {
        setParsedData(parsed)
      } else {
        toast({
          title: 'XML Inválido',
          description: 'Não foi possível encontrar a tag <infNFe>. Verifique se é uma NFe válida.',
          variant: 'destructive',
        })
      }
    }
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleImport = async () => {
    if (!parsedData || !category || !user) return
    setLoading(true)
    try {
      let supplier
      try {
        const records = await pb.collection('suppliers').getList(1, 1, {
          filter: `document = '${parsedData.emitente.cnpj}' && user_id = '${user.id}'`,
        })
        if (records.items.length > 0) supplier = records.items[0]
      } catch (e) {
        // ignore error if not found
      }

      if (!supplier) {
        supplier = await pb.collection('suppliers').create({
          user_id: user.id,
          document: parsedData.emitente.cnpj,
          name: parsedData.emitente.nome,
          phone: parsedData.emitente.fone,
          zip_code: parsedData.emitente.cep,
          street: parsedData.emitente.logradouro,
          number: parsedData.emitente.numero,
          complement: parsedData.emitente.complemento,
          city: parsedData.emitente.municipio,
          state: parsedData.emitente.uf,
        })
      }

      for (const prod of parsedData.produtos) {
        let product
        try {
          const pRecords = await pb.collection('products').getList(1, 1, {
            filter: `(sku = '${prod.cProd}' || name = '${prod.xProd}') && user_id = '${user.id}'`,
          })
          if (pRecords.items.length > 0) product = pRecords.items[0]
        } catch (e) {
          // ignore error if not found
        }

        if (product) {
          await pb.collection('products').update(product.id, {
            stock: (product.stock || 0) + prod.qCom,
            cost_price: prod.vUnCom,
            ncm: prod.ncm,
          })
          adjustStock(product.id, prod.qCom, 'in', `NF ${parsedData.nfeKey.slice(-9)}`)
        } else {
          await pb.collection('products').create({
            user_id: user.id,
            name: prod.xProd,
            sku: prod.cProd,
            price: prod.vUnCom * 1.5,
            cost_price: prod.vUnCom,
            stock: prod.qCom,
            ncm: prod.ncm,
          })
          addProduct({
            name: prod.xProd,
            sku: prod.cProd,
            ean: '',
            unit: 'UN',
            currentStock: prod.qCom,
            minStock: 5,
            costPrice: prod.vUnCom,
            sellPrice: prod.vUnCom * 1.5,
            ncm: prod.ncm,
          })
        }
      }

      for (const dup of parsedData.cobranca) {
        await pb.collection('accounts_payable').create({
          user_id: user.id,
          supplier_id: supplier.id,
          description: `NF ${parsedData.nfeKey.slice(-9)} - Parc ${dup.nDup}`,
          amount: dup.vDup,
          due_date: new Date(dup.dVenc).toISOString(),
          status: 'Pendente',
          category,
          xml_reference: parsedData.nfeKey,
        })

        addPayable({
          id: `ap_${Date.now()}_${dup.nDup}`,
          description: `NF ${parsedData.nfeKey.slice(-9)} - Parc ${dup.nDup}`,
          fornecedorName: supplier.name,
          value: dup.vDup,
          dueDate: dup.dVenc,
          accountId: '2.4',
          accountName: category,
          status: 'Pendente',
        })
      }

      toast({ title: 'Sucesso!', description: 'XML importado e dados atualizados com sucesso.' })
      navigate('/financeiro/pagar')
    } catch (error) {
      toast({
        title: 'Erro na importação',
        description: getErrorMessage(error),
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Importar NFe</h1>
          <p className="text-muted-foreground mt-1">
            Importe arquivos XML para cadastrar fornecedores e atualizar o estoque automaticamente.
          </p>
        </div>
      </div>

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
            <Button onClick={() => fileInputRef.current?.click()} size="lg" className="px-8">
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
                  <AlertCircle className="w-5 h-5 text-blue-500" />
                  Dados do Fornecedor
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Razão Social:</span>{' '}
                  <span className="font-medium text-right">{parsedData.emitente.nome}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">CNPJ:</span>{' '}
                  <span className="font-medium text-right">{parsedData.emitente.cnpj}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cidade/UF:</span>{' '}
                  <span className="font-medium text-right">
                    {parsedData.emitente.municipio}/{parsedData.emitente.uf}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3 bg-muted/20 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-500" />
                  Resumo Financeiro
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Chave NFe:</span>{' '}
                  <span
                    className="font-medium truncate max-w-[150px] md:max-w-[200px]"
                    title={parsedData.nfeKey}
                  >
                    {parsedData.nfeKey}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Valor Total:</span>{' '}
                  <span className="font-medium text-lg text-emerald-600">
                    {formatCurrency(parsedData.totalNF)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Parcelas:</span>{' '}
                  <span className="font-medium">{parsedData.cobranca.length}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Produtos Identificados</CardTitle>
              <CardDescription>
                Estes produtos terão seus estoques atualizados na base de dados.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead>NCM</TableHead>
                      <TableHead className="text-right">Qtd</TableHead>
                      <TableHead className="text-right">V. Unit</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.produtos.map((p, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs">{p.cProd}</TableCell>
                        <TableCell className="max-w-[250px] truncate" title={p.xProd}>
                          {p.xProd}
                        </TableCell>
                        <TableCell>{p.ncm}</TableCell>
                        <TableCell className="text-right">{p.qCom}</TableCell>
                        <TableCell className="text-right">{formatCurrency(p.vUnCom)}</TableCell>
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

          <Card className="border-primary/20 bg-primary/5 shadow-sm">
            <CardHeader>
              <CardTitle>Finalizar Importação</CardTitle>
              <CardDescription>
                Classifique esta compra no plano de contas para gerar a previsão de pagamento.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col md:flex-row items-end gap-4">
              <div className="flex-1 w-full space-y-2">
                <Label>Categoria da Despesa</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Selecione a categoria contábil" />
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
                  onClick={() => setParsedData(null)}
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
                  Confirmar e Importar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
