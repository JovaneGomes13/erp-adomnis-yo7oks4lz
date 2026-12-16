import { useEffect, useState } from 'react'
import { Search, Pencil, Trash2, Loader2, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { FornecedorFormModal } from '@/components/cadastros/FornecedorFormModal'
import { SupplierDiagButton } from '@/components/cadastros/SupplierDiagButton'
import { getSuppliers, deleteSupplier, type SupplierRecord } from '@/services/suppliers'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'

export default function Fornecedores() {
  const { company } = useAuth()
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [editingSupplier, setEditingSupplier] = useState<SupplierRecord | undefined>(undefined)
  const [modalOpen, setModalOpen] = useState(false)
  const [supplierToDelete, setSupplierToDelete] = useState<SupplierRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const { toast } = useToast()

  const loadData = async () => {
    try {
      const data = await getSuppliers()
      setSuppliers(data)
    } catch (e) {
      console.error(e)
      toast({
        title: 'Erro ao carregar fornecedores',
        description: 'Não foi possível buscar a lista. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company?.id])

  const filteredSuppliers = suppliers.filter((s) => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return true
    return (
      (s.name || '').toLowerCase().includes(term) ||
      (s.document || '').toLowerCase().includes(term) ||
      (s.contact_name || '').toLowerCase().includes(term)
    )
  })

  const handleEdit = (supplier: SupplierRecord) => {
    setEditingSupplier(supplier)
    setModalOpen(true)
  }

  const handleOpenChange = (open: boolean) => {
    setModalOpen(open)
    if (!open) {
      setTimeout(() => setEditingSupplier(undefined), 300)
    }
  }

  const handleConfirmDelete = async () => {
    if (!supplierToDelete) return
    setDeleting(true)
    try {
      await deleteSupplier(supplierToDelete.id)
      toast({ title: 'Fornecedor excluído', description: 'O registro foi removido com sucesso.' })
      setSupplierToDelete(null)
      loadData()
    } catch (e: unknown) {
      console.error(e)
      toast({
        title: 'Erro ao excluir',
        description: 'Não foi possível excluir o fornecedor. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Fornecedores</h1>
          <p className="text-muted-foreground">
            Gerencie os fornecedores da sua empresa (uso futuro em compras e contas a pagar).
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingSupplier(undefined)
            setModalOpen(true)
          }}
          className="bg-[#024756] hover:bg-[#036073] text-white"
        >
          <Plus className="mr-2 h-4 w-4" /> Novo fornecedor
        </Button>
        <SupplierDiagButton />
      </div>

      <FornecedorFormModal
        key={editingSupplier?.id || 'novo'}
        open={modalOpen}
        onOpenChange={handleOpenChange}
        supplier={editingSupplier}
        onSaved={loadData}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-10"
                placeholder="Buscar por nome, contato ou CNPJ/CPF..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Buscar fornecedores"
              />
            </div>
          </div>

          {loading ? (
            <div
              className="flex justify-center items-center py-12"
              role="status"
              aria-label="Carregando"
            >
              <Loader2 className="h-6 w-6 animate-spin text-[#024756]" />
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome / Razão Social</TableHead>
                    <TableHead>CNPJ/CPF</TableHead>
                    <TableHead className="hidden md:table-cell">Contato</TableHead>
                    <TableHead className="hidden md:table-cell">Telefone</TableHead>
                    <TableHead className="hidden lg:table-cell">E-mail</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSuppliers.map((fornecedor) => (
                    <TableRow key={fornecedor.id}>
                      <TableCell className="font-medium">{fornecedor.name}</TableCell>
                      <TableCell className="font-mono text-xs">{fornecedor.document}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        {fornecedor.contact_name || '—'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {fornecedor.phone || '—'}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell max-w-[220px] truncate">
                        {fornecedor.email || '—'}
                      </TableCell>
                      <TableCell>
                        <span
                          className={
                            fornecedor.status === 'Inativo'
                              ? 'text-red-600 font-medium'
                              : 'text-emerald-600 font-medium'
                          }
                        >
                          {fornecedor.status || 'Ativo'}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Editar fornecedor ${fornecedor.name}`}
                            onClick={() => handleEdit(fornecedor)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Excluir fornecedor ${fornecedor.name}`}
                            onClick={() => setSupplierToDelete(fornecedor)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredSuppliers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                        Nenhum fornecedor encontrado.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!supplierToDelete} onOpenChange={(o) => !o && setSupplierToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir fornecedor</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir{' '}
              <strong>{supplierToDelete?.name || 'este fornecedor'}</strong>? Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
