import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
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

const schema = z.object({
  email: z.string().email('Informe um e-mail válido (nome@exemplo.com)'),
  password: z.string().min(1, 'Informe sua senha'),
})

type LoginForm = z.infer<typeof schema>

/** Mensagem amigável para qualquer falha de autenticação (PocketBase 400 etc.). */
const GENERIC_ERROR = 'E-mail ou senha incorretos. Verifique e tente novamente.'

/**
 * Tela pública de login. Com sessão válida (authRefresh ok) redireciona
 * para o dashboard; credenciais inválidas mostram erro e permanecem aqui.
 */
export default function Login() {
  const navigate = useNavigate()
  const [checkingSession, setCheckingSession] = useState(true)
  const [hasValidSession, setHasValidSession] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const form = useForm<LoginForm>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const { isSubmitting } = form.formState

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
          <h2 className="text-2xl font-bold text-[#024756]">Acessar o sistema</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Entre com o e-mail e a senha da sua conta.
          </p>

          <Form {...form}>
            <form
              noValidate
              onSubmit={(e) => (isSubmitting ? e.preventDefault() : form.handleSubmit(onSubmit)(e))}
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
                        {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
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
        </div>
      </div>
    </div>
  )
}
