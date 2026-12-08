import { useCallback, useEffect, useState } from 'react'
import { pb } from '@/lib/pocketbase/client'
import { getUserCompanyId } from '@/lib/company'
import { useToast } from '@/hooks/use-toast'
import { listCaixas, createCaixa, updateCaixa, type PdvCaixa } from '@/services/pdv-sessions'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Loader2, Plus, Pencil, Vault, Wallet } from 'lucide-react'

type FormState = { nome: string; descricao: string; ativo: boolean }
const emptyForm: FormState = { nome: '', descricao: '', ativo: true }

export function CaixasCadastro() {
  const { toast } = useToast()
  const [caixas, setCaixas] = useState<PdvCaixa[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const data = await listCaixas()
      setCaixas(data)
    } catch (e) {
      console.error(e)
      toast({
        title: 'Erro ao carregar caixas',
        description: getErrorMessage(e),
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
    // realtime: mantém a lista viva se outro terminal editar um caixa.
    // O cleanup DEVE ser uma função síncrona — devolver a Promise do subscribe
    // derruba a página com "destroy is not a function".
    const companyName = 'pdv_caixas'
    const filter = getUserCompanyId() ? `company = "${getUserCompanyId()}"` : ''
    let cancelled = false
    let unsubscribeFn: (() => Promise<void>) | undefined
    try {
      pb.collection(companyName)
        .subscribe('*', () => void load(), { filter })
        .then((fn) => {
          if (cancelled) fn().catch(() => {})
          else unsubscribeFn = fn
        })
        .catch((err) => console.error('subscribe pdv_caixas falhou', err))
    } catch (err) {
      console.error('subscribe pdv_caixas (sync) falhou', err)
    }
    return () => {
      cancelled = true
      if (unsubscribeFn) unsubscribeFn().catch(() => {})
    }
  }, [load])

  const openNew = () => {
    setEditingId(null)
    setForm(emptyForm)
    setError(null)
    setDialogOpen(true)
  }

  const openEdit = (c: PdvCaixa) => {
    setEditingId(c.id)
    setForm({ nome: c.nome, descricao: c.descricao ?? '', ativo: c.ativo !== false })
    setError(null)
    setDialogOpen(true)
  }

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!form.nome.trim()) {
      setError('Informe o nome/número do caixa.')
      return
    }
    setSaving(true)
    try {
      if (editingId) await updateCaixa(editingId, form)
      else await createCaixa(form)
      toast({ title: editingId ? 'Caixa atualizado' : 'Caixa criado' })
      setDialogOpen(false)
      await load()
    } catch (e) {
      // Mensagem real do PocketBase (err.response) em vez de "Failed to...".
      setError(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const toggleAtivo = async (c: PdvCaixa) => {
    try {
      await updateCaixa(c.id, { nome: c.nome, descricao: c.descricao ?? '', ativo: !c.ativo })
      await load()
    } catch (e) {
      toast({
        title: 'Erro ao atualizar caixa',
        description: getErrorMessage(e),
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756]">
            Cadastro de Caixas (PDV)
          </h1>
          <p className="text-muted-foreground">
            Cadastre os terminais de venda da loja. Cada caixa tem sua própria sessão de
            abertura/fechamento.
          </p>
        </div>
        <Button onClick={openNew} className="bg-[#C4510A] text-white hover:bg-[#C4510A]/90">
          <Plus className="mr-2 h-4 w-4" /> Novo caixa
        </Button>
      </div>

      <Card className="border-[#e6e6e6]">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] flex flex-row items-center gap-2 py-4">
          <Vault className="w-5 h-5 text-[#024756]" />
          <CardTitle className="text-base font-medium text-[#024756]">Caixas da loja</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Nome / terminal</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8">
                    <Loader2 className="inline h-5 w-5 animate-spin text-[#024756]" />
                  </TableCell>
                </TableRow>
              )}
              {!loading && caixas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    Nenhum caixa cadastrado. Clique em "Novo caixa" para começar.
                  </TableCell>
                </TableRow>
              )}
              {caixas.map((c) => (
                <TableRow key={c.id} className={c.ativo === false ? 'opacity-60' : ''}>
                  <TableCell className="font-medium text-[#024756]">
                    <span className="inline-flex items-center gap-2">
                      <Wallet className="h-4 w-4 text-[#D96B27]" /> {c.nome}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{c.descricao || '—'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={c.ativo !== false ? 'default' : 'secondary'}
                      className={c.ativo !== false ? 'bg-[#024756]' : ''}
                    >
                      {c.ativo !== false ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(c)}
                        aria-label={`Editar ${c.nome}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={c.ativo !== false}
                          onCheckedChange={() => void toggleAtivo(c)}
                          aria-label={`Ativar/desativar ${c.nome}`}
                        />
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[#024756]">
              {editingId ? 'Editar caixa' : 'Novo caixa'}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Altere os dados do terminal.'
                : 'Cadastre um terminal de venda (caixa) da loja.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="caixa-nome">Nome / número do terminal</Label>
              <Input
                id="caixa-nome"
                value={form.nome}
                onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
                placeholder="Ex.: Caixa Balcão 1"
                autoComplete="off"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="caixa-desc">Descrição</Label>
              <Input
                id="caixa-desc"
                value={form.descricao}
                onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
                placeholder="Ex.: Balcão da frente (impressora Matriz)"
                autoComplete="off"
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="caixa-ativo"
                checked={form.ativo}
                onCheckedChange={(v) => setForm((f) => ({ ...f, ativo: v }))}
              />
              <Label htmlFor="caixa-ativo">Caixa ativo</Label>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#C4510A] text-white hover:bg-[#C4510A]/90"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editingId ? (
                  'Salvar'
                ) : (
                  'Criar caixa'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CaixasCadastro
