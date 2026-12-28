import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { getMyCompany, updateMyCompany } from '@/services/companies'
import type { CompanyInfo } from '@/hooks/use-auth'
import { getMunicipios, UF_OPTIONS, type MunicipioIBGE } from '@/services/ibge-municipios'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Check, ChevronsUpDown, Search, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { lookupCep } from '@/lib/cnpj-cep-lookup'
import { formatCep } from '@/lib/br-format'
import NfseCertificadoA1Section from '@/components/configuracoes/NfseCertificadoA1Section'
import MeiInvitesSection from '@/components/configuracoes/MeiInvitesSection'
import { companyProfileOf } from '@/services/mei'
import { Building2, AlertTriangle } from 'lucide-react'

const fmtCnpj = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 14)
  if (d.length <= 11) return d
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')
}

/**
 * MULTI-EMPRESA — "Minha empresa": dados da empresa do usuário logado.
 * Sem seletor de múltiplas empresas: cada usuário pertence a UMA empresa.
 *
 * A leitura observa o auth context (users.company resolvido APÓS o
 * auto-login): enquanto o contexto carrega, a tela mostra "carregando" e
 * só depois decide entre exibir os dados ou "sem empresa vinculada".
 */
export default function MinhaEmpresa() {
  const { company, companyId, setCompany, loading: authLoading } = useAuth()
  const { toast } = useToast()
  const [form, setForm] = useState<CompanyInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [retry, setRetry] = useState(0)
  // MUNICÍPIO DO EMITENTE — lista IBGE da UF escolhida (BrasilAPI, mesma fonte
  // do hook NFe); estado do combobox pesquisável abaixo.
  const [municipios, setMunicipios] = useState<MunicipioIBGE[]>([])
  const [municipiosLoading, setMunicipiosLoading] = useState(false)
  const [cidadeOpen, setCidadeOpen] = useState(false)
  const ufSelecionada = (form?.state || '').trim().toUpperCase()
  // CEP DO EMITENTE (NFe enderEmit/CEP) — mesmo padrão do ClienteFormModal:
  // digitar o CEP (máscara 00000-000) e sair do campo preenche logradouro,
  // bairro e cidade automaticamente (ViaCEP → BrasilAPI, cnpj-cep-lookup.ts).
  const [cepLookingUp, setCepLookingUp] = useState(false)

  const buscarCepEmpresa = async (rawCep?: string) => {
    if (!form) return
    const cep = (rawCep ?? form.zip ?? '').replace(/\D/g, '')
    if (!cep || cep.length !== 8) return
    setCepLookingUp(true)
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
      setForm((prev) =>
        prev
          ? {
              ...prev,
              endereco: data.street || prev.endereco,
              neighborhood: data.neighborhood || prev.neighborhood,
              // A cidade/UF voltam para o combobox IBGE (ibge_code é resolvido
              // na emissão, ou o usuário re-seleciona o município).
              city: data.city || prev.city,
              state: data.state || prev.state,
              ibge_code: data.city === prev.city ? prev.ibge_code : '',
            }
          : prev,
      )
      toast({ title: 'Endereço preenchido', description: `Fonte: ${data.source}.` })
    } finally {
      setCepLookingUp(false)
    }
  }

  useEffect(() => {
    if (!ufSelecionada) {
      setMunicipios([])
      return
    }
    let cancelled = false
    setMunicipiosLoading(true)
    getMunicipios(ufSelecionada)
      .then((list) => {
        if (!cancelled) setMunicipios(list)
      })
      .catch(() => {
        if (!cancelled) setMunicipios([])
      })
      .finally(() => {
        if (!cancelled) setMunicipiosLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [ufSelecionada])

  useEffect(() => {
    if (authLoading) return // aguarda o auto-login terminar
    let cancelled = false
    setLoading(true)
    setError(null)
    getMyCompany(companyId)
      .then((c) => {
        if (cancelled) return
        setForm(c)
        setLoading(false)
      })
      .catch((e) => {
        if (cancelled) return
        setForm(null)
        setError(e?.message ?? 'Erro ao carregar a empresa')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [companyId, authLoading, retry])

  const handleSave = async () => {
    if (!form || !companyId) return
    if (!form.name.trim()) {
      toast({ title: 'Informe o nome da empresa', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const updated = await updateMyCompany(companyId, {
        name: form.name,
        cnpj: form.cnpj,
        email: form.email ?? '',
        phone: form.phone ?? '',
        endereco: form.endereco ?? '',
        im: form.im ?? '',
        city: form.city ?? '',
        state: form.state ?? '',
        ibge_code: form.ibge_code ?? '',
        neighborhood: form.neighborhood ?? '',
        address_number: form.address_number ?? '',
        zip: (form.zip ?? '').replace(/\D/g, ''),
      })
      setForm(updated)
      setCompany(updated)
      toast({ title: 'Dados da empresa atualizados' })
    } catch (e: any) {
      toast({
        title: 'Erro ao salvar a empresa',
        description: e?.message ?? String(e),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-6 text-sm text-muted-foreground">Carregando empresa...</div>
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Minha empresa</h1>
        <p className="text-sm text-muted-foreground">
          Dados da empresa vinculada ao seu usuário. Toda a operação do ERP (financeiro, estoque,
          vendas e notas) pertence a esta empresa.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive max-w-xl">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Não foi possível carregar os dados da empresa.</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto shrink-0"
            onClick={() => setRetry((r) => r + 1)}
          >
            Tentar novamente
          </Button>
        </div>
      )}

      {!error && !loading && !authLoading && !companyId && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400 max-w-xl">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Sessão sem empresa vinculada.</p>
            <p className="text-xs mt-0.5">
              O usuário autenticado não tem empresa associada. Faça logout/login novamente para
              atualizar a sessão. Se persistir, contate o suporte — o vínculo é gravado no cadastro
              do usuário.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto shrink-0"
            onClick={() => setRetry((r) => r + 1)}
          >
            Recarregar
          </Button>
        </div>
      )}

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" /> Dados da empresa
          </CardTitle>
          <CardDescription>
            Nome, CNPJ, IM e contatos exibidos nos documentos e usados na organização dos dados.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!form ? (
            <p className="text-sm text-muted-foreground">
              Seu usuário ainda não está vinculado a uma empresa. Faça login novamente — o
              assistente &quot;Criar minha empresa&quot; permite criar e vincular a sua.
            </p>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                handleSave()
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="company-name">Nome da empresa</Label>
                <Input
                  id="company-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Razão social ou nome fantasia"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-cnpj">CNPJ</Label>
                <Input
                  id="company-cnpj"
                  value={form.cnpj}
                  onChange={(e) => setForm({ ...form, cnpj: fmtCnpj(e.target.value) })}
                  placeholder="00.000.000/0000-00"
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-im">Inscrição municipal</Label>
                <Input
                  id="company-im"
                  value={form.im ?? ''}
                  onChange={(e) => setForm({ ...form, im: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-email">E-mail</Label>
                <Input
                  id="company-email"
                  type="email"
                  value={form.email ?? ''}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-phone">Telefone</Label>
                <Input
                  id="company-phone"
                  value={form.phone ?? ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(00) 00000-0000"
                />
              </div>
              {/* ENDEREÇO DO EMITENTE (NFe enderEmit): CEP/Logradouro/Número/
                  Bairro — gravados em companies.zip/address_number/neighborhood
                  (migration 0088). O campo legado "Endereço" (texto livre com
                  "rua, nº, bairro") continua como último recurso da cascata do
                  hook; os campos estruturados têm prioridade. */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="company-zip">CEP</Label>
                  <div className="flex gap-2">
                    <Input
                      id="company-zip"
                      value={formatCep(form.zip ?? '')}
                      onChange={(e) =>
                        setForm({ ...form, zip: e.target.value.replace(/\D/g, '').slice(0, 8) })
                      }
                      onBlur={() => void buscarCepEmpresa()}
                      placeholder="00000-000"
                      inputMode="numeric"
                      autoComplete="postal-code"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Buscar endereço pelo CEP"
                      onClick={() => void buscarCepEmpresa()}
                      disabled={cepLookingUp}
                    >
                      {cepLookingUp ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-address-number">Número</Label>
                  <Input
                    id="company-address-number"
                    value={form.address_number ?? ''}
                    onChange={(e) => setForm({ ...form, address_number: e.target.value })}
                    placeholder="123 ou S/N"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-endereco">Logradouro</Label>
                  <Input
                    id="company-endereco"
                    value={form.endereco ?? ''}
                    onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                    placeholder="Rua, Avenida, etc."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-neighborhood">Bairro</Label>
                  <Input
                    id="company-neighborhood"
                    value={form.neighborhood ?? ''}
                    onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                    placeholder="Ex: Centro"
                  />
                </div>
              </div>
              {/* MUNICÍPIO DO EMITENTE (NFe cMunFG/cMun): UF + município com
                  busca na tabela IBGE; salvos em companies.city/state/ibge_code.
                  Sem UF (ou falha de rede) o campo vira digitação livre — nunca
                  bloqueia o cadastro. */}
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <div className="space-y-2">
                  <Label htmlFor="company-uf">UF</Label>
                  <Select
                    value={ufSelecionada}
                    onValueChange={(v) => {
                      // Trocou a UF: o município pertence à lista nova — limpa
                      // cidade e código IBGE, exceto se já batem na lista nova.
                      setForm({ ...form, state: v, city: '', ibge_code: '' })
                    }}
                  >
                    <SelectTrigger id="company-uf" aria-label="UF da empresa">
                      <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent className="max-h-64">
                      {UF_OPTIONS.map((uf) => (
                        <SelectItem key={uf.value} value={uf.value}>
                          {uf.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-city">Município</Label>
                  <Popover open={cidadeOpen} onOpenChange={setCidadeOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={cidadeOpen}
                        aria-label="Município da empresa (busca na tabela IBGE)"
                        className="w-full justify-between font-normal bg-background"
                      >
                        <span className="truncate">
                          {form.city?.trim() ? form.city : 'Selecione o município...'}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="min-w-[260px] w-[min(24rem,calc(100vw-2rem))] p-0"
                      align="start"
                    >
                      <Command>
                        <CommandInput placeholder="Buscar município..." />
                        <CommandList>
                          <CommandEmpty>
                            {municipiosLoading
                              ? 'Carregando municípios...'
                              : ufSelecionada
                                ? 'Nenhum município encontrado.'
                                : 'Selecione a UF primeiro.'}
                          </CommandEmpty>
                          <CommandGroup>
                            {municipios.map((m) => (
                              <CommandItem
                                key={m.codigo_ibge}
                                value={m.nome}
                                onSelect={() => {
                                  // 0.0.352 — cmdk >= 1.0: onSelect vem
                                  // case-sensitive/normalizado; fecha sobre a
                                  // OPTION do map (nome + código IBGE reais).
                                  setForm({ ...form, city: m.nome, ibge_code: m.codigo_ibge })
                                  setCidadeOpen(false)
                                }}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4',
                                    form.city === m.nome ? 'opacity-100' : 'opacity-0',
                                  )}
                                />
                                {m.nome}
                                <span className="ml-auto text-xs text-muted-foreground">
                                  {m.codigo_ibge}
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {form.city?.trim() && (
                    <p className="text-xs text-muted-foreground">
                      {form.ibge_code?.trim()
                        ? `Código IBGE: ${form.ibge_code}`
                        : 'Código IBGE será resolvido na emissão da NFe.'}
                    </p>
                  )}
                </div>
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* NFS-e — Certificado Digital A1 (Parte 1: cadastro/upload por empresa).
          Isolado: nada aqui toca saldos, conciliação, títulos, estoque, PDV ou
          vendas — só a coleção nova nfse_certificates (migration 0058). */}
      {form && companyId && (
        <section id="nfse-certificado-a1" aria-label="NFS-e — Certificado Digital A1">
          <h2 className="mb-2 text-lg font-semibold">NFS-e</h2>
          <NfseCertificadoA1Section companyId={companyId} />
        </section>
      )}

      {/* MODO MEI — Convites visíveis para os DOIS perfis (decisão do usuário:
          o MEI também indica o ERP a um amigo via link). Muda só a apresentação:
          'completa' = "Convites MEI" (dono convida clientes); 'mei' =
          "Convide um amigo". Mesma coleção mei_invites, mesma lógica. */}
      {companyId && form && (
        <section
          aria-label={companyProfileOf(form) === 'mei' ? 'Convide um amigo' : 'Convites MEI'}
        >
          <h2 className="mb-2 text-lg font-semibold">
            {companyProfileOf(form) === 'mei' ? 'Convide um amigo' : 'Convites MEI'}
          </h2>
          <MeiInvitesSection variant={companyProfileOf(form)} />
        </section>
      )}
    </div>
  )
}
