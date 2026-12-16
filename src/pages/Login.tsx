import { useEffect, useId, useState } from 'react'
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog'

type LoginData = { email: string; password: string }
type SignupData = { name: string; email: string; password: string; passwordConfirm: string }

type LoginErrors = Partial<Record<keyof LoginData, string>>
type SignupErrors = Partial<Record<keyof SignupData, string>>

/** Mensagem amigável para qualquer falha de autenticação (PocketBase 400 etc.). */
const GENERIC_ERROR = 'E-mail ou senha incorretos. Verifique e tente novamente.'

/** Erro amigável para falha de cadastro (PocketBase 400 etc.). */
const SIGNUP_ERROR = 'Não foi possível criar a conta. Verifique os dados e tente novamente.'

/** Validação do login. Mensagens dizem COMO corrigir. */
function validateLogin(d: LoginData): LoginErrors {
  const errors: LoginErrors = {}
  if (!d.email.trim()) errors.email = 'Informe seu e-mail.'
  else if (!/^\S+@\S+\.\S+$/.test(d.email.trim()))
    errors.email = 'Informe um e-mail válido (nome@exemplo.com).'
  if (!d.password) errors.password = 'Informe sua senha.'
  return errors
}

/** Validação do cadastro. Mensagens dizem COMO corrigir. */
function validateSignup(d: SignupData): SignupErrors {
  const errors: SignupErrors = {}
  if (d.name.trim().length < 2) errors.name = 'Informe seu nome (mínimo 2 letras).'
  if (!d.email.trim()) errors.email = 'Informe seu e-mail.'
  else if (!/^\S+@\S+\.\S+$/.test(d.email.trim()))
    errors.email = 'Informe um e-mail válido (nome@exemplo.com).'
  if (d.password.length < 8) errors.password = 'A senha deve ter no mínimo 8 caracteres.'
  if (d.passwordConfirm.length < 8) errors.passwordConfirm = 'Confirme a senha.'
  else if (d.password !== d.passwordConfirm) errors.passwordConfirm = 'As senhas não coincidem.'
  return errors
}

const inputErrorClass = 'aria-[invalid=true]:border-destructive'

/**
 * Tela pública de login. Com sessão válida (authRefresh ok) redireciona
 * para o dashboard; credenciais inválidas mostram erro e permanecem aqui.
 * Aba "Criar conta": cadastro self-service na coleção users (create público).
 *
 * Campos controlados por useState (mesmo padrão da página de convite, que
 * funciona): react-hook-form/zodResolver não é usado em nenhuma outra tela do
 * app e foi a suspeita da falha de digitação no campo Nome.
 */
