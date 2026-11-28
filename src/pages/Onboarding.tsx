import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Store, Wrench, Layers, CheckCircle2, Loader2, RefreshCw } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { resolveCompanyId } from '@/services/companies'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { formatCnpj, isValidCnpj, createCompanyOnboarding } from '@/services/onboarding'
import type { CompanyType } from '@/services/onboarding'

/**
 * FASE 1 DO ONBOARDING — assistente "Criar minha empresa".
 *
 * Rota dedicada /onboarding (FORA do Layout padrão: usuários sem empresa
 * vinculada não têm menu/saldo para exibir). O guard do App.tsx redireciona
 * para cá APENAS quando users.company está vazio — quem já tem empresa segue
 * o fluxo atual intacto (nunca vê esta tela).
 *
 * CNPJ: aceita vazio ou dígitos inválidos (não bloqueia demo), com aviso.
 * Duplo clique: botão com spinner + guard `submitting` e, no serviço, proteção
 * por re-vínculo idempotente (usuário já vinculado → segue com a empresa dele).
 */

const TIPOS: { value: CompanyType; label: string; hint: string; icon: typeof Store }[] = [
  { value: 'comercio', label: 'Comércio', hint: 'Venda de produtos / mercadorias', icon: Store },
  { value: 'servicos', label: 'Serviços', hint: 'Prestação de serviços (NFS-e)', icon: Wrench },
  { value: 'ambos', label: 'Ambos', hint: 'Comércio e serviços', icon: Layers },
]

export default function Onboarding() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [companyType, setCompanyType] = useState<CompanyType>('comercio')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Vínculo pendente no registro do usuário (duplo clique venceu a corrida):
  // o formulário sai de cena — não há como criar empresa duas vezes.
  const pendingCompany = resolveCompanyId(pb.authStore.record)

  const cnpjWarn = cnpj.length > 0 && !isValidCnpj(cnpj)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    if (!name.trim()) {
      setError('Informe o nome da empresa')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await createCompanyOnboarding({ name, cnpj, companyType })
      // Sessão já atualizada (authRefresh) — a home abre com a empresa ativa.
      navigate('/', { replace: true })
    } catch (err: any) {
      console.error('Onboarding: falha ao criar a empresa', err)
      setError(err?.message || 'Não foi possível criar a empresa. Tente novamente.')
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-muted/30 px-4 py-10">
      <Card className="w-full max-w-lg shadow-md border-[#e6e6e6]">
        <CardContent className="pt-8 pb-8 px-6 sm:px-8 space-y-6">
          <div className="flex flex-col items-center text-center gap-3">
            <div className="h-14 w-14 rounded-full bg-[#024756]/10 flex items-center justify-center">
              <Building2 className="w-7 h-7 text-[#024756]" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-[#024756] tracking-tight">
              Criar minha empresa
            </h1>
            <p className="text-sm text-muted-foreground">
              Falta só um passo para começar: informe os dados da sua empresa para configurar o ERP.
            </p>
          </div>

          {pendingCompany ? (
            <div className="flex flex-col items-center gap-4 text-center py-4">
              <p className="text-sm text-muted-foreground">
                Sua empresa já está vinculada, mas não conseguimos carregá-la. Atualize a página ou
                tente entrar novamente.
              </p>
              <Button type="button" variant="outline" onClick={() => window.location.reload()}>
                <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
                Recarregar
              </Button>
            </div>
          ) : (
            <form noValidate onSubmit={onSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="onb-name">
                  Nome da empresa <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="onb-name"
                  name="organization"
                  type="text"
                  autoComplete="organization"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Padaria do João LTDA"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="onb-cnpj">CNPJ (opcional)</Label>
                <Input
                  id="onb-cnpj"
                  name="cnpj"
                  type="text"
                  inputMode="numeric"
                  className={cn(cnpjWarn && 'border-amber-500 focus-visible:ring-amber-500')}
                  aria-invalid={cnpjWarn}
                  aria-describedby={cnpjWarn ? 'onb-cnpj-warn' : undefined}
                  value={cnpj}
                  onChange={(e) => setCnpj(formatCnpj(e.target.value))}
                  placeholder="00.000.000/0000-00"
                />
                {cnpjWarn && (
                  <p id="onb-cnpj-warn" className="text-xs text-amber-600">
                    CNPJ inválido — você pode continuar assim e corrigir depois em Configurações
                    &gt; Minha Empresa.
                  </p>
                )}
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Tipo de empresa</legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TIPOS.map((t) => {
                    const Icon = t.icon
                    const selected = companyType === t.value
                    return (
                      <button
                        key={t.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setCompanyType(t.value)}
                        className={cn(
                          'flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-sm transition-colors',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          selected
                            ? 'border-[#024756] bg-[#024756]/5 ring-1 ring-[#024756]'
                            : 'border-[#e6e6e6] hover:bg-muted/50',
                        )}
                      >
                        <Icon
                          className={cn(
                            'w-4 h-4 mb-1',
                            selected ? 'text-[#024756]' : 'text-muted-foreground',
                          )}
                          aria-hidden="true"
                        />
                        <span className="font-medium">{t.label}</span>
                        <span className="text-xs text-muted-foreground">{t.hint}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                className="w-full bg-accent text-white hover:bg-accent/90 shadow-sm"
                aria-disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                    Criando empresa…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" aria-hidden="true" />
                    Criar empresa e começar
                  </>
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                Ao criar, o sistema já cadastra o plano de contas padrão (receitas e despesas) para
                a sua empresa.
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
