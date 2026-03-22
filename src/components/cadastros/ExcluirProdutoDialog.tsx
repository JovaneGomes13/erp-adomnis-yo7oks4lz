import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Product, deleteProduct } from '@/stores/useInventoryStore'
import { useToast } from '@/hooks/use-toast'

export function ExcluirProdutoDialog({ produto }: { produto: Product }) {
  const { toast } = useToast()

  const handleDelete = () => {
    const result = deleteProduct(produto.id)
    if (result.success) {
      toast({
        title: 'Produto Excluído',
        description: 'O produto foi removido do catálogo.',
        className: 'bg-emerald-50 border-emerald-200',
      })
    } else {
      toast({
        title: 'Não foi possível excluir',
        description: result.message,
        variant: 'destructive',
      })
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-rose-500 hover:text-rose-600 hover:bg-rose-50"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir Produto?</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir o produto <strong>{produto.name}</strong>? Esta ação não
            pode ser desfeita. Se o produto possuir histórico de movimentação no estoque, a exclusão
            será bloqueada.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-rose-500 hover:bg-rose-600 text-white"
          >
            Sim, Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
