import { useState } from 'react'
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
import { createSession, brl, type PdvCaixa } from '@/services/pdv-sessions'

/**
 * Abertura de caixa: operador escolhe o caixa (terminal) e informa o fundo
 * de troco. Cria a sessão (pdv_sessions, status aberta).
 */
export function AberturaCaixaModal({
  open,
  onOpenChange,
  caixas,
  onOpened,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  caixas: PdvCaixa[]
  onOpened: () => void
}) {
  const [caixaId, setCaixaId] = useState('')
  const [fundo, setFundo] = useState('0')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!caixaId) {
      setError('Escolha o caixa (terminal).')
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
      setError(String((err as Error).message ?? err))
    } finally {
      setSaving(false)
    }
  }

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
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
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
