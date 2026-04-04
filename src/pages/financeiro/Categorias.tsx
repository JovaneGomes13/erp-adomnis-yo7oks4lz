import { useState, useEffect } from 'react'
import { Plus, Trash, Edit, ChevronRight, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  getFinancialCategories,
  createFinancialCategory,
  updateFinancialCategory,
  deleteFinancialCategory,
} from '@/services/financial'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export default function CategoriasFinanceiras() {
  const [categories, setCategories] = useState<any[]>([])
  const { toast } = useToast()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [parentForNew, setParentForNew] = useState<string | null>(null)
  const [tab, setTab] = useState('Receita')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const load = async () => {
    try {
      const data = await getFinancialCategories()
      setCategories(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData(e.target as HTMLFormElement)
    const data = {
      name: fd.get('name'),
      type: tab,
      parent_id: fd.get('parent_id') || null,
      user_id: user?.id,
    }
    try {
      if (editing) {
        await updateFinancialCategory(editing.id, data)
        toast({ title: 'Categoria atualizada' })
      } else {
        await createFinancialCategory(data)
        toast({ title: 'Categoria criada' })
      }
      setOpen(false)
      load()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir? Categorias filhas também podem ser afetadas.'))
      return
    try {
      await deleteFinancialCategory(id)
      toast({ title: 'Categoria removida' })
      load()
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const toggleExpand = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))

  const buildTree = (cats: any[], parentId: string | null = null): any[] => {
    return cats
      .filter((c) => (c.parent_id || null) === parentId)
      .map((c) => ({ ...c, children: buildTree(cats, c.id) }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  const renderTree = (nodes: any[], level = 0) => {
    return nodes.map((node) => {
      const isExpanded = expanded[node.id] ?? true
      const hasChildren = node.children && node.children.length > 0

      return (
        <div key={node.id} className="w-full">
          <div
            className={cn(
              'flex items-center justify-between py-2 px-4 border-b hover:bg-slate-50 group',
              level === 0 && 'bg-slate-50/50 font-medium',
            )}
          >
            <div className="flex items-center gap-2" style={{ paddingLeft: `${level * 1.5}rem` }}>
              {hasChildren ? (
                <button
                  onClick={() => toggleExpand(node.id)}
                  className="w-5 h-5 flex items-center justify-center text-slate-500 hover:text-slate-800"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              ) : (
                <div className="w-5" />
              )}
              <span className={cn('text-sm', level === 0 ? 'text-slate-900' : 'text-slate-700')}>
                {node.name}
              </span>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-blue-600 hover:bg-blue-50"
                onClick={() => {
                  setParentForNew(node.id)
                  setEditing(null)
                  setOpen(true)
                }}
              >
                <Plus className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-slate-600 hover:bg-slate-100"
                onClick={() => {
                  setEditing(node)
                  setParentForNew(node.parent_id)
                  setOpen(true)
                }}
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-rose-600 hover:bg-rose-50"
                onClick={() => handleDelete(node.id)}
              >
                <Trash className="w-4 h-4" />
              </Button>
            </div>
          </div>
          {isExpanded && hasChildren && (
            <div className="w-full">{renderTree(node.children, level + 1)}</div>
          )}
        </div>
      )
    })
  }

  const currentCategories = categories.filter((c) => c.type === tab)
  const tree = buildTree(currentCategories)

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Categorias Financeiras
          </h1>
          <p className="text-muted-foreground">
            Plano de contas hierárquico para DRE e fluxo de caixa.
          </p>
        </div>
        <Button
          className="bg-[#024756] hover:bg-[#024756]/90"
          onClick={() => {
            setEditing(null)
            setParentForNew(null)
            setOpen(true)
          }}
        >
          <Plus className="w-4 h-4 mr-2" /> Cadastrar Categoria
        </Button>
      </div>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) {
            setEditing(null)
            setParentForNew(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Editar' : 'Nova'} Categoria de {tab}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Descrição da conta</Label>
              <Input
                name="name"
                defaultValue={editing?.name}
                required
                placeholder="Ex: 3.01 Receitas Vendas"
              />
            </div>
            <div className="space-y-2">
              <Label>Categoria Pai (Opcional)</Label>
              <Select name="parent_id" defaultValue={parentForNew || undefined}>
                <SelectTrigger>
                  <SelectValue placeholder="Raiz (Nível 1)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none" className="text-muted-foreground italic">
                    -- Raiz (Nível 1) --
                  </SelectItem>
                  {currentCategories
                    .filter((c) => c.id !== editing?.id)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-[#024756]">
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card className="border-[#e6e6e6]">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <div className="border-b px-4 py-2 bg-slate-50 rounded-t-xl">
            <TabsList className="grid w-full grid-cols-2 max-w-md">
              <TabsTrigger value="Receita">Categorias de Receita</TabsTrigger>
              <TabsTrigger value="Despesa">Categorias de Despesa</TabsTrigger>
            </TabsList>
          </div>
          <CardContent className="p-0">
            <TabsContent value="Receita" className="m-0 border-none outline-none">
              {tree.length > 0 ? (
                renderTree(tree)
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  Nenhuma categoria encontrada.
                </div>
              )}
            </TabsContent>
            <TabsContent value="Despesa" className="m-0 border-none outline-none">
              {tree.length > 0 ? (
                renderTree(tree)
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  Nenhuma categoria encontrada.
                </div>
              )}
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  )
}
