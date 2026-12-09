import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  createSession,
  brl,
  listActiveSessionsByCaixa,
  type PdvCaixa,
  type PdvSession,
} from '@/services/pdv-sessions'
import { getErrorMessage } from '@/lib/pocketbase/errors'

/**
 * Abertura de caixa: operador escolhe o caixa (terminal) e informa o fundo
 * de troco. Cria a sessão (pdv_sessions, status aberta).
 * Se o caixa já tem sessão aberta (qualquer data), além do aviso mostra o
 * botão "Fechar sessão existente" — o PDV abre o modal de fechamento da
 * sessão presa, destravando o fluxo (nunca mais "não abre e não fecha").
 */
export function AberturaCaixaModal({
  open,
  onOpenChange,
  caixas,
  onOpened,
  onCloseExisting,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  caixas: PdvCaixa[]
  onOpened: () => void
  onCloseExisting?: () => void
}) {
  const [caixaId, setCaixaId] = useState('')
  const [fundo, setFundo] = useState('0')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Sessões abertas dos caixas (MESMA consulta do chip do PDV — fonte única
  // de verdade, listActiveSessionsByCaixa): permite avisar "sessão já aberta"
  // ANTES de esbarrar no 400 do índice único (caixa) WHERE status='aberta' e
  // garante que o aviso e o chip nunca discordem.
  const [openSessions, setOpenSessions] = useState<PdvSession[]>([])

  useEffect(() => {
    if (!open) return
    setError(null)
    setOpenSessions([])
    const ids = (Array.isArray(caixas) ? caixas : []).map((c) => c.id).filter(Boolean)
    listActiveSessionsByCaixa(ids)
      .then((rows) => setOpenSessions(Array.isArray(rows) ? rows : []))
      .catch(() => setOpenSessions([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!caixaId) {
      setError('Escolha o caixa (terminal).')
      return
    }
    if (sessoesAbertas.some((s) => s.caixa === caixaId)) {
      setError('Este caixa já possui uma sessão aberta. Feche a sessão antes de abrir novamente.')
      return
    }
    const fundoNum = Number(fundo.replace(',', '.'))
    if (!(fundoNum >= 0)) {
      setError('Informe o fundo de troco (0 ou mais).')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await createSession({ caixaId, fundo: fundoNum })
      onOpened()
      onOpenChange(false)
    } catch (err) {
      // Mensagem real do PocketBase (err.response) já traduzida pelo serviço;
      // inclui o caso de sessão já aberta para o caixa (índice único).
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  // Array.isArray: se o serviço algum dia resolver undefined, o render do
  // modal não pode quebrar (erro "reading 'find'" derrubava o modal no clique).
  const sessoesAbertas = Array.isArray(openSessions) ? openSessions : []
  const sessaoAbertaDoCaixa = sessoesAbertas.find((s) => s.caixa === caixaId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="text-[#024756]">Abertura de caixa</DialogTitle>
          <DialogDescription>
            Escolha o caixa e informe o fundo de troco para iniciar a sessão.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="abertura-caixa">Caixa</Label>
            <Select value={caixaId || undefined} onValueChange={setCaixaId} required>
              <SelectTrigger id="abertura-caixa">
                <SelectValue placeholder="Selecione o caixa..." />
              </SelectTrigger>
              <SelectContent>
                {caixas.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="abertura-fundo">Fundo de troco (R$)</Label>
            <Input
              id="abertura-fundo"
              inputMode="decimal"
              type="number"
              step="0.01"
              min="0"
              value={fundo}
              onChange={(e) => setFundo(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {sessaoAbertaDoCaixa && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 space-y-2">
              <p className="text-sm text-red-600">
                Este caixa já possui uma sessão aberta
                {sessaoAbertaDoCaixa.aberto_em
                  ? ` (desde ${new Date(String(sessaoAbertaDoCaixa.aberto_em).replace(' ', 'T')).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })})`
                  : ''}
                . Feche a sessão antes de abrir novamente.
              </p>
              <Button
                type="button"
                size="sm"
                className="bg-[#C4510A] text-white hover:bg-[#D96B27]"
                onClick={onCloseExisting}
              >
                Fechar sessão existente
              </Button>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !!sessaoAbertaDoCaixa}
              className="bg-[#C4510A] text-white hover:bg-[#C4510A]/90"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Abrir caixa'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Toast/retorno simples usado após abrir a sessão. */
export const aberturaSucessoMsg = (nome: string, fundo: number) =>
  `Sessão aberta em ${nome} com fundo de ${brl(fundo)}`
