import { useState, useEffect } from 'react'
import { Search, AlertTriangle, Package } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { AjusteEstoqueModal } from '@/components/estoque/AjusteEstoqueModal'

export default function Estoque() {
  const [products, setProducts] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')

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

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  const totalValue = products.reduce((acc, p) => acc + (p.stock || 0) * (p.cost_price || 0), 0)
  const lowStockCount = products.filter((p) => (p.stock || 0) <= 5).length

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <Package className="w-6 h-6" /> Controle de Estoque
          </h1>
          <p className="text-muted-foreground">Gerencie saldos e valor patrimonial.</p>
        </div>
        <AjusteEstoqueModal />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-[#e6e6e6] bg-[#fdfdfd]">
          <CardHeader className="py-4 border-b border-[#e6e6e6]">
            <h3 className="font-semibold text-sm text-muted-foreground">
              Valor em Estoque (Custo)
            </h3>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-[#024756]">
              R$ {totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="border-[#e6e6e6] bg-[#fdfdfd]">
          <CardHeader className="py-4 border-b border-[#e6e6e6]">
            <h3 className="font-semibold text-sm text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Alertas de Reposição (Estoque
              &le; 5)
            </h3>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-amber-600">
              {lowStockCount}{' '}
              <span className="text-base font-normal text-muted-foreground">produtos</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou SKU..."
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
                <TableHead>SKU</TableHead>
                <TableHead>Descrição do Produto</TableHead>
                <TableHead className="text-right">Estoque Atual</TableHead>
                <TableHead className="text-right">Preço de Custo</TableHead>
                <TableHead className="text-right">Preço de Venda</TableHead>
                <TableHead className="text-right">Valor Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((prod) => {
                const isLowStock = (prod.stock || 0) <= 5
                return (
                  <TableRow key={prod.id} className={isLowStock ? 'bg-rose-50/50' : ''}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {prod.sku}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {isLowStock && (
                          <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                        )}
                        {prod.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={`font-bold ${isLowStock ? 'text-rose-600' : 'text-[#024756]'}`}
                      >
                        {prod.stock || 0}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      R${' '}
                      {(prod.cost_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      R$ {(prod.price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-[#024756]">
                      R${' '}
                      {((prod.stock || 0) * (prod.cost_price || 0)).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                  </TableRow>
                )
              })}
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
