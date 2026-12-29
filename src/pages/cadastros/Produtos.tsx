import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  Box,
  MoreHorizontal,
  Edit,
  Tag,
  Copy,
  Trash,
  Ban,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { withCompany, strictCompanyFilter } from '@/lib/company'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { NovoProdutoModal } from '@/components/cadastros/NovoProdutoModal'
import { EditarProdutoModal } from '@/components/cadastros/EditarProdutoModal'
import type { ProductRecord } from '@/services/catalog'
import { brl } from '@/lib/format'

const PER_PAGE = 50

export default function Produtos() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedTerm, setDebouncedTerm] = useState('')
  const [products, setProducts] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [editing, setEditing] = useState<ProductRecord | null>(null)

  const loadData = useCallback(async () => {
    try {
      const search = debouncedTerm.trim()
      // Filtro ESTRICTO por empresa + só itens item_kind=produto (sem legado
      // company=""; itens órfãos sem empresa nunca mais vazam para cá).
      const result = await pb.collection('products').getList(page, PER_PAGE, {
        sort: '-created',
        filter: strictCompanyFilter(
          'item_kind = "produto"',
          search && `(name ~ "${search}" || sku ~ "${search}")`,
        ),
      })
      setProducts(result.items)
      setTotalPages(result.totalPages)
      setTotalItems(result.totalItems)
      // A busca pode reduzir a lista e deixar a página atual além do fim.
      if (result.items.length === 0 && page > 1 && result.totalPages > 0) {
        setPage(1)
      }
    } catch (e) {
      console.error(e)
    }
  }, [page, debouncedTerm])

  // Debounce da busca: digitação filtra no servidor sem disparar a cada tecla.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedTerm(searchTerm)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [searchTerm])

  useEffect(() => {
    loadData()
  }, [loadData])
  useRealtime('products', loadData)

  const handleSaveProduto = async (data: any) => {
    try {
      await pb.collection('products').create(
        withCompany({
          user_id: user?.id,
          sku: data.sku || `PRD-${Math.floor(Math.random() * 1000)}`,
          name: data.nome,
          stock: data.estoque || 0,
          cost_price: data.costPrice || 0,
          price: data.preco || 0,
          ncm: data.ncm || '0000.00.00',
          nfe_cfop: String(data.cfop || '')
            .replace(/\D/g, '')
            .slice(0, 4),
          description: data.ean || '',
          unit_of_measure: data.um || 'UN',
          status: data.status || 'Ativo',
          item_kind: 'produto',
        }),
      )
      toast({ title: 'Produto Cadastrado', className: 'bg-emerald-50 border-emerald-200' })
      setPage(1)
      await loadData()
    } catch (e) {
      // Sem engolir: relança para o modal exibir o painel persistente com a
      // resposta completa do PocketBase (campo reprovado + motivo, copiável).
      console.error('Falha ao salvar produto', e)
      throw e
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja excluir este produto?')) return
    try {
      await pb.collection('products').delete(id)
      toast({ title: 'Produto Excluído' })
    } catch (e) {
      toast({ title: 'Erro ao excluir', variant: 'destructive' })
    }
  }

  const handleInactivate = async (id: string, currentStatus: string) => {
    try {
      await pb
        .collection('products')
        .update(id, { status: currentStatus === 'Ativo' ? 'Inativo' : 'Ativo' })
      toast({ title: 'Status Atualizado' })
    } catch (e) {
      toast({ title: 'Erro ao atualizar', variant: 'destructive' })
    }
  }

  const handleClone = async (prod: any) => {
    try {
      await pb.collection('products').create(
        withCompany({
          user_id: user?.id,
          name: `${prod.name} (Cópia)`,
          sku: `${prod.sku}-COPY`,
          stock: 0,
          cost_price: prod.cost_price,
          price: prod.price,
          ncm: prod.ncm,
          nfe_cfop: prod.nfe_cfop || '',
          description: prod.description,
          unit_of_measure: prod.unit_of_measure,
          status: 'Ativo',
          item_kind: 'produto',
        }),
      )
      toast({ title: 'Produto Clonado' })
      setPage(1)
      await loadData()
    } catch (e) {
      toast({ title: 'Erro ao clonar', variant: 'destructive' })
    }
  }

  const filteredProducts = products

  const goToPage = (p: number) => setPage(Math.min(Math.max(1, p), totalPages))

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Produtos</h1>
          <p className="text-muted-foreground">
            Itens com controle de estoque para faturamento NFe e vendas no PDV.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <NovoProdutoModal onSave={handleSaveProduto} kind="produto" />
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
                <TableHead>UM</TableHead>
                <TableHead>NCM</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                <TableHead className="text-right">Preço Base</TableHead>
                <TableHead className="text-center">Situação</TableHead>
                <TableHead className="w-[60px] text-center"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((prod) => (
                <TableRow key={prod.id} className={prod.status === 'Inativo' ? 'opacity-50' : ''}>
                  <TableCell className="font-mono text-muted-foreground text-xs">
                    {prod.sku}
                  </TableCell>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      <Box className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />{' '}
                      {prod.name}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {prod.unit_of_measure || 'UN'}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{prod.ncm}</TableCell>
                  <TableCell className="text-right font-medium">{prod.stock || 0}</TableCell>
                  <TableCell className="text-right font-semibold text-[#024756]">
                    {brl(Number(prod.price || 0))}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={prod.status === 'Inativo' ? 'secondary' : 'default'}
                      className={
                        prod.status === 'Inativo' ? '' : 'bg-emerald-500 hover:bg-emerald-600'
                      }
                    >
                      {prod.status || 'Ativo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          aria-label={`Ações para ${prod.name}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Ações</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => setEditing(prod)}>
                          <Edit className="mr-2 h-4 w-4" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            toast({
                              title: 'Etiqueta Gerada',
                              description: 'Enviado para a impressora.',
                            })
                          }
                        >
                          <Tag className="mr-2 h-4 w-4" /> Gerar etiqueta
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleClone(prod)}>
                          <Copy className="mr-2 h-4 w-4" /> Clonar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleInactivate(prod.id, prod.status)}>
                          <Ban className="mr-2 h-4 w-4" />{' '}
                          {prod.status === 'Ativo' ? 'Inativar' : 'Ativar'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-rose-600"
                          onClick={() => handleDelete(prod.id)}
                        >
                          <Trash className="mr-2 h-4 w-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filteredProducts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Nenhum produto encontrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between gap-2 border-t border-[#e6e6e6] px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              {totalItems} {totalItems === 1 ? 'produto' : 'produtos'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
                aria-label="Página anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-muted-foreground">
                Página {Math.min(page, Math.max(totalPages, 1))} de {Math.max(totalPages, 1)}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
                aria-label="Próxima página"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      <EditarProdutoModal
        produto={editing}
        open={editing !== null}
        fixedKind="produto"
        onOpenChange={(o) => {
          if (!o) setEditing(null)
        }}
        onSaved={loadData}
      />
    </div>
  )
}
