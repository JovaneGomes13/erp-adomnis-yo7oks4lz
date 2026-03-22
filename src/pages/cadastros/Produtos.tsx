import { useState } from 'react'
import { Search, Box, Barcode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { NovoProdutoModal } from '@/components/cadastros/NovoProdutoModal'
import { ImportXMLProdutosModal } from '@/components/cadastros/ImportXMLProdutosModal'
import { EditarProdutoModal } from '@/components/cadastros/EditarProdutoModal'
import { ExcluirProdutoDialog } from '@/components/cadastros/ExcluirProdutoDialog'
import useInventoryStore, { addProduct } from '@/stores/useInventoryStore'

export default function Produtos() {
  const { products } = useInventoryStore()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')

  const handleSaveProduto = (data: any) => {
    addProduct({
      sku: data.sku || `PRD-${Math.floor(Math.random() * 1000)}`,
      ean: data.ean || '-',
      name: data.nome,
      unit: 'UN',
      currentStock: data.estoque,
      minStock: data.minStock,
      costPrice: data.costPrice,
      sellPrice: data.preco,
      ncm: data.ncm || '0000.00.00',
      cfop: data.cfop,
      csosn: data.csosn,
      pisCofins: data.pisCofins,
    })

    toast({
      title: 'Produto Cadastrado',
      description: 'Produto salvo com as informações tributárias para NFe.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.ean.includes(searchTerm),
  )

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Catálogo de Produtos</h1>
          <p className="text-muted-foreground">
            Gestão de itens para faturamento NFe e Vendas no PDV.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ImportXMLProdutosModal />
          <NovoProdutoModal onSave={handleSaveProduto} />
        </div>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardContent className="p-0">
          <div className="p-4 border-b border-[#e6e6e6] bg-[#fdfdfd]">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9 border-[#e6e6e6]"
                placeholder="Buscar produto por nome, SKU ou EAN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>EAN / GTIN</TableHead>
                <TableHead>NCM / CFOP</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                <TableHead className="text-right">Preço Base</TableHead>
                <TableHead className="w-[120px] text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((prod) => (
                <TableRow key={prod.id}>
                  <TableCell className="font-mono text-muted-foreground text-xs">
                    {prod.sku}
                  </TableCell>
                  <TableCell className="font-medium flex items-center gap-2">
                    <Box className="h-4 w-4 text-accent" /> {prod.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">
                    {prod.ean !== '-' && <Barcode className="inline h-3 w-3 mr-1" />}
                    {prod.ean}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {prod.ncm} / {prod.cfop || '-'}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {prod.currentStock} {prod.unit}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-[#024756]">
                    R$ {prod.sellPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <EditarProdutoModal produto={prod} />
                      <ExcluirProdutoDialog produto={prod} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredProducts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Nenhum produto encontrado.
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
