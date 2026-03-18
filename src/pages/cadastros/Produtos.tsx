import { Plus, Search, Box } from 'lucide-react'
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

const PRODUTOS_MOCK = [
  { id: 'PRD-001', nome: 'Servidor Rack 1U', ncm: '8471.50.10', preco: 4500.0, estoque: 12 },
  { id: 'PRD-002', nome: 'Licença Software Anual', ncm: '0000.00.00', preco: 1200.0, estoque: 999 },
  { id: 'PRD-003', nome: 'Switch 24 Portas PoE', ncm: '8517.62.39', preco: 2350.0, estoque: 4 },
]

export default function Produtos() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catálogo de Produtos</h1>
          <p className="text-muted-foreground">Gestão de itens para faturamento NFe.</p>
        </div>
        <Button className="bg-accent">
          <Plus className="mr-2 h-4 w-4" /> Novo Produto
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Buscar produto..." />
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>NCM</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                <TableHead className="text-right">Preço Base</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {PRODUTOS_MOCK.map((prod) => (
                <TableRow key={prod.id}>
                  <TableCell className="font-mono text-muted-foreground">{prod.id}</TableCell>
                  <TableCell className="font-medium flex items-center gap-2">
                    <Box className="h-4 w-4 text-accent" /> {prod.nome}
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
