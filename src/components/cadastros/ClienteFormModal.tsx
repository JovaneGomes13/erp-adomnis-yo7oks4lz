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
import { addCustomer, updateCustomer, Customer } from '@/stores/useContactStore'
import { useToast } from '@/hooks/use-toast'

type Props = {
  customer?: Customer
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ClienteFormModal({ customer, trigger, open: controlledOpen, onOpenChange }: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = isControlled ? onOpenChange! : setInternalOpen
  const { toast } = useToast()

  const [formData, setFormData] = useState<Partial<Customer>>({
    nome: '',
    documento: '',
    email: '',
    telefone: '',
    cidade: '',
    endereco: '',
    status: 'Ativo',
  })

  useEffect(() => {
    if (customer && open) {
      setFormData(customer)
    } else if (!customer && open) {
      setFormData({
        nome: '',
        documento: '',
        email: '',
        telefone: '',
        cidade: '',
        endereco: '',
        status: 'Ativo',
      })
    }
  }, [customer, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.nome || !formData.documento) return

    if (customer) {
      updateCustomer(customer.id, formData)
      toast({
        title: 'Cliente Atualizado',
        description: 'Os dados do cliente foram salvos com sucesso.',
      })
    } else {
      addCustomer(formData as Omit<Customer, 'id'>)
      toast({
        title: 'Cliente Cadastrado',
        description: 'O novo cliente foi adicionado à sua base.',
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
          <Button className="bg-accent text-white hover:bg-accent/90">
            <Plus className="mr-2 h-4 w-4" /> Novo Cliente
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{customer ? 'Editar Cliente' : 'Novo Cadastro de Cliente'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>Nome / Razão Social *</Label>
              <Input
                name="nome"
                required
                value={formData.nome}
                onChange={handleChange}
                placeholder="Nome completo ou Razão Social"
              />
            </div>
            <div className="space-y-2">
              <Label>CPF / CNPJ *</Label>
              <Input
                name="documento"
                required
                value={formData.documento}
                onChange={handleChange}
                placeholder="000.000.000-00"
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
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="contato@empresa.com"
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
              <Label>Endereço Completo</Label>
              <Input
                name="endereco"
                value={formData.endereco}
                onChange={handleChange}
                placeholder="Rua, Número, Bairro"
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label>Cidade - UF</Label>
              <Input
                name="cidade"
                value={formData.cidade}
                onChange={handleChange}
                placeholder="Ex: São Paulo - SP"
              />
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-[#024756] hover:bg-[#024756]/90 text-white">
              <Save className="mr-2 h-4 w-4" /> Salvar Cliente
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
