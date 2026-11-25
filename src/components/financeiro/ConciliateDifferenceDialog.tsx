import { useState, useEffect, useMemo } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { brl } from '@/lib/format'
import pb from '@/lib/pocketbase/client'
import { createAdjustment } from '@/services/conciliation'

export interface ConciliateDifferenceTarget {
  /** id do título (accounts_receivable/accounts_payable) */
  titleId: string
  type: 'payable' | 'receivable'
  titleDescription: string
  titleAmount: number
  partyName?: string
}

export interface ConciliateDifferenceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** movimentação bancária selecionada (bank_transactions) */
  tx: any
  target: ConciliateDifferenceTarget | null
  /** categorias financeiras da empresa (financial_categories) */
  categories: any[]
  /** chamado após o ajuste gravado e o título baixado */
  onDone: () => void
}

const ADJUSTMENT_TYPES = [
  { value: 'desconto', label: 'Desconto' },
  { value: 'juros', label: 'Juros' },
  { value: 'multa', label: 'Multa' },
  { value: 'tarifa', label: 'Tarifa bancária' },
  { value: 'outros', label: 'Outros' },
]

/** Categoria padrão sugerida conforme o tipo de ajuste e o lado do título. */
function defaultCategoryName(
  type: string,
  isPayable: boolean,
  direction: 'favor_empresa' | 'favor_cliente',
): string {
  if (type === 'desconto') {
    if (isPayable) return 'desconto' // desconto de fornecedor
    return direction === 'favor_empresa' ? 'desconto' : 'outros'
  }
  return type
}

/**
 * Diálogo de conciliação com diferença: mostra título x banco, calcula a
 * diferença e exige o lançamento do ajuste (tipo + valor + categoria) antes
 * de baixar o título. A baixa usa o fluxo existente (status Recebido/Pago) e
 * o saldo bancário continua sendo alterado só pelo hook on_bank_transaction_balance.
 */
