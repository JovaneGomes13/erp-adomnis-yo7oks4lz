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
import { useToast } from '@/hooks/use-toast'
import { createCustomer, updateCustomer, CustomerRecord } from '@/services/customers'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { formatBrazilianField, formatCep, formatPhone, withBrMasks } from '@/lib/br-format'
import { lookupCnpj, lookupCep } from '@/lib/cnpj-cep-lookup'
import { MunicipioSelector } from '@/components/shared/MunicipioSelector'

type Props = {
  customer?: CustomerRecord
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Chamado após CRIAR um cliente (retorna o registro criado) — usado pelo atalho de novo cliente do orçamento. */
  onSaved?: (customer: CustomerRecord) => void
}

const emptyForm: Partial<CustomerRecord> = {
  document: '',
  name: '',
  email: '',
  phone: '',
  zip_code: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  ibge_code: '',
  status: 'Ativo',
}

export function ClienteFormModal({
  customer,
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

  const [formData, setFormData] = useState<Partial<CustomerRecord>>(emptyForm)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLookingUpDoc, setIsLookingUpDoc] = useState(false)
  const [isLookingUpCep, setIsLookingUpCep] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (customer && open) {
      setFormData(withBrMasks(customer))
      setFieldErrors({})
    } else if (!customer && open) {
      setFormData(emptyForm)
      setFieldErrors({})
    }
  }, [customer, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
          // Cidade veio do CNPJ: o ibge_code anterior (se houver) pode não
          // corresponder — limpa para o combo IBGE resolver de novo.
          ibge_code: data.city && data.city !== prev.city ? '' : prev.ibge_code,
          phone: formatPhone(data.phone) || prev.phone,
          email: data.email || prev.email,
        }))
        toast({ title: 'Dados encontrados', description: 'Informações preenchidas com sucesso.' })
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
        ibge_code: data.city && data.city !== prev.city ? '' : prev.ibge_code,
      }))
      toast({ title: 'Endereço preenchido', description: `Fonte: ${data.source}.` })
    } finally {
      setIsLookingUpCep(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setFieldErrors({})

    try {
      if (customer) {
        await updateCustomer(customer.id, formData)
        toast({
          title: 'Cliente Atualizado',
          description: 'Os dados do cliente foram salvos com sucesso.',
        })
      } else {
        const created = await createCustomer(formData)
        toast({
          title: 'Cliente Cadastrado',
          description: 'O novo cliente foi adicionado à sua base.',
          className: 'bg-emerald-50 border-emerald-200',
        })
        onSaved?.(created)
      }
      setOpen(false)
    } catch (error: any) {
      const errors = extractFieldErrors(error)
      setFieldErrors(errors)
      if (Object.keys(errors).length === 0) {
        toast({
          title: 'Erro ao salvar',
          description: error.message || 'Verifique os dados informados.',
          variant: 'destructive',
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* Sem trigger quando controlado (uso aninhado, ex.: atalho no orçamento) */}
      {!isControlled &&
        (trigger ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <DialogTrigger asChild>
            <Button className="bg-accent text-white hover:bg-accent/90">
              <Plus className="mr-2 h-4 w-4" /> Novo Cliente
            </Button>
          </DialogTrigger>
        ))}
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{customer ? 'Editar Cliente' : 'Novo Cadastro de Cliente'}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            // Modais aninhados (atalho do orçamento): Enter/Escape não podem
            // borbulhar para o dialog de trás (padrão do OrcamentoFormModal).
            if (e.key === 'Enter' || e.key === 'Escape') e.stopPropagation()
          }}
          className="space-y-4 pt-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="cliente-document">CNPJ / CPF *</Label>
              <div className="flex gap-2">
                <Input
                  id="cliente-document"
                  name="document"
                  required
                  value={formData.document || ''}
                  onChange={handleChange}
                  onBlur={lookupDocument}
                  placeholder="000.000.000-00"
                  className={fieldErrors.document ? 'border-red-500' : ''}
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
              <Label htmlFor="cliente-name">Nome / Razão Social *</Label>
              <Input
                id="cliente-name"
                name="name"
                required
                value={formData.name || ''}
                onChange={handleChange}
                placeholder="Nome completo ou Razão Social"
                className={fieldErrors.name ? 'border-red-500' : ''}
              />
              {fieldErrors.name && <p className="text-xs text-red-500">{fieldErrors.name}</p>}
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="cliente-email">E-mail</Label>
              <Input
                id="cliente-email"
                name="email"
                type="email"
                value={formData.email || ''}
                onChange={handleChange}
                placeholder="contato@empresa.com"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="cliente-phone">Telefone</Label>
              <Input
                id="cliente-phone"
                name="phone"
                value={formData.phone || ''}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="cliente-zip">CEP</Label>
              <div className="flex gap-2">
                <Input
                  id="cliente-zip"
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
              <Label htmlFor="cliente-street">Logradouro</Label>
              <Input
                id="cliente-street"
                name="street"
                value={formData.street || ''}
                onChange={handleChange}
                placeholder="Rua, Avenida, etc."
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="cliente-number">Número</Label>
              <Input
                id="cliente-number"
                name="number"
                value={formData.number || ''}
                onChange={handleChange}
                placeholder="123 ou S/N"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="cliente-complement">Complemento</Label>
              <Input
                id="cliente-complement"
                name="complement"
                value={formData.complement || ''}
                onChange={handleChange}
                placeholder="Sala, Apto, Bloco"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="cliente-neighborhood">Bairro</Label>
              <Input
                id="cliente-neighborhood"
                name="neighborhood"
                value={formData.neighborhood || ''}
                onChange={handleChange}
                placeholder="Ex: Centro"
              />
            </div>

            {/* 0.0.360 — UF + Município pesquisável (MESMO combo de Minha
                Empresa): escolhe na tabela IBGE e salva customers.ibge_code —
                o código que a NFe usa no <cMun> do destinatário (a pendência
                "município sem código IBGE" do checklist some com ele). */}
            <div className="col-span-2 space-y-2">
              <MunicipioSelector
                uf={formData.state || ''}
                cidade={formData.city || ''}
                ibgeCode={formData.ibge_code || ''}
                ufId="cliente-state"
                cidadeId="cliente-city"
                ufAriaLabel="UF do cliente"
                cidadeAriaLabel="Município do cliente (busca na tabela IBGE)"
                onChange={(v) => {
                  setFormData((prev) => ({
                    ...prev,
                    state: v.uf,
                    city: v.cidade,
                    ibge_code: v.ibgeCode,
                  }))
                  setFieldErrors((prev) => ({ ...prev, city: '', state: '' }))
                }}
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="cliente-status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(val) => setFormData((p) => ({ ...p, status: val as any }))}
              >
                <SelectTrigger id="cliente-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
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
              Salvar Cliente
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
