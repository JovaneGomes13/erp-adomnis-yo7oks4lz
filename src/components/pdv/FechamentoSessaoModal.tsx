import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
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
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  METHOD_KEYS,
  METHOD_LABELS,
  brl,
  cent,
  closeSession,
  emptyMethodTotals,
  type MethodTotals,
  type PdvSession,
} from '@/services/pdv-sessions'
import { getErrorMessage } from '@/lib/pocketbase/errors'

/**
 * Fechamento da sessão: esperado (fundo + vendas + suprimentos − sangrias,
 * por forma) vs contado (operador informa), diferença em verde/vermelho.
 * Grava status fechada, valores_contados e diferenca em pdv_sessions.
 */
export function FechamentoSessaoModal({
  open,
  onOpenChange,
  session,
  esperado,
  onClosed,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  session: PdvSession | null
  esperado: MethodTotals | null
  onClosed: () => void
}) {
  const [contados, setContados] = useState<MethodTotals>(emptyMethodTotals())
  const [obs, setObs] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setContados(esperado ? { ...esperado } : emptyMethodTotals())
      setObs('')
      setError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const contadoTotal = useMemo(
    () => cent(Object.values(contados).reduce((a, b) => a + (Number(b) || 0), 0)),
    [contados],
  )
  const esperadoTotal = useMemo(
    () => cent(Object.values(esperado ?? {}).reduce((a, b) => a + (Number(b) || 0), 0)),
    [esperado],
  )
  const diferenca = cent(contadoTotal - esperadoTotal)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!session) return
    setSaving(true)
    setError(null)
    try {
      await closeSession({
        sessionId: session.id,
        contados,
        esperado: esperado ?? emptyMethodTotals(),
        observacoes: obs,
      })
      onClosed()
      onOpenChange(false)
    } catch (err) {
      // Mensagem real do PocketBase (err.response) em vez de "Failed to...".
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="text-[#024756]">Fechamento da sessão</DialogTitle>
          <DialogDescription>
            Confira o esperado, digite o contado por forma de pagamento e feche a sessão.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <ScrollArea className="h-[280px] pr-3">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-2 font-medium">Forma de pagamento</th>
                  <th className="py-2 text-right font-medium">Esperado</th>
                  <th className="py-2 text-right font-medium">Contado</th>
                  <th className="py-2 text-right font-medium">Diferença</th>
                </tr>
              </thead>
              <tbody>
                {METHOD_KEYS.map((k) => {
                  const e = Number(esperado?.[k] ?? 0)
                  const c = Number(contados[k] ?? 0)
                  const d = cent(c - e)
                  return (
                    <tr key={k} className="border-t border-[#efefef]">
                      <td className="py-2 font-medium text-[#024756]">{METHOD_LABELS[k]}</td>
                      <td className="py-2 text-right text-muted-foreground">{brl(e)}</td>
                      <td className="py-2 text-right">
                        <Input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          value={contados[k] === 0 ? '' : contados[k]}
                          placeholder="0,00"
                          className="w-28 text-right h-8"
                          aria-label={`Contado ${METHOD_LABELS[k]}`}
                          onChange={(ev) =>
                            setContados((prev) => ({ ...prev, [k]: Number(ev.target.value) || 0 }))
                          }
                        />
                      </td>
                      <td
                        className={`py-2 text-right font-semibold ${
                          d === 0 ? 'text-green-600' : d > 0 ? 'text-[#024756]' : 'text-red-600'
                        }`}
                      >
                        {d > 0 ? '+' : ''}
                        {brl(d)}
                      </td>
                    </tr>
                  )
                })}
                <tr className="border-t-2 border-[#e6e6e6] font-semibold text-[#024756]">
                  <td className="py-2">Total</td>
                  <td className="py-2 text-right">{brl(esperadoTotal)}</td>
                  <td className="py-2 text-right">{brl(contadoTotal)}</td>
                  <td
                    className={`py-2 text-right ${
                      diferenca === 0
                        ? 'text-green-600'
                        : diferenca > 0
                          ? 'text-[#024756]'
                          : 'text-red-600'
                    }`}
                  >
                    {diferenca > 0 ? '+' : ''}
                    {brl(diferenca)}
                  </td>
                </tr>
              </tbody>
            </table>
          </ScrollArea>
          <div className="space-y-2">
            <Label htmlFor="fech-sessao-obs">Observações</Label>
            <Input
              id="fech-sessao-obs"
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              placeholder="Ex.: diferença de troco, furo de caixa..."
              maxLength={500}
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
              className="bg-[#C4510A] text-white hover:bg-[#C4510A]/90"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Fechar sessão'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
