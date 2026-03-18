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

const PRODUTOS_MOCK = [
  {
    id: 'PRD-001',
    nome: 'Servidor Rack 1U',
    ncm: '8471.50.10',
    preco: 4500.0,
    estoque: 12,
    ean: '789100000001',
  },
  {
    id: 'PRD-002',
    nome: 'Licença Software Anual',
    ncm: '0000.00.00',
    preco: 1200.0,
    estoque: 999,
    ean: '-',
  },
  {
    id: 'PRD-003',
    nome: 'Switch 24 Portas PoE',
    ncm: '8517.62.39',
    preco: 2350.0,
    estoque: 4,
    ean: '789100000003',
  },
]

export default function Produtos() {
  const [produtos, setProdutos] = useState(PRODUTOS_MOCK)
  const { toast } = useToast()

  const handleSaveProduto = (data: any) => {
    setProdutos([
      {
        id: data.sku || `PRD-${Math.floor(Math.random() * 1000)}`,
        nome: data.nome,
        ncm: data.ncm || '0000.00.00',
        preco: data.preco,
        estoque: data.estoque,
        ean: data.ean || '-',
      },
      ...produtos,
    ])

    toast({
      title: 'Produto Cadastrado',
      description: 'Produto salvo com as informações tributárias para XML.',
      className: 'bg-emerald-50 border-emerald-200',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catálogo de Produtos</h1>
          <p className="text-muted-foreground">
            Gestão de itens para faturamento NFe e Vendas no PDV.
          </p>
        </div>
        <NovoProdutoModal onSave={handleSaveProduto} />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Buscar produto por nome, SKU ou EAN..." />
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>EAN / GTIN</TableHead>
                <TableHead>NCM</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                <TableHead className="text-right">Preço Base</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {produtos.map((prod) => (
                <TableRow key={prod.id}>
                  <TableCell className="font-mono text-muted-foreground">{prod.id}</TableCell>
                  <TableCell className="font-medium flex items-center gap-2">
                    <Box className="h-4 w-4 text-accent" /> {prod.nome}
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-sm">
                    {prod.ean !== '-' && <Barcode className="inline h-3 w-3 mr-1" />}
                    {prod.ean}
                  </TableCell>
                  <TableCell>{prod.ncm}</TableCell>
                  <TableCell className="text-right">{prod.estoque} un</TableCell>
                  <TableCell className="text-right font-medium">
                    R$ {prod.preco.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <Button variant="link" size="sm">
                      Editar
                    </Button>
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