export function ConciliateDifferenceDialog({
  open,
  onOpenChange,
  tx,
  target,
  categories = [],
  onDone,
}: ConciliateDifferenceDialogProps) {
  const { toast } = useToast()
  const [adjustType, setAdjustType] = useState('desconto')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const isPayable = target?.type === 'payable'
  const titleAmount = target?.titleAmount ?? 0
  const txAmount = tx ? Math.abs(Number(tx.amount)) : 0
  const diff = useMemo(() => Math.abs(titleAmount - txAmount), [titleAmount, txAmount])
  const hasDiff = diff >= 0.005

  // Direção: quem recebeu menos do que tinha direito.
  // Entrada com título > banco → desconto concedido; banco > título → recebeu a mais.
  // Saída com banco > título → pagou a mais (juros/tarifa); título > banco → pagou a menos.
  const direction: 'favor_empresa' | 'favor_cliente' =
    tx?.type === 'Entrada'
      ? titleAmount > txAmount
        ? 'favor_empresa'
        : 'favor_cliente'
      : txAmount > titleAmount
        ? 'favor_empresa'
        : 'favor_cliente'

  const diffLabel = useMemo(() => {
    if (!hasDiff) return ''
    if (tx?.type === 'Entrada') {
      return titleAmount > txAmount
        ? 'Recebido MENOS que o título (desconto concedido)'
        : 'Recebido MAIS que o título (acréscimo/juros)'
    }
    return txAmount > titleAmount
      ? 'Pago MAIS que o título (juros/tarifa/multa)'
      : 'Pago MENOS que o título (desconto obtido)'
  }, [hasDiff, tx?.type, titleAmount, txAmount])

  // Reset do form a cada abertura
  useEffect(() => {
    if (!open || !target) return
    setAdjustType('desconto')
    setAmount(hasDiff ? diff.toFixed(2) : '0.00')
    setCategoryId('')
    setNotes('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target?.titleId])

  if (!tx || !target) return null

  const handleSubmit = async () => {
    const adjAmount = parseFloat(amount.replace(',', '.'))
    if (!hasDiff) {
      toast({
        title: 'Sem diferença',
        description: 'Não há ajuste a lançar — use a conciliação direta.',
        variant: 'destructive',
      })
      return
    }
    if (!adjAmount || adjAmount <= 0) {
      toast({
        title: 'Informe o valor do ajuste',
        description: 'O ajuste é obrigatório quando há diferença entre título e banco.',
        variant: 'destructive',
      })
      return
    }
    if (!categoryId) {
      toast({
        title: 'Informe a categoria do ajuste',
        description: 'A categoria é obrigatória para que o ajuste apareça na DRE.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    let adjId: string | null = null
    try {
      adjId = await createAdjustment({
        bankTransactionId: tx.id,
        receivableId: isPayable ? null : target!.titleId,
        payableId: isPayable ? target!.titleId : null,
        type: adjustType as any,
        amount: adjAmount,
        direction,
        categoryId,
        date: tx.date,
        notes: notes || `${diffLabel} — título ${brl(titleAmount)} x banco ${brl(txAmount)}`,
      })

      // ORDEM IMPORTA: a bank_transaction ganha a relação PRIMEIRO (assim a
      // guarda anti-duplicidade do hook on_receivable_update/on_payable_update
      // encontra o lançamento já vinculado e NÃO cria outro), e só então o
      // título é baixado (status Recebido/Pago — fluxo existente, sem alterar
      // o valor). O saldo bancário é alterado apenas pelo hook
      // on_bank_transaction_balance.
      if (isPayable) {
        await pb.collection('bank_transactions').update(tx.id, { payable_id: target!.titleId })
        await pb.collection('accounts_payable').update(target!.titleId, {
          status: 'Pago',
          bank_account_id: tx.bank_account_id,
        })
      } else {
        await pb.collection('bank_transactions').update(tx.id, { receivable_id: target!.titleId })
        await pb.collection('accounts_receivable').update(target!.titleId, {
          status: 'Recebido',
          bank_account_id: tx.bank_account_id,
        })
      }

      toast({
        title: 'Conciliado com ajuste',
        description: `Ajuste de ${brl(adjAmount)} lançado pela categoria escolhida; título baixado.`,
      })
      onDone()
      onOpenChange(false)
    } catch (e: any) {
      // Rollback parcial: se a relação foi gravada mas a baixa falhou, desvincula
      // e remove o ajuste — a tela volta ao estado anterior (título Pendente).
      try {
        if (isPayable) await pb.collection('bank_transactions').update(tx.id, { payable_id: null })
        else await pb.collection('bank_transactions').update(tx.id, { receivable_id: null })
        if (adjId) await pb.collection('conciliation_adjustments').delete(adjId)
      } catch {
        /* best-effort */
      }
      toast({ title: 'Erro ao conciliar', description: e?.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  // Filtro de categorias padrão conforme o tipo (se existir na coleção)
  const suggestedDefault = defaultCategoryName(adjustType, !!isPayable, direction)

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onOpenChange(false)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Conciliar com diferença</DialogTitle>
          <DialogDescription>
            O valor do banco não confere com o título. Lance o ajuste com a categoria correspondente
            antes de baixar o título.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-3 text-center py-2">
          <div className="rounded-md border border-[#e6e6e6] bg-slate-50 p-3">
            <p className="text-xs text-muted-foreground uppercase">Título</p>
            <p className="font-bold text-[#024756]">{brl(titleAmount)}</p>
            <p className="text-xs text-muted-foreground truncate">{target.titleDescription}</p>
          </div>
          <div className="rounded-md border border-[#e6e6e6] bg-slate-50 p-3">
            <p className="text-xs text-muted-foreground uppercase">
              Banco ({tx.type === 'Entrada' ? 'crédito' : 'débito'})
            </p>
            <p className="font-bold">{brl(txAmount)}</p>
            <p className="text-xs text-muted-foreground truncate">{tx.description}</p>
          </div>
          <div
            className={`rounded-md border p-3 ${direction === 'favor_empresa' ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}
          >
            <p className="text-xs text-muted-foreground uppercase">Diferença</p>
            <p className="font-bold">{brl(diff)}</p>
            <p className="text-xs text-muted-foreground">{diffLabel}</p>
          </div>
          {target.partyName && (
            <p className="col-span-3 text-xs text-muted-foreground text-left">
              Cliente/Fornecedor: {target.partyName}
            </p>
          )}
        </div>

        <div className="space-y-4 border-t border-[#e6e6e6] pt-4">
          <div className="space-y-2">
            <Label htmlFor="adj-type">Tipo de ajuste</Label>
            <Select value={adjustType} onValueChange={setAdjustType}>
              <SelectTrigger id="adj-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ADJUSTMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="adj-amount">Valor do ajuste</Label>
              <Input
                id="adj-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Pré-preenchido com a diferença ({brl(diff)}) — editável.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="adj-category">Categoria</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger id="adj-category">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Sugestão: categoria de {suggestedDefault} se houver.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="adj-notes">Observações (opcional)</Label>
            <Input
              id="adj-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: desconto negociado com o cliente"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            className="bg-[#024756] hover:bg-[#024756]/90 text-white"
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving ? 'Conciliando…' : 'Lançar ajuste e conciliar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
