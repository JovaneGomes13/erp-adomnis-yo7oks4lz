import { useState, useEffect } from 'react'
import { Plus, Save, Search, Loader2 } from 'lucide-react'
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
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { withCompany } from '@/lib/company'
import { useAuth } from '@/hooks/use-auth'

type Props = {
  supplier?: any
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onSaved?: () => void
}

export function FornecedorFormModal({
  supplier,
  trigger,
  open: controlledOpen,
  onOpenChange,
  onSaved,
}: Props) {
  const { user } = useAuth()
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = isControlled ? onOpenChange! : setInternalOpen
  const { toast } = useToast()
  const [loadingCnpj, setLoadingCnpj] = useState(false)

  const [formData, setFormData] = useState<any>({
    name: '',
    document: '',
    email: '',
    phone: '',
    zip_code: '',
    street: '',
    number: '',
    complement: '',
    city: '',
    state: '',
  })

  useEffect(() => {
    if (supplier && open) {
      setFormData(supplier)
    } else if (!supplier && open) {
      setFormData({
        name: '',
        document: '',
        email: '',
        phone: '',
        zip_code: '',
        street: '',
        number: '',
        complement: '',
        city: '',
        state: '',
      })
    }
  }, [supplier, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev: any) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleCnpjLookup = async () => {
    const cnpjClean = formData.document?.replace(/\D/g, '')
    if (!cnpjClean || cnpjClean.length !== 14) {
      toast({
        title: 'CNPJ Inválido',
        description: 'Digite os 14 dígitos do CNPJ.',
        variant: 'destructive',
      })
      return
    }
    setLoadingCnpj(true)
    try {
      const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpjClean}`)
      const data = await res.json()
      if (data.message) throw new Error(data.message)
      setFormData((prev: any) => ({
        ...prev,
        name: data.nome_fantasia || data.razao_social,
        email: data.email || '',
        phone: data.ddd_telefone_1 || '',
        zip_code: data.cep || '',
        street: data.logradouro || '',
        number: data.numero || '',
        complement: data.complemento || '',
        city: data.municipio || '',
        state: data.uf || '',
      }))
      toast({ title: 'Dados Carregados', description: 'Informações do CNPJ preenchidas.' })
    } catch (error: any) {
      toast({
        title: 'Erro ao buscar CNPJ',
        description: error.message || 'Não foi possível buscar os dados.',
        variant: 'destructive',
      })
    } finally {
      setLoadingCnpj(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name || !formData.document) return

    try {
      if (supplier) {
        await pb.collection('suppliers').update(supplier.id, formData)
        toast({
          title: 'Fornecedor Atualizado',
          description: 'Os dados do fornecedor foram salvos com sucesso.',
        })
      } else {
        await pb.collection('suppliers').create(withCompany({ ...formData, user_id: user?.id }))
        toast({
          title: 'Fornecedor Cadastrado',
          description: 'O novo fornecedor foi adicionado à sua base.',
          className: 'bg-emerald-50 border-emerald-200',
        })
      }
      onSaved?.()
      setOpen(false)
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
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
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{supplier ? 'Editar Fornecedor' : 'Registro de Fornecedor'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>CNPJ *</Label>
              <div className="flex gap-2">
                <Input
                  name="document"
                  required
                  value={formData.document}
                  onChange={handleChange}
                  placeholder="00.000.000/0000-00"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleCnpjLookup}
                  disabled={loadingCnpj}
                >
                  {loadingCnpj ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Razão Social / Nome Fantasia *</Label>
              <Input name="name" required value={formData.name} onChange={handleChange} />
            </div>

            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input name="email" type="email" value={formData.email} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input name="phone" value={formData.phone} onChange={handleChange} />
            </div>

            <div className="col-span-2 pt-2 border-t mt-2">
              <h4 className="text-sm font-medium mb-3">Endereço</h4>
            </div>

            <div className="space-y-2">
              <Label>CEP</Label>
              <Input name="zip_code" value={formData.zip_code} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label>Rua / Logradouro</Label>
              <Input name="street" value={formData.street} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label>Número</Label>
              <Input name="number" value={formData.number} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label>Complemento</Label>
              <Input name="complement" value={formData.complement} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label>Cidade</Label>
              <Input name="city" value={formData.city} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label>Estado (UF)</Label>
              <Input name="state" value={formData.state} onChange={handleChange} />
            </div>
          </div>
          <DialogFooter className="pt-4 border-t mt-4">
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