export default function Login() {
  const navigate = useNavigate()
  const [checkingSession, setCheckingSession] = useState(true)
  const [hasValidSession, setHasValidSession] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [forgotOpen, setForgotOpen] = useState(false)

  const [loginData, setLoginData] = useState<LoginData>({ email: '', password: '' })
  const [signupData, setSignupData] = useState<SignupData>({
    name: '',
    email: '',
    password: '',
    passwordConfirm: '',
  })
  const [loginErrors, setLoginErrors] = useState<LoginErrors>({})
  const [signupErrors, setSignupErrors] = useState<SignupErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const loginEmailId = useId()
  const loginPasswordId = useId()
  const signupNameId = useId()
  const signupEmailId = useId()
  const signupPasswordId = useId()
  const signupPasswordConfirmId = useId()

  useEffect(() => {
    const check = async () => {
      if (pb.authStore.isValid) {
        try {
          await pb.collection('users').authRefresh()
          setHasValidSession(true)
        } catch {
          // Sessão expirada/corrompida: limpa antes de mostrar o formulário.
          pb.authStore.clear()
        }
      }
      setCheckingSession(false)
    }
    check()
  }, [])

  if (checkingSession) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#024756]">
        <Loader2 className="h-8 w-8 animate-spin text-white/70" aria-hidden="true" />
      </div>
    )
  }

  if (hasValidSession) {
    return <Navigate to="/" replace />
  }

  function switchMode(next: 'login' | 'signup') {
    setMode(next)
    setFormError(null)
  }

  async function onLogin(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setFormError(null)
    const errors = validateLogin(loginData)
    setLoginErrors(errors)
    if (Object.keys(errors).length > 0) return
    setSubmitting(true)
    try {
      await pb.collection('users').authWithPassword(loginData.email.trim(), loginData.password)
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Falha no login', err)
      setFormError(GENERIC_ERROR)
      document.getElementById(loginPasswordId)?.focus()
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * Cadastro: cria o registro em users (senha + passwordConfirm) e já autentica.
   * Redireciona para "/" — o guard RequireAuth leva ao /onboarding, pois o novo
   * usuário nasce sem empresa vinculada (users.company vazio).
   */
  async function onSignup(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setFormError(null)
    const errors = validateSignup(signupData)
    setSignupErrors(errors)
    if (Object.keys(errors).length > 0) {
      const firstInvalid = ['name', 'email', 'password', 'passwordConfirm'].find(
        (k) => errors[k as keyof SignupErrors],
      )
      if (firstInvalid) {
        const idMap: Record<string, string> = {
          name: signupNameId,
          email: signupEmailId,
          password: signupPasswordId,
          passwordConfirm: signupPasswordConfirmId,
        }
        document.getElementById(idMap[firstInvalid])?.focus()
      }
      return
    }
    setSubmitting(true)
    try {
      await pb.collection('users').create({
        name: signupData.name.trim(),
        email: signupData.email.trim(),
        password: signupData.password,
        passwordConfirm: signupData.passwordConfirm,
      })
      await pb.collection('users').authWithPassword(signupData.email.trim(), signupData.password)
      navigate('/', { replace: true })
    } catch (err: any) {
      console.error('Falha no cadastro', err)
      // E-mail já cadastrado é o caso mais comum: mensagem específica.
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? JSON.stringify((err as { response?: { data?: unknown } }).response?.data ?? {})
          : ''
      if (msg.includes('email')) {
        setFormError('Este e-mail já está cadastrado. Faça login ou use outro e-mail.')
        setSignupErrors((prev) => ({ ...prev, email: 'Este e-mail já está cadastrado.' }))
        document.getElementById(signupEmailId)?.focus()
      } else {
        setFormError(SIGNUP_ERROR)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh flex bg-[#024756]">
      {/* Painel de identidade (desktop) */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] p-10 text-white bg-[#024756] motion-safe:animate-in motion-safe:fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Adomnis ERP</h1>
          <p className="mt-2 text-white/70 max-w-sm">
            Gestão financeira, estoque e emissão de notas em um só lugar.
          </p>
        </div>
        {/* Painel de identidade segue o verde-petróleo #024756; o acento
          laranja aparece na linha decorativa abaixo do título. */}
        <div className="h-1 w-16 rounded-full bg-[#D96B27]" aria-hidden="true" />
        <div className="text-sm text-white/60">
          © {new Date().getFullYear()} Adomnis. Todos os direitos reservados.
        </div>
      </div>

      {/* Área do formulário */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 motion-safe:animate-in motion-safe:fade-in">
          {mode === 'login' ? (
            <>
              <h2 className="text-2xl font-bold text-[#024756]">Acessar o sistema</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Entre com o e-mail e a senha da sua conta.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-[#024756]">Criar conta</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Cadastre-se para começar a usar o Adomnis ERP. Após criar a conta, você cadastra os
                dados da sua empresa.
              </p>
            </>
          )}

          {/* Alternância Entrar / Criar conta */}
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-[#024756]/5 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={
                mode === 'login'
                  ? 'rounded-md bg-white px-3 py-2 text-sm font-semibold text-[#024756] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]'
                  : 'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-[#024756] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]'
              }
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={
                mode === 'signup'
                  ? 'rounded-md bg-white px-3 py-2 text-sm font-semibold text-[#024756] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]'
                  : 'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-[#024756] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]'
              }
            >
              Criar conta
            </button>
          </div>

          {mode === 'login' ? (
            <form noValidate onSubmit={onLogin} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor={loginEmailId}>E-mail</Label>
                <Input
                  id={loginEmailId}
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  aria-invalid={loginErrors.email ? true : undefined}
                  aria-describedby={loginErrors.email ? `${loginEmailId}-erro` : undefined}
                  value={loginData.email}
                  onChange={(e) => {
                    setLoginData((d) => ({ ...d, email: e.target.value }))
                    setLoginErrors((prev) => (prev.email ? { ...prev, email: undefined } : prev))
                  }}
                  className={inputErrorClass}
                />
                {loginErrors.email && (
                  <p id={`${loginEmailId}-erro`} className="text-sm text-destructive">
                    {loginErrors.email}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor={loginPasswordId}>Senha</Label>
                <div className="relative">
                  <Input
                    id={loginPasswordId}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    aria-invalid={loginErrors.password ? true : undefined}
                    aria-describedby={loginErrors.password ? `${loginPasswordId}-erro` : undefined}
                    value={loginData.password}
                    onChange={(e) => {
                      setLoginData((d) => ({ ...d, password: e.target.value }))
                      setLoginErrors((prev) =>
                        prev.password ? { ...prev, password: undefined } : prev,
                      )
                    }}
                    className={`pr-10 ${inputErrorClass}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0"
                    aria-label="Mostrar senha"
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
                {loginErrors.password && (
                  <p id={`${loginPasswordId}-erro`} className="text-sm text-destructive">
                    {loginErrors.password}
                  </p>
                )}
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {formError}
                </p>
              )}

              {/* Link "Esqueci minha senha": abre o modal de redefinição. */}
              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-sm font-medium text-[#024756] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]"
                  onClick={() => setForgotOpen(true)}
                >
                  Esqueci minha senha
                </button>
              </div>

              {/* CTA de ação principal: laranja queimado (identidade Adomnis). */}
              <Button
                type="submit"
                aria-disabled={submitting}
                className="w-full bg-[#C4510A] text-white hover:bg-[#A84507]"
              >
                {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
                {submitting ? 'Entrando…' : 'Entrar'}
              </Button>
            </form>
          ) : (
            <form noValidate onSubmit={onSignup} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor={signupNameId}>Nome</Label>
                <Input
                  id={signupNameId}
                  type="text"
                  autoComplete="name"
                  placeholder="Seu nome completo"
                  required
                  aria-invalid={signupErrors.name ? true : undefined}
                  aria-describedby={signupErrors.name ? `${signupNameId}-erro` : undefined}
                  value={signupData.name}
                  onChange={(e) => {
                    setSignupData((d) => ({ ...d, name: e.target.value }))
                    setSignupErrors((prev) => (prev.name ? { ...prev, name: undefined } : prev))
                  }}
                  className={inputErrorClass}
                />
                {signupErrors.name && (
                  <p id={`${signupNameId}-erro`} className="text-sm text-destructive">
                    {signupErrors.name}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor={signupEmailId}>E-mail</Label>
                <Input
                  id={signupEmailId}
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  aria-invalid={signupErrors.email ? true : undefined}
                  aria-describedby={signupErrors.email ? `${signupEmailId}-erro` : undefined}
                  value={signupData.email}
                  onChange={(e) => {
                    setSignupData((d) => ({ ...d, email: e.target.value }))
                    setSignupErrors((prev) => (prev.email ? { ...prev, email: undefined } : prev))
                  }}
                  className={inputErrorClass}
                />
                {signupErrors.email && (
                  <p id={`${signupEmailId}-erro`} className="text-sm text-destructive">
                    {signupErrors.email}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor={signupPasswordId}>Senha</Label>
                <div className="relative">
                  <Input
                    id={signupPasswordId}
                    type={showSignupPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-invalid={signupErrors.password ? true : undefined}
                    aria-describedby={
                      signupErrors.password ? `${signupPasswordId}-erro` : undefined
                    }
                    value={signupData.password}
                    onChange={(e) => {
                      setSignupData((d) => ({ ...d, password: e.target.value }))
                      setSignupErrors((prev) =>
                        prev.password ? { ...prev, password: undefined } : prev,
                      )
                    }}
                    className={`pr-10 ${inputErrorClass}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0"
                    aria-label="Mostrar senha"
                    aria-pressed={showSignupPassword}
                    onClick={() => setShowSignupPassword((v) => !v)}
                  >
                    {showSignupPassword ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </Button>
                </div>
                {signupErrors.password && (
                  <p id={`${signupPasswordId}-erro`} className="text-sm text-destructive">
                    {signupErrors.password}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor={signupPasswordConfirmId}>Confirmar senha</Label>
                <Input
                  id={signupPasswordConfirmId}
                  type={showSignupPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  aria-invalid={signupErrors.passwordConfirm ? true : undefined}
                  aria-describedby={
                    signupErrors.passwordConfirm ? `${signupPasswordConfirmId}-erro` : undefined
                  }
                  value={signupData.passwordConfirm}
                  onChange={(e) => {
                    setSignupData((d) => ({ ...d, passwordConfirm: e.target.value }))
                    setSignupErrors((prev) =>
                      prev.passwordConfirm ? { ...prev, passwordConfirm: undefined } : prev,
                    )
                  }}
                  className={inputErrorClass}
                />
                {signupErrors.passwordConfirm && (
                  <p id={`${signupPasswordConfirmId}-erro`} className="text-sm text-destructive">
                    {signupErrors.passwordConfirm}
                  </p>
                )}
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {formError}
                </p>
              )}

              {/* CTA de ação principal: laranja queimado (identidade Adomnis). */}
              <Button
                type="submit"
                aria-disabled={submitting}
                className="w-full bg-[#C4510A] text-white hover:bg-[#A84507]"
              >
                {submitting ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <UserPlus aria-hidden="true" />
                )}
                {submitting ? 'Criando conta…' : 'Criar conta'}
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                Já tem conta?{' '}
                <button
                  type="button"
                  className="font-medium text-[#024756] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]"
                  onClick={() => switchMode('login')}
                >
                  Entrar
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} />
    </div>
  )
}
