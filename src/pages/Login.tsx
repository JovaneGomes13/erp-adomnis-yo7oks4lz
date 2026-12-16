import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'

const loginSchema = z.object({
  email: z.string().email('Informe um e-mail válido (nome@exemplo.com)'),
  password: z.string().min(1, 'Informe sua senha'),
})

const signupSchema = z
  .object({
    name: z.string().min(2, 'Informe seu nome completo'),
    email: z.string().email('Informe um e-mail válido (nome@exemplo.com)'),
    password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres'),
    passwordConfirm: z.string().min(8, 'Confirme a senha'),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    message: 'As senhas não coincidem',
    path: ['passwordConfirm'],
  })

type LoginForm = z.infer<typeof loginSchema>
type SignupForm = z.infer<typeof signupSchema>

/** Mensagem amigável para qualquer falha de autenticação (PocketBase 400 etc.). */
const GENERIC_ERROR = 'E-mail ou senha incorretos. Verifique e tente novamente.'

/** Erro amigável para falha de cadastro (PocketBase 400 etc.). */
const SIGNUP_ERROR = 'Não foi possível criar a conta. Verifique os dados e tente novamente.'

/**
 * Tela pública de login. Com sessão válida (authRefresh ok) redireciona
 * para o dashboard; credenciais inválidas mostram erro e permanecem aqui.
 * Aba "Criar conta": cadastro self-service na coleção users (create público).
 */
export default function Login() {
  const navigate = useNavigate()
  const [checkingSession, setCheckingSession] = useState(true)
  const [hasValidSession, setHasValidSession] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  const [mode, setMode] = useState<'login' | 'signup'>('login')

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const { isSubmitting } = form.formState

  const signupForm = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '', passwordConfirm: '' },
  })
  const { isSubmitting: isSigningUp } = signupForm.formState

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

  async function onSubmit(values: LoginForm) {
    setFormError(null)
    try {
      await pb.collection('users').authWithPassword(values.email.trim(), values.password)
      navigate('/', { replace: true })
    } catch (e) {
      console.error('Falha no login', e)
      setFormError(GENERIC_ERROR)
      form.setFocus('password')
    }
  }

  /**
   * Cadastro: cria o registro em users (senha + passwordConfirm) e já autentica.
   * Redireciona para "/" — o guard RequireAuth leva ao /onboarding, pois o novo
   * usuário nasce sem empresa vinculada (users.company vazio).
   */
  async function onSignup(values: SignupForm) {
    setFormError(null)
    try {
      await pb.collection('users').create({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        passwordConfirm: values.passwordConfirm,
      })
      await pb.collection('users').authWithPassword(values.email.trim(), values.password)
      navigate('/', { replace: true })
    } catch (e) {
      console.error('Falha no cadastro', e)
      // E-mail já cadastrado é o caso mais comum: mensagem específica.
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? JSON.stringify((e as { response?: { data?: unknown } }).response?.data ?? {})
          : ''
      if (msg.includes('email')) {
        setFormError('Este e-mail já está cadastrado. Faça login ou use outro e-mail.')
        signupForm.setFocus('email')
      } else {
        setFormError(SIGNUP_ERROR)
      }
    }
  }

  function switchMode(next: 'login' | 'signup') {
    setMode(next)
    setFormError(null)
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
            <Form {...form}>
              <form
                noValidate
                onSubmit={(e) =>
                  isSubmitting ? e.preventDefault() : form.handleSubmit(onSubmit)(e)
                }
                className="mt-6 space-y-4"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="username"
                          spellCheck={false}
                          enterKeyHint="next"
                          required
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Senha</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            required
                            className="pr-10"
                            {...field}
                          />
                        </FormControl>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0"
                          aria-label="Mostrar senha"
                          aria-pressed={showPassword}
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          {showPassword ? (
                            <EyeOff aria-hidden="true" />
                          ) : (
                            <Eye aria-hidden="true" />
                          )}
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {formError && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {formError}
                  </p>
                )}

                {/* CTA de ação principal: laranja queimado (identidade Adomnis). */}
                <Button
                  type="submit"
                  aria-disabled={isSubmitting}
                  className="w-full bg-[#C4510A] text-white hover:bg-[#A84507]"
                >
                  {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {isSubmitting ? 'Entrando…' : 'Entrar'}
                </Button>
              </form>
            </Form>
          ) : (
            <Form {...signupForm}>
              <form
                noValidate
                onSubmit={(e) =>
                  isSigningUp ? e.preventDefault() : signupForm.handleSubmit(onSignup)(e)
                }
                className="mt-6 space-y-4"
              >
                <FormField
                  control={signupForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome</FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          autoComplete="name"
                          placeholder="Seu nome completo"
                          required
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={signupForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="email"
                          spellCheck={false}
                          enterKeyHint="next"
                          required
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={signupForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Senha</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            type={showSignupPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            className="pr-10"
                            {...field}
                          />
                        </FormControl>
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
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={signupForm.control}
                  name="passwordConfirm"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirmar senha</FormLabel>
                      <FormControl>
                        <Input
                          type={showSignupPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {formError && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {formError}
                  </p>
                )}

                {/* CTA de ação principal: laranja queimado (identidade Adomnis). */}
                <Button
                  type="submit"
                  aria-disabled={isSigningUp}
                  className="w-full bg-[#C4510A] text-white hover:bg-[#A84507]"
                >
                  {isSigningUp ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <UserPlus aria-hidden="true" />
                  )}
                  {isSigningUp ? 'Criando conta…' : 'Criar conta'}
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
            </Form>
          )}
        </div>
      </div>
    </div>
  )
}
