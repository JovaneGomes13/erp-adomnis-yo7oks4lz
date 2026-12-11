import { useCallback, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import {
  MeiInvite,
  createInvite,
  deactivateInvite,
  getMyInvites,
  inviteUrlOf,
} from '@/services/mei'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { brl } from '@/lib/format'
import { Check, Copy, Link2, Loader2, MailPlus, Trash2 } from 'lucide-react'

/**
 * MODO MEI — seção de convites da tela Minha Empresa, com APRESENTAÇÃO por
 * perfil (a lógica de convite/coleção mei_invites é a mesma para os dois):
 * - variant='completa' (padrão, dono do ERP/S2): título "Convites MEI" —
 *   convida clientes MEI e combina a cobrança manual (R$ 49,70/mês).
 * - variant='mei' (empresa MEI logada): título "Convide um amigo" — o amigo
 *   ganha conta própria MEI com 30 dias grátis (empresa nova independente).
 * Gera link público /convite/<token>, lista convites e copia o link. Sem
 * gateway: a cobrança pós-trial segue manual, fora do app.
 */
const VARIANT_COPY = {
  completa: {
    title: 'Convites MEI',
    description:
      'Gere um link de convite e envie a um cliente MEI. Quem acessar cria a conta com 30 dias grátis e depois paga R$ {preco}/mês — cobrança combinada manualmente com você, sem pagamento pelo app.',
  },
  mei: {
    title: 'Convide um amigo',
    description:
      'Conhece algum amigo que também é MEI? Mande este link: ele cria a própria conta MEI com 30 dias grátis — uma empresa nova e independente, separada da sua.',
  },
} as const

const fmtDateTime = (iso: string) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

export default function MeiInvitesSection({
  variant = 'completa',
}: {
  variant?: 'completa' | 'mei'
}) {
  const { toast } = useToast()
  const [invites, setInvites] = useState<MeiInvite[] | null>(null)
  const [note, setNote] = useState('')
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setInvites(await getMyInvites())
    } catch {
      setInvites([])
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async () => {
    if (creating) return
    setCreating(true)
    try {
      const inv = await createInvite(note)
      setInvites((prev) => [inv, ...(prev ?? [])])
      setNote('')
      // Copia o link já no creation: o próximo passo é mandar no WhatsApp.
      await copyLink(inv, true)
      toast({ title: 'Link de convite criado e copiado!' })
    } catch (e: any) {
      toast({
        title: 'Erro ao gerar o convite',
        description: e?.message ?? String(e),
        variant: 'destructive',
      })
    } finally {
      setCreating(false)
    }
  }

  const copyLink = async (inv: MeiInvite, silent = false) => {
    const url = inviteUrlOf(inv.token)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(inv.id)
      setTimeout(() => setCopiedId(null), 2000)
      if (!silent) toast({ title: 'Link copiado!' })
    } catch {
      // Clipboard API indisponível (navegador antigo/permissão): fallback.
      const ta = document.createElement('textarea')
      ta.value = url
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
        setCopiedId(inv.id)
        setTimeout(() => setCopiedId(null), 2000)
        if (!silent) toast({ title: 'Link copiado!' })
      } catch {
        if (!silent) {
          toast({
            title: 'Não foi possível copiar automaticamente',
            description: url,
          })
        }
      } finally {
        document.body.removeChild(ta)
      }
    }
  }

  const handleDeactivate = async (inv: MeiInvite) => {
    if (deactivatingId) return
    setDeactivatingId(inv.id)
    try {
      await deactivateInvite(inv.id)
      setInvites((prev) => (prev ?? []).map((i) => (i.id === inv.id ? { ...i, active: false } : i)))
      toast({ title: 'Convite desativado — o link não aceita mais cadastros.' })
    } catch (e: any) {
      toast({
        title: 'Erro ao desativar o convite',
        description: e?.message ?? String(e),
        variant: 'destructive',
      })
    } finally {
      setDeactivatingId(null)
    }
  }

  const copy = VARIANT_COPY[variant]

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MailPlus className="h-5 w-5 text-[#C4510A]" aria-hidden="true" /> {copy.title}
        </CardTitle>
        <CardDescription>
          {variant === 'completa'
            ? copy.description.replace('{preco}', brl(49.7).replace('R$', 'R$ ').trim())
            : copy.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            handleCreate()
          }}
        >
          <div className="flex-1 space-y-2">
            <Label htmlFor="mei-invite-note">Identificação do convite (opcional)</Label>
            <Input
              id="mei-invite-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Padaria da Maria"
              maxLength={300}
            />
          </div>
          <Button
            type="submit"
            disabled={creating}
            className="bg-[#C4510A] text-white hover:bg-[#A84507]"
          >
            {creating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> Gerando...
              </>
            ) : (
              <>
                <Link2 className="mr-2 h-4 w-4" aria-hidden="true" /> Gerar link de convite
              </>
            )}
          </Button>
        </form>

        {invites === null ? (
          <p className="py-2 text-sm text-muted-foreground">Carregando convites...</p>
        ) : invites.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            Nenhum convite gerado ainda. Use o botão acima para criar o primeiro.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Convites gerados">
            {invites.map((inv) => {
              const used = (inv.used_count || 0) > 0
              const expired = inv.expires_at && new Date(inv.expires_at).getTime() < Date.now()
              const inactive = !inv.active
              const unusable = expired || inactive
              return (
                <li key={inv.id} className="rounded-lg border bg-card p-3 text-sm">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {inv.company_name || inv.note || 'Convite'}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                        {inv.token}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Criado em {fmtDateTime(inv.created)} ·{' '}
                        {used ? (
                          <span className="font-medium text-emerald-700">
                            Usado em {fmtDateTime(inv.used_at)}
                            {inv.company_created_name
                              ? ` — criou "${inv.company_created_name}"`
                              : inv.company_name
                                ? ` — criou "${inv.company_name}"`
                                : ''}
                          </span>
                        ) : unusable ? (
                          <span className="font-medium text-amber-700">
                            {expired ? 'Expirado' : 'Desativado'}
                          </span>
                        ) : (
                          <span className="font-medium text-[#C4510A]">Pendente</span>
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyLink(inv)}
                        aria-label={`Copiar link do convite ${inv.company_name || inv.note || inv.token}`}
                      >
                        {copiedId === inv.id ? (
                          <>
                            <Check className="mr-1 h-4 w-4 text-emerald-600" aria-hidden="true" />{' '}
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="mr-1 h-4 w-4" aria-hidden="true" /> Copiar link
                          </>
                        )}
                      </Button>
                      {!used && !unusable && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeactivate(inv)}
                          disabled={deactivatingId === inv.id}
                          aria-label={`Desativar convite ${inv.company_name || inv.note || inv.token}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
