import { useState, useEffect, useMemo } from 'react'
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

  /** Descendentes de um nó (para nunca oferecê-los como "Categoria Pai" e evitar ciclo). */
  const descendantIds = (cats: any[], rootId: string): Set<string> => {
    const childrenOf = new Map<string, string[]>()
    for (const c of cats) {
      const pid = c.parent_id || ''
      if (pid && pid !== c.id) {
        const arr = childrenOf.get(pid) ?? []
        arr.push(c.id)
        childrenOf.set(pid, arr)
      }
    }
    const result = new Set<string>()
    const stack = [rootId]
    while (stack.length) {
      const cur = stack.pop()!
      for (const childId of childrenOf.get(cur) ?? []) {
        if (!result.has(childId)) {
          result.add(childId)
          stack.push(childId)
        }
      }
    }
    return result
  }

  /**
   * Monta a árvore de categorias à prova de duplicação e de crash:
   * - cada nó entra UMA única vez (guard `emitted`): nem ciclo, nem raiz
   *   repetida, nem stack overflow por referência circular;
   * - pai inexistente na lista (ou do outro tipo, ex. Despesa apontando para
   *   Receita) vira raiz provisória em vez de sumir ou quebrar o render;
   * - auto-referência (parent_id = próprio id) é ignorada.
   */
  const buildTree = (cats: any[]): any[] => {
    const childrenOf = new Map<string, any[]>()
    const ids = new Set(cats.map((c) => c.id))
    const typeOf = new Map(cats.map((c) => [c.id, c.type]))

    for (const c of cats) {
      const pid = c.parent_id || ''
      if (!pid || pid === c.id) continue
      // só pendura se o pai está na MESMA lista (mesmo tipo/aba)
      if (!ids.has(pid) || typeOf.get(pid) !== c.type) continue
      const arr = childrenOf.get(pid) ?? []
      arr.push(c)
      childrenOf.set(pid, arr)
    }

    const emitted = new Set<string>()
    const attach = (node: any): any => {
      emitted.add(node.id)
      const children = (childrenOf.get(node.id) ?? [])
        .filter((child) => !emitted.has(child.id))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(attach)
      return { ...node, children }
    }

    const roots = cats
      .filter((c) => {
        const pid = c.parent_id || ''
        return !pid || pid === c.id || !ids.has(pid) || typeOf.get(pid) !== c.type
      })
      .sort((a, b) => a.name.localeCompare(b.name))

    const tree: any[] = []
    for (const root of roots) {
      if (!emitted.has(root.id)) tree.push(attach(root))
    }
    // Rede de segurança: qualquer nó que sobrou (ciclo impossível de enraizar)
    // entra como raiz, sem estourar a pilha.
    for (const c of cats) {
      if (!emitted.has(c.id)) tree.push(attach(c))
    }
    return tree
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
                className="h-7 w-7 text-[#024756] hover:bg-[#024756]/10"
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

  const currentCategories = useMemo(
    () => categories.filter((c) => c.type === tab),
    [categories, tab],
  )
  const tree = useMemo(() => buildTree(currentCategories), [currentCategories])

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
              <Label htmlFor="cat-name">Descrição da conta</Label>
              <Input
                id="cat-name"
                name="name"
                defaultValue={editing?.name}
                required
                autoComplete="off"
                placeholder="Ex: 3.01 Receitas Vendas"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-parent">Categoria Pai (Opcional)</Label>
              <Select name="parent_id" defaultValue={parentForNew || undefined}>
                <SelectTrigger id="cat-parent">
                  <SelectValue placeholder="Raiz (Nível 1)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none" className="text-muted-foreground italic">
                    -- Raiz (Nível 1) --
                  </SelectItem>
                  {currentCategories
                    .filter((c) => {
                      if (c.id === editing?.id) return false
                      return !descendantIds(currentCategories, editing?.id ?? '').has(c.id)
                    })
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
            <TabsContent value={tab} className="m-0 border-none outline-none">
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
