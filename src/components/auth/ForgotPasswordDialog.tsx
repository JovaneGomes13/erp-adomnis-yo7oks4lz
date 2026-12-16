import { useEffect, useId, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import pb from '@/lib/pocketbase/client'

/**
 * Modal "Esqueci minha senha": pede o e-mail e dispara
 * pb.collection('users').requestPasswordReset(email).
 *
 * A resposta é sempre a mensagem neutra de confirmação — mesmo quando o e-mail
 * não existe — para não permitir enumeração de contas. Erros do backend
 * (SMTP não configurado, rede) são traduzidos para português claro, nunca o
 * "Failed to..." cru.
 *
 * Nota: o link do e-mail leva à página hospedada pelo próprio PocketBase
 * (rota /_/#/auth/confirm-password-reset), onde a nova senha é definida.
 */
export function ForgotPasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [smtpError, setSmtpError] = useState<string | null>(null)
  const emailId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  // Reabrir limpa qualquer estado de envio anterior.
  useEffect(() => {
    if (open) {
      setEmail('')
      setEmailError(null)
      setSent(false)
      setSmtpError(null)
    }
  }, [open])

  function validate(value: string): string | null {
    if (!value.trim()) return 'Informe seu e-mail.'
    if (!/^\S+@\S+\.\S+$/.test(value.trim())) return 'Informe um e-mail válido (nome@exemplo.com).'
    return null
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sending) return
    const error = validate(email)
    setEmailError(error)
    if (error) {
      inputRef.current?.focus()
      return
    }
    setSending(true)
    setSmtpError(null)
    try {
      await pb.collection('users').requestPasswordReset(email.trim())
      setSent(true)
    } catch (err: any) {
      console.error('Falha ao solicitar redefinição de senha', err)
      const raw = (
        JSON.stringify(err?.response?.data ?? '') +
        ' ' +
        String(err?.message ?? err ?? '')
      ).toLowerCase()
      // 400 sem detalhe = e-mail inválido ou não cadastrado (PocketBase não
      // distingue, para evitar enumeração de contas). O formato já foi
      // validado no cliente, então tratamos como "conta não encontrada" e
      // mostramos a MESMA confirmação neutra do sucesso.
      if (!raw.includes('smtp') && !raw.includes('failed to send')) {
        setSent(true)
        return
      }
      // SMTP não configurado no PocketBase, ou qualquer falha de envio.
      setSmtpError(
        'Não foi possível enviar o e-mail agora: o serviço de envio de e-mails deste ambiente não está configurado. ' +
          'Tente novamente mais tarde ou fale com o suporte da Adomnis para redefinir sua senha.',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Esqueci minha senha</DialogTitle>
          <DialogDescription>
            Informe o e-mail da sua conta e enviaremos um link para você criar uma nova senha.
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="space-y-4" role="status">
            <p className="text-sm text-foreground">
              Se o e-mail <strong className="break-all">{email.trim()}</strong> existir, você
              receberá um link para redefinir a senha. Verifique também a caixa de spam.
            </p>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Fechar
              </Button>
              <Button type="button" onClick={() => setSent(false)}>
                Reenviar link
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form noValidate onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={emailId}>E-mail</Label>
              <Input
                id={emailId}
                ref={inputRef}
                type="email"
                name="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="done"
                required
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? `${emailId}-erro` : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setEmailError((prev) => (prev ? null : prev))
                }}
                className="aria-[invalid=true]:border-destructive"
              />
              {emailError && (
                <p id={`${emailId}-erro`} className="text-sm text-destructive">
                  {emailError}
                </p>
              )}
            </div>

            {smtpError && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {smtpError}
              </p>
            )}

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={sending}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                aria-disabled={sending}
                className="bg-[#C4510A] text-white hover:bg-[#A84507]"
              >
                {sending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {sending ? 'Enviando…' : 'Enviar link de redefinição'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
