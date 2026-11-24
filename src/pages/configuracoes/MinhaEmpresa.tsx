import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { getMyCompany, updateMyCompany } from '@/services/companies'
import type { CompanyInfo } from '@/hooks/use-auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { Building2 } from 'lucide-react'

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
 * MULTI-EMPRESA — "Minha empresa": nome e CNPJ da empresa do usuário logado.
 * Sem seletor de múltiplas empresas: cada usuário pertence a UMA empresa.
 */
export default function MinhaEmpresa() {
  const { companyId, setCompany } = useAuth()
  const { toast } = useToast()
  const [form, setForm] = useState<CompanyInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getMyCompany().then((c) => {
      setForm(c)
      setLoading(false)
    })
  }, [])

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
        email: form.email,
        endereco: form.endereco,
        im: form.im,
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

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" /> Dados da empresa
          </CardTitle>
          <CardDescription>
            Nome e CNPJ exibidos nos documentos e usados na organização dos dados.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!form ? (
            <p className="text-sm text-muted-foreground">
              Seu usuário ainda não está vinculado a uma empresa. Faça login novamente — o sistema
              cria e vincula a empresa automaticamente.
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
    </div>
  )
}
