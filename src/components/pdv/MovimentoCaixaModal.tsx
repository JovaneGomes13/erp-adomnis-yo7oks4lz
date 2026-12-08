import { useEffect, useState } from 'react'
import { Loader2, BanknoteArrowDown, BanknoteArrowUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createMove, brl, type PdvSession } from '@/services/pdv-sessions'
import { getErrorMessage } from '@/lib/pocketbase/errors'

/**
 * Sangria (retirada de dinheiro) e suprimento (reforço de troco) da sessão
 * aberta, gravando em pdv_session_moves.
 */
export function MovimentoCaixaModal({
  open,
  onOpenChange,
  session,
  tipo,
  onDone,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  session: PdvSession | null
  tipo: 'sangria' | 'suprimento'
  onDone: () => void
}) {
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setValor('')
      setMotivo('')
      setError(null)
    }
  }, [open])

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!session) return
    const v = Number(valor.replace(',', '.'))
    if (!(v > 0)) {
      setError('Informe um valor maior que zero.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await createMove({ sessionId: session.id, tipo, valor: v, motivo })
      onDone()
      onOpenChange(false)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const isSangria = tipo === 'sangria'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#024756]">
            {isSangria ? (
              <BanknoteArrowDown className="h-5 w-5 text-[#D96B27]" />
            ) : (
              <BanknoteArrowUp className="h-5 w-5 text-[#D96B27]" />
            )}
            {isSangria ? 'Sangria (retirada de dinheiro)' : 'Suprimento (reforço de troco)'}
          </DialogTitle>
          <DialogDescription>
            {isSangria
              ? 'Retira dinheiro do caixa (ex.: depósito no banco, repasse ao cofre).'
              : 'Adiciona dinheiro ao caixa (ex.: reforço de troco).'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mov-valor">Valor (R$)</Label>
            <Input
              id="mov-valor"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="0,00"
              required
              autoComplete="off"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mov-motivo">Motivo / observação</Label>
            <Input
              id="mov-motivo"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder={isSangria ? 'Ex.: depósito no banco' : 'Ex.: reforço de troco'}
              maxLength={300}
              autoComplete="off"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !session}
              className={
                isSangria
                  ? 'bg-[#C4510A] text-white hover:bg-[#C4510A]/90'
                  : 'bg-[#024756] text-white hover:bg-[#024756]/90'
              }
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                `${isSangria ? 'Retirar' : 'Adicionar'} ${valor ? brl(Number(valor.replace(',', '.')) || 0) : ''}`.trim()
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
