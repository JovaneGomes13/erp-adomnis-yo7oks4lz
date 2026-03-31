import { useState, useEffect } from 'react'
import { Search, Box, Barcode } from 'lucide-react'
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
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { NovoProdutoModal } from '@/components/cadastros/NovoProdutoModal'
import { ImportXMLProdutosModal } from '@/components/cadastros/ImportXMLProdutosModal'

export default function Produtos() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [products, setProducts] = useState<any[]>([])

  const loadData = async () => {
    try {
      const data = await pb.collection('products').getFullList({ sort: '-created' })
      setProducts(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('products', loadData)

  const handleSaveProduto = async (data: any) => {
    try {
      await pb.collection('products').create({
        user_id: user?.id,
        sku: data.sku || `PRD-${Math.floor(Math.random() * 1000)}`,
        name: data.nome,
        stock: data.estoque || 0,
        cost_price: data.costPrice || 0,
        price: data.preco || 0,
        ncm: data.ncm || '0000.00.00',
        description: data.ean || '',
      })
      toast({ title: 'Produto Cadastrado', className: 'bg-emerald-50 border-emerald-200' })
    } catch (e) {
      toast({ title: 'Erro', variant: 'destructive' })
    }
  }

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase())),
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
                placeholder="Buscar produto por nome ou SKU..."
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
                <TableHead>NCM</TableHead>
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
                  <TableCell className="text-xs text-muted-foreground">{prod.ncm}</TableCell>
                  <TableCell className="text-right font-medium">{prod.stock || 0}</TableCell>
                  <TableCell className="text-right font-semibold text-[#024756]">
                    R$ {prod.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right">-</TableCell>
                </TableRow>
              ))}
              {filteredProducts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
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
