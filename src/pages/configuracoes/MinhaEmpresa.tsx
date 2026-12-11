import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { getMyCompany, updateMyCompany } from '@/services/companies'
import type { CompanyInfo } from '@/hooks/use-auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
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
              <div className="space-y-2">
                <Label htmlFor="company-endereco">Endereço</Label>
                <Input
                  id="company-endereco"
                  value={form.endereco ?? ''}
                  onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                />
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
