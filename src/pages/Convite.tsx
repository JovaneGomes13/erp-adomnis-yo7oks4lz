import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertTriangle, Building2, CheckCircle2, Loader2 } from 'lucide-react'

/**
 * MODO MEI — página PÚBLICA de aceite do link de convite (/convite/:token).
 * Fora do RequireAuth: o convidado chega sem sessão, por celular.
 *
 * Fluxo: valida o token no GET /backend/v1/mei/invite, mostra o formulário e
 * envia o cadastro ao POST /backend/v1/mei/invite-register (cria user + empresa
 * profile='mei' com trial de 30 dias). O login é feito AQUI no frontend com
 * authWithPassword (a rota pública não autentica).
 */

type InviteInfo = { company_name: string; note: string }

type RegisterResult = { ok: boolean; company_id: string; user_id: string; trial_days: number }

const baseUrl = () => {
  try {
    return window.location.origin
  } catch {
    return ''
  }
}

export default function ConvitePage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()

  const [checking, setChecking] = useState(true)
  const [invite, setInvite] = useState<InviteInfo | null>(null)
  const [inviteError, setInviteError] = useState<string | null>(null)

  const [form, setForm] = useState({ name: '', email: '', password: '', business: '', cnpj: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const check = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/mei/invite?token=${encodeURIComponent(token)}`,
        )
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (res.ok && data?.ok) {
          setInvite({
            company_name: String(data.company_name || ''),
            note: String(data.note || ''),
          })
        } else {
          setInviteError(
            String(
              data?.error ||
                (res.status === 404
                  ? 'Convite não encontrado. Confira o link recebido.'
                  : 'Não foi possível validar o convite.'),
            ),
          )
        }
        setChecking(false)
      } catch (err) {
        if (cancelled) return
        setInviteError('Falha de conexão. Verifique a internet e recarregue a página.')
        setChecking(false)
      }
    }
    check()
    return () => {
      cancelled = true
    }
  }, [token])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (submitting) return
      setSubmitError(null)
      const business = form.business.trim()
      const name = form.name.trim()
      const email = form.email.trim()
      if (name.length < 2) {
        setSubmitError('Informe seu nome (mínimo 2 letras).')
        return
      }
      if (!email || !email.includes('@')) {
        setSubmitError('Informe um e-mail válido.')
        return
      }
      if (form.password.length < 8) {
        setSubmitError('A senha precisa ter pelo menos 8 caracteres.')
        return
      }
      if (business.length < 2) {
        setSubmitError('Informe o nome do seu negócio (mínimo 2 letras).')
        return
      }
      setSubmitting(true)
      try {
        const res = await fetch(
          `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/mei/invite-register`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              token,
              name: business,
              person_name: name,
              email,
              password: form.password,
              cnpj: form.cnpj.replace(/\D/g, ''),
            }),
          },
        )
        const data: Partial<RegisterResult & { error?: string }> = await res
          .json()
          .catch(() => ({}))
        if (!res.ok || !data?.ok) {
          setSubmitError(
            String(data?.error || 'Não foi possível concluir o cadastro. Tente novamente.'),
          )
          setSubmitting(false)
          return
        }
        // Login automático: a rota pública só cria os registros — a sessão é
        // aberta aqui, com as credenciais que o próprio convidado digitou.
        await pb.collection('users').authWithPassword(email, form.password)
        navigate('/', { replace: true })
      } catch (err: any) {
        setSubmitError(
          String(err?.message || 'Não foi possível concluir o cadastro. Tente novamente.'),
        )
        setSubmitting(false)
      }
    },
    [form, submitting, token, navigate],
  )

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
        <div className="flex flex-col items-center gap-3" role="status" aria-live="polite">
          <Loader2 className="h-6 w-6 animate-spin text-[#C4510A]" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">Validando seu convite...</p>
        </div>
      </div>
    )
  }

  if (inviteError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" /> Convite inválido
            </CardTitle>
            <CardDescription>{inviteError}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Peça um novo link de convite a quem te indicou o sistema.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1.5">
          <CardTitle className="flex items-center gap-2 text-[#024756]">
            <Building2 className="h-5 w-5 text-[#C4510A]" aria-hidden="true" /> Crie sua conta MEI
          </CardTitle>
          <CardDescription>
            Você foi convidado a usar o ERP Adomnis no modo MEI — enxuto e pensado para o seu
            negócio{invite?.note ? ` (convite: ${invite.note})` : ''}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="convite-nome">Seu nome</Label>
              <Input
                id="convite-nome"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                autoComplete="name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="convite-negocio">Nome do seu negócio</Label>
              <Input
                id="convite-negocio"
                value={form.business}
                onChange={(e) => setForm({ ...form, business: e.target.value })}
                autoComplete="organization"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="convite-cnpj">CPF ou CNPJ (opcional)</Label>
              <Input
                id="convite-cnpj"
                value={form.cnpj}
                onChange={(e) => setForm({ ...form, cnpj: e.target.value })}
                inputMode="numeric"
                autoComplete="off"
                placeholder="000.000.000-00 ou 00.000.000/0000-00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="convite-email">E-mail</Label>
              <Input
                id="convite-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                autoComplete="email"
                inputMode="email"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="convite-senha">Senha</Label>
              <Input
                id="convite-senha"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="new-password"
                minLength={8}
                required
              />
              <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres.</p>
            </div>

            {submitError && (
              <div
                className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                role="alert"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="rounded-md border border-[#C4510A]/30 bg-[#C4510A]/5 p-3 text-sm text-[#7A3A08]">
              <p className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> 30 dias grátis
              </p>
              <p className="mt-1 text-xs">
                Depois, o plano MEI custa R$ 49,70/mês — a cobrança é combinada manualmente, sem
                pagamento pelo app.
              </p>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#C4510A] text-white hover:bg-[#A84507]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> Criando sua
                  conta...
                </>
              ) : (
                'Criar minha conta e começar'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
