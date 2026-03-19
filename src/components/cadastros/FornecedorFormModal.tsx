import { useState, useEffect } from 'react'
import { Plus, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { addSupplier, updateSupplier, Supplier } from '@/stores/useContactStore'
import { useToast } from '@/hooks/use-toast'

type Props = {
  supplier?: Supplier
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function FornecedorFormModal({
  supplier,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = isControlled ? onOpenChange! : setInternalOpen
  const { toast } = useToast()

  const [formData, setFormData] = useState<Partial<Supplier>>({
    razaoSocial: '',
    nomeFantasia: '',
    cnpj: '',
    contato: '',
    email: '',
    telefone: '',
    categoria: '',
    status: 'Ativo',
  })

  useEffect(() => {
    if (supplier && open) {
      setFormData(supplier)
    } else if (!supplier && open) {
      setFormData({
        razaoSocial: '',
        nomeFantasia: '',
        cnpj: '',
        contato: '',
        email: '',
        telefone: '',
        categoria: '',
        status: 'Ativo',
      })
    }
  }, [supplier, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.razaoSocial || !formData.cnpj) return

    if (supplier) {
      updateSupplier(supplier.id, formData)
      toast({
        title: 'Fornecedor Atualizado',
        description: 'Os dados do fornecedor foram salvos com sucesso.',
      })
    } else {
      addSupplier(formData as Omit<Supplier, 'id'>)
      toast({
        title: 'Fornecedor Cadastrado',
        description: 'O novo fornecedor foi adicionado à sua base.',
        className: 'bg-emerald-50 border-emerald-200',
      })
    }
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button className="bg-[#024756] text-white hover:bg-[#024756]/90">
            <Plus className="mr-2 h-4 w-4" /> Novo Fornecedor
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {supplier ? 'Editar Fornecedor' : 'Registro Manual de Fornecedor'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>Razão Social *</Label>
              <Input
                name="razaoSocial"
                required
                value={formData.razaoSocial}
                onChange={handleChange}
                placeholder="Nome da empresa no CNPJ"
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label>Nome Fantasia</Label>
              <Input
                name="nomeFantasia"
                value={formData.nomeFantasia}
                onChange={handleChange}
                placeholder="Nome conhecido"
              />
            </div>
            <div className="space-y-2">
              <Label>CNPJ / CPF *</Label>
              <Input
                name="cnpj"
                required
                value={formData.cnpj}
                onChange={handleChange}
                placeholder="00.000.000/0000-00"
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(val) => setFormData((p) => ({ ...p, status: val as any }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-2">
              <Label>Pessoa de Contato</Label>
              <Input
                name="contato"
                value={formData.contato}
                onChange={handleChange}
                placeholder="Nome do representante / vendedor"
              />
            </div>
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="vendas@fornecedor.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input
                name="telefone"
                value={formData.telefone}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label>Categoria do Fornecedor</Label>
              <Input
                name="categoria"
                value={formData.categoria}
                onChange={handleChange}
                placeholder="Ex: Serviços, Mercadorias, Tecnologia..."
              />
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-[#024756] hover:bg-[#024756]/90 text-white">
              <Save className="mr-2 h-4 w-4" /> Salvar Fornecedor
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
