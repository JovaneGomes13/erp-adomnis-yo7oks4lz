import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { withCompanyFilter, withCompany } from '@/lib/company'

export default function Vendedores() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [sellers, setSellers] = useState<any[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)

  const loadData = async () => {
    try {
      const data = await pb.collection('sellers').getFullList({
        sort: '-created',
        filter: withCompanyFilter(),
      })
      setSellers(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('sellers', loadData)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const data = {
      user_id: user?.id,
      name: fd.get('name'),
      email: fd.get('email'),
      phone: fd.get('phone'),
      commission_percentage: Number(fd.get('commission_percentage') || 0),
    }
    try {
      if (editingId) {
        await pb.collection('sellers').update(editingId, data)
        toast({ title: 'Vendedor atualizado' })
      } else {
        await pb.collection('sellers').create(withCompany(data))
        toast({ title: 'Vendedor cadastrado' })
      }
      setOpen(false)
      setEditingId(null)
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Deseja excluir este vendedor?')) {
      try {
        await pb.collection('sellers').delete(id)
        toast({ title: 'Vendedor excluído' })
      } catch (err: any) {
        toast({ title: 'Erro', description: err.message, variant: 'destructive' })
      }
    }
  }

  const openEdit = (seller: any) => {
    setEditingId(seller.id)
    setOpen(true)
    setTimeout(() => {
      ;(document.getElementById('name') as HTMLInputElement).value = seller.name
      ;(document.getElementById('email') as HTMLInputElement).value = seller.email
      ;(document.getElementById('phone') as HTMLInputElement).value = seller.phone
      ;(document.getElementById('commission_percentage') as HTMLInputElement).value =
        seller.commission_percentage
    }, 50)
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <Users className="w-6 h-6" /> Vendedores
          </h1>
          <p className="text-muted-foreground">Gerencie sua equipe de vendas e comissionamento.</p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o)
            if (!o) setEditingId(null)
          }}
        >
          <DialogTrigger asChild>
            <Button className="bg-[#024756] text-white hover:bg-[#024756]/90">
              <Plus className="w-4 h-4 mr-2" /> Novo Vendedor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Editar Vendedor' : 'Novo Vendedor'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input id="email" name="email" type="email" />
              </div>
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input id="phone" name="phone" />
              </div>
              <div className="space-y-2">
                <Label>Comissão (%)</Label>
                <Input
                  id="commission_percentage"
                  name="commission_percentage"
                  type="number"
                  step="0.01"
                  required
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-[#024756] text-white">
                  Salvar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead className="text-right">Comissão</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sellers.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium text-[#024756]">{s.name}</TableCell>
                  <TableCell>{s.email || '-'}</TableCell>
                  <TableCell>{s.phone || '-'}</TableCell>
                  <TableCell className="text-right">{s.commission_percentage}%</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(s)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-rose-500"
                      onClick={() => handleDelete(s.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {sellers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhum vendedor cadastrado.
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
