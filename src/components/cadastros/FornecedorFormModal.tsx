import { useState, useEffect, useRef } from 'react'
import { Plus, Save, Loader2, Search } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { createSupplier, updateSupplier, emptySupplier, SupplierRecord } from '@/services/suppliers'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { formatBrazilianField, formatCep, formatPhone, withBrMasks } from '@/lib/br-format'
import { lookupCnpj, lookupCep } from '@/lib/cnpj-cep-lookup'

type Props = {
  supplier?: SupplierRecord
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onSaved?: () => void
}

/** Mesmo padrão do ClienteFormModal: CNPJ/CPF + CEP com busca automática. */
export function FornecedorFormModal({
  supplier,
  trigger,
  open: controlledOpen,
  onOpenChange,
  onSaved,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = isControlled ? onOpenChange! : setInternalOpen
  const { toast } = useToast()

  const [formData, setFormData] = useState<Partial<SupplierRecord>>(emptySupplier)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLookingUpDoc, setIsLookingUpDoc] = useState(false)
  const [isLookingUpCep, setIsLookingUpCep] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (supplier && open) {
      setFormData(withBrMasks(supplier))
      setFieldErrors({})
    } else if (!supplier && open) {
      setFormData(emptySupplier)
      setFieldErrors({})
    }
  }, [supplier, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name } = e.target
    const value = formatBrazilianField(name, e.target.value)
    // CEP recém-completado (8 dígitos) dispara a busca automática do endereço
    const completesCep =
      name === 'zip_code' &&
      value.replace(/\D/g, '').length === 8 &&
      (formData.zip_code ?? '').replace(/\D/g, '').length !== 8
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (completesCep) void buscarCep(value)
  }

  const lastDocLookedUp = useRef('')

  const lookupDocument = async () => {
    const doc = formData.document?.replace(/\D/g, '')
    if (!doc) return

    if (doc.length === 14) {
      // Evita reconsultar o mesmo CNPJ a cada blur/enter sem edição
      if (doc === lastDocLookedUp.current && formData.name) return
      lastDocLookedUp.current = doc
      setIsLookingUpDoc(true)
      try {
        const result = await lookupCnpj(doc)
        if (!result.ok) {
          toast({
            title: result.reason === 'not_found' ? 'CNPJ não encontrado' : 'Erro na busca',
            description:
              result.reason === 'not_found'
                ? 'Verifique o número digitado.'
                : 'Não foi possível consultar o CNPJ agora. Tente novamente.',
            variant: 'destructive',
          })
          return
        }
        const data = result.data
        setFormData((prev) => ({
          ...prev,
          name: data.legal_name || data.trade_name || prev.name,
          zip_code: data.zip_code ? formatCep(data.zip_code) : prev.zip_code,
          street: data.street || prev.street,
          number: data.number || prev.number,
          complement: data.complement || prev.complement,
          neighborhood: data.neighborhood || prev.neighborhood,
          city: data.city || prev.city,
          state: data.state || prev.state,
          phone: formatPhone(data.phone) || prev.phone,
          email: data.email || prev.email,
        }))
        toast({ title: 'Dados encontrados', description: 'Informações preenchidas com sucesso.' })
      } catch {
        toast({
          title: 'Erro na busca',
          description: 'Não foi possível consultar o CNPJ.',
          variant: 'destructive',
        })
      } finally {
        setIsLookingUpDoc(false)
      }
    } else if (doc.length === 11) {
      toast({
        title: 'Busca automática indisponível para CPF',
        description: 'Por favor, preencha os dados manualmente.',
      })
    }
  }

  // buscarCep (e não lookupCep): o nome local não pode sombrear o lookupCep
  // importado de cnpj-cep-lookup.ts — antes, a chamada interna caia na própria
  // função local (recursão infinita) e o endereço nunca era preenchido.
  const buscarCep = async (rawCep?: string) => {
    const cep = (rawCep ?? formData.zip_code ?? '').replace(/\D/g, '')
    if (!cep || cep.length !== 8) return

    setIsLookingUpCep(true)
    try {
      const result = await lookupCep(cep)
      if (!result.ok) {
        toast({
          title: result.reason === 'not_found' ? 'CEP não encontrado' : 'Erro na busca de CEP',
          description:
            result.reason === 'not_found'
              ? 'Verifique o CEP digitado.'
              : 'Não foi possível consultar o CEP agora. Tente novamente.',
          variant: 'destructive',
        })
        return
      }
      const data = result.data
      setFormData((prev) => ({
        ...prev,
        street: data.street || prev.street,
        neighborhood: data.neighborhood || prev.neighborhood,
        city: data.city || prev.city,
        state: data.state || prev.state,
      }))
    } finally {
      setIsLookingUpCep(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setFieldErrors({})

    try {
      if (supplier) {
        await updateSupplier(supplier.id, formData)
        toast({
          title: 'Fornecedor Atualizado',
          description: 'Os dados do fornecedor foram salvos com sucesso.',
        })
      } else {
        await createSupplier(formData)
        toast({
          title: 'Fornecedor Cadastrado',
          description: 'O novo fornecedor foi adicionado à sua base.',
          className: 'bg-emerald-50 border-emerald-200',
        })
      }
      onSaved?.()
      setOpen(false)
    } catch (error: any) {
      const errors = extractFieldErrors(error)
      setFieldErrors(errors)
      if (Object.keys(errors).length === 0) {
        toast({
          title: 'Erro ao salvar',
          description: error?.message || 'Verifique os dados informados.',
          variant: 'destructive',
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const err = (field: string) => (fieldErrors[field] ? 'border-red-500' : '')

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled &&
        (trigger ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <DialogTrigger asChild>
            <Button className="bg-[#024756] text-white hover:bg-[#024756]/90">
              <Plus className="mr-2 h-4 w-4" /> Novo Fornecedor
            </Button>
          </DialogTrigger>
        ))}
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {supplier ? 'Editar Fornecedor' : 'Novo Cadastro de Fornecedor'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-document">CNPJ / CPF *</Label>
              <div className="flex gap-2">
                <Input
                  id="fornecedor-document"
                  name="document"
                  required
                  value={formData.document || ''}
                  onChange={handleChange}
                  onBlur={lookupDocument}
                  placeholder="00.000.000/0000-00"
                  className={err('document')}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Buscar dados pelo CNPJ"
                  onClick={lookupDocument}
                  disabled={isLookingUpDoc}
                >
                  {isLookingUpDoc ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {fieldErrors.document && (
                <p className="text-xs text-red-500">{fieldErrors.document}</p>
              )}
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-name">Nome / Razão Social *</Label>
              <Input
                id="fornecedor-name"
                name="name"
                required
                value={formData.name || ''}
                onChange={handleChange}
                placeholder="Nome completo ou Razão Social"
                className={err('name')}
              />
              {fieldErrors.name && <p className="text-xs text-red-500">{fieldErrors.name}</p>}
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-contact_name">Pessoa de contato</Label>
              <Input
                id="fornecedor-contact_name"
                name="contact_name"
                value={formData.contact_name || ''}
                onChange={handleChange}
                placeholder="Nome do contato comercial"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-phone">Telefone</Label>
              <Input
                id="fornecedor-phone"
                name="phone"
                value={formData.phone || ''}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-email">E-mail</Label>
              <Input
                id="fornecedor-email"
                name="email"
                type="email"
                value={formData.email || ''}
                onChange={handleChange}
                placeholder="contato@empresa.com"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-zip">CEP</Label>
              <div className="flex gap-2">
                <Input
                  id="fornecedor-zip"
                  name="zip_code"
                  value={formData.zip_code || ''}
                  onChange={handleChange}
                  onBlur={() => void buscarCep()}
                  placeholder="00000-000"
                  inputMode="numeric"
                  autoComplete="postal-code"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Buscar endereço pelo CEP"
                  onClick={() => void buscarCep()}
                  disabled={isLookingUpCep}
                >
                  {isLookingUpCep ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-street">Logradouro</Label>
              <Input
                id="fornecedor-street"
                name="street"
                value={formData.street || ''}
                onChange={handleChange}
                placeholder="Rua, Avenida, etc."
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-number">Número</Label>
              <Input
                id="fornecedor-number"
                name="number"
                value={formData.number || ''}
                onChange={handleChange}
                placeholder="123 ou S/N"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-complement">Complemento</Label>
              <Input
                id="fornecedor-complement"
                name="complement"
                value={formData.complement || ''}
                onChange={handleChange}
                placeholder="Sala, Apto, Bloco"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-neighborhood">Bairro</Label>
              <Input
                id="fornecedor-neighborhood"
                name="neighborhood"
                value={formData.neighborhood || ''}
                onChange={handleChange}
                placeholder="Ex: Centro"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-city">Cidade</Label>
              <Input
                id="fornecedor-city"
                name="city"
                value={formData.city || ''}
                onChange={handleChange}
                placeholder="Ex: São Paulo"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-state">Estado</Label>
              <Input
                id="fornecedor-state"
                name="state"
                value={formData.state || ''}
                onChange={handleChange}
                placeholder="SP"
                maxLength={2}
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="fornecedor-address">Endereço (referência)</Label>
              <Input
                id="fornecedor-address"
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
                placeholder="Ponto de referência ou endereço resumido"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(val) =>
                  setFormData((p) => ({ ...p, status: val as SupplierRecord['status'] }))
                }
              >
                <SelectTrigger id="fornecedor-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="fornecedor-notes">Observação</Label>
              <Textarea
                id="fornecedor-notes"
                name="notes"
                value={formData.notes || ''}
                onChange={handleChange}
                placeholder="Observações internas sobre o fornecedor"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[#024756] hover:bg-[#024756]/90 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Salvar Fornecedor
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
