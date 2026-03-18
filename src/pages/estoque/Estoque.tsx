import { useState } from 'react'
import { Search, AlertTriangle, Package } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import useInventoryStore from '@/stores/useInventoryStore'
import { KardexSheet } from '@/components/estoque/KardexSheet'
import { AjusteEstoqueModal } from '@/components/estoque/AjusteEstoqueModal'

export default function Estoque() {
  const { products } = useInventoryStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [kardexProductId, setKardexProductId] = useState<string | null>(null)

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.ean.includes(searchTerm) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const totalValue = products.reduce((acc, p) => acc + p.currentStock * p.costPrice, 0)
  const lowStockCount = products.filter((p) => p.currentStock <= p.minStock).length

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <Package className="w-6 h-6" /> Controle de Estoque
          </h1>
          <p className="text-muted-foreground">
            Gerencie saldos, valor patrimonial e histórico de movimentações (Kardex).
          </p>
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
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Alertas de Reposição
            </h3>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-amber-600">
              {lowStockCount}{' '}
              <span className="text-base font-normal text-muted-foreground">
                produtos abaixo do mínimo
              </span>
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] py-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, SKU ou EAN..."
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
                <TableHead>Código (EAN/SKU)</TableHead>
                <TableHead>Descrição do Produto</TableHead>
                <TableHead className="text-center">Un.</TableHead>
                <TableHead className="text-right">Estoque Atual</TableHead>
                <TableHead className="text-right">Preço de Custo</TableHead>
                <TableHead className="text-right">Preço de Venda</TableHead>
                <TableHead className="text-right">Valor Total</TableHead>
                <TableHead className="w-24 text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((prod) => {
                const isLowStock = prod.currentStock <= prod.minStock

                return (
                  <TableRow key={prod.id} className={isLowStock ? 'bg-rose-50/50' : ''}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      <div>{prod.ean}</div>
                      <div>{prod.sku}</div>
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {isLowStock && (
                          <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                        )}
                        {prod.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="font-normal text-[10px]">
                        {prod.unit}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={`font-bold ${isLowStock ? 'text-rose-600' : 'text-[#024756]'}`}
                      >
                        {prod.currentStock}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      R$ {prod.costPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      R$ {prod.sellPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-[#024756]">
                      R${' '}
                      {(prod.currentStock * prod.costPrice).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setKardexProductId(prod.id)}
                      >
                        Kardex
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filteredProducts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Nenhum produto encontrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <KardexSheet
        productId={kardexProductId}
        open={kardexProductId !== null}
        onOpenChange={(o) => !o && setKardexProductId(null)}
      />
    </div>
  )
}
