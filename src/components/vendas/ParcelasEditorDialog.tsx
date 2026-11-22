import { useMemo, useState, useEffect } from 'react'
import { Loader2, Trash2, Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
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
import { brl } from '@/lib/format'

export type Parcela = {
  numero: number
  vencimento: string // YYYY-MM-DD
  valor: number
}

type Props = {
  open: boolean
  onOpenChange: (o: boolean) => void
  total: number
  baseDate: string // YYYY-MM-DD (vencimento informado no form)
  initial?: Parcela[]
  onConfirm: (parcelas: Parcela[]) => void
}

// Mesma regra já usada em Contas a Receber: 1 = vencimento único (a prazo);
// intervalo em dias OU meses a partir da data base.
function addInterval(base: string, i: number, unit: 'dias' | 'meses'): string {
  const [y, m, d] = base.split('-').map(Number)
  if (unit === 'meses') {
    const dt = new Date(Date.UTC(y, m - 1 + i, d, 12))
    return dt.toISOString().slice(0, 10)
  }
  const dt = new Date(Date.UTC(y, m - 1, d + i, 12))
  return dt.toISOString().slice(0, 10)
}

function gerar(
  total: number,
  n: number,
  base: string,
  unit: 'dias' | 'meses',
  intervalo: number,
): Parcela[] {
  const count = Math.max(1, Math.min(48, n))
  const per = Math.round((total / count) * 100) / 100
  const parcelas: Parcela[] = []
  let acumulado = 0
  for (let i = 0; i < count; i++) {
    const isLast = i === count - 1
    const valor = isLast ? Math.round((total - acumulado) * 100) / 100 : per
    acumulado += per
    parcelas.push({
      numero: i + 1,
      vencimento: addInterval(base, i * Math.max(1, intervalo), unit),
      valor,
    })
  }
  return parcelas
}

export function ParcelasEditorDialog({
  open,
  onOpenChange,
  total,
  baseDate,
  initial,
  onConfirm,
}: Props) {
  const [n, setN] = useState(String(initial?.length || 2))
  const [unit, setUnit] = useState<'dias' | 'meses'>('meses')
  const [intervalo, setIntervalo] = useState('30')
  const [parcelas, setParcelas] = useState<Parcela[]>([])
  const [busy, setBusy] = useState(false)

  // (Re)gera as parcelas quando o diálogo abre — sempre a partir do total atual.
  useEffect(() => {
    if (!open) return
    const count = Number(n) || 1
    setParcelas(gerar(total, count, baseDate, unit, Number(intervalo) || 30))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const soma = useMemo(() => parcelas.reduce((a, p) => a + (Number(p.valor) || 0), 0), [parcelas])
  const diferenca = Math.round((total - soma) * 100) / 100

  const setValor = (idx: number, v: number) => {
    setParcelas((prev) => prev.map((p, i) => (i === idx ? { ...p, valor: v } : p)))
  }
  const setVencimento = (idx: number, v: string) => {
    setParcelas((prev) => prev.map((p, i) => (i === idx ? { ...p, vencimento: v } : p)))
  }
  const remover = (idx: number) => {
    setParcelas((prev) => prev.filter((_, i) => i !== idx).map((p, i) => ({ ...p, numero: i + 1 })))
  }
  const adicionar = () => {
    setParcelas((prev) => {
      const last = prev[prev.length - 1]
      const nextVenc = addInterval(
        last?.vencimento || baseDate,
        Math.max(1, Number(intervalo) || 30),
        unit,
      )
      return [...prev, { numero: prev.length + 1, vencimento: nextVenc, valor: 0 }]
    })
  }

  const handleConfirm = () => {
    setBusy(true)
    try {
      onConfirm(parcelas)
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Editar parcelas</DialogTitle>
          <DialogDescription>
            Defina o número de parcelas, o intervalo entre elas e ajuste valores e vencimentos. 1
            parcela = vencimento único.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-end gap-3 py-2">
          <div className="space-y-1 w-24">
            <Label>Nº de parcelas</Label>
            <Input
              type="number"
              min={1}
              max={48}
              value={n}
              onChange={(e) => setN(e.target.value)}
              onBlur={() => {
                setParcelas(gerar(total, Number(n) || 1, baseDate, unit, Number(intervalo) || 30))
              }}
            />
          </div>
          <div className="space-y-1 w-32">
            <Label>Intervalo</Label>
            <div className="flex gap-1">
              <Input
                type="number"
                min={1}
                value={intervalo}
                onChange={(e) => setIntervalo(e.target.value)}
              />
              <Select value={unit} onValueChange={(v) => setUnit(v as 'dias' | 'meses')}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dias">dias</SelectItem>
                  <SelectItem value="meses">meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              setParcelas(gerar(total, Number(n) || 1, baseDate, unit, Number(intervalo) || 30))
            }
          >
            <Plus className="h-4 w-4 mr-1" /> Regenerar
          </Button>
        </div>

        <div className="border rounded-md overflow-x-auto max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 border-b">
                <th className="p-2 text-left font-medium w-16">Parcela</th>
                <th className="p-2 text-left font-medium">Vencimento</th>
                <th className="p-2 text-right font-medium">Valor (R$)</th>
                <th className="p-2 w-10" />
              </tr>
            </thead>
            <tbody>
              {parcelas.map((p, idx) => (
                <tr key={idx} className="border-b last:border-0">
                  <td className="p-2">{idx + 1}</td>
                  <td className="p-2">
                    <Input
                      type="date"
                      value={p.vencimento}
                      onChange={(e) => setVencimento(idx, e.target.value)}
                      className="h-8"
                    />
                  </td>
                  <td className="p-2">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={p.valor}
                      onChange={(e) => setValor(idx, Number(e.target.value))}
                      className="h-8 text-right"
                    />
                  </td>
                  <td className="p-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-rose-500 hover:text-rose-600"
                      onClick={() => remover(idx)}
                      disabled={parcelas.length <= 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={adicionar} className="self-start">
          <Plus className="h-4 w-4 mr-1" /> Adicionar parcela
        </Button>

        <div className="flex justify-between items-center border-t pt-3 text-sm">
          <span className="text-muted-foreground">
            Total em parcelas:{' '}
            <span
              className={
                diferenca !== 0 ? 'text-amber-600 font-medium' : 'text-emerald-600 font-medium'
              }
            >
              {brl(soma)}
            </span>
            {diferenca !== 0 && (
              <span className="ml-2 text-amber-600">
                (diferença de {brl(Math.abs(diferenca))} para o total da venda)
              </span>
            )}
          </span>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={handleConfirm}
            disabled={busy || parcelas.length === 0}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null} Usar estas parcelas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
