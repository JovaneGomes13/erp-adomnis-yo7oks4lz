import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { brl } from '@/lib/format'
import {
  type DailyBalanceRow,
  type DailyBalancesSummary,
  signedAmount,
} from '@/services/daily-balances'

interface ComparacaoSaldosProps {
  rows: DailyBalanceRow[]
  summary: DailyBalancesSummary
}

/**
 * Aba "Comparação de saldos" — visão DIÁRIA no estilo Conta Azul: uma linha
 * por dia com saldo acumulado do sistema vs banco e a diferença destacada;
 * ao expandir, o desmembramento das movimentações daquele dia. Somente
 * leitura: conciliar segue na aba "Conciliações pendentes".
 */
export function ComparacaoSaldos({ rows, summary }: ComparacaoSaldosProps) {
  const [openDay, setOpenDay] = useState<string | null>(null)
  const last = rows[rows.length - 1]

  return (
    <div className="space-y-4">
      {/* Cards de resumo (Tudo / Dias sem pendências / Dias com pendências) */}
      <div className="grid grid-cols-3 rounded-md border overflow-hidden divide-x bg-white">
        <div className="py-4 text-center">
          <p className="text-sm text-muted-foreground">Tudo</p>
          <p className="text-2xl font-semibold">{summary.totalDays}</p>
        </div>
        <div className="py-4 text-center">
          <p className="text-sm text-muted-foreground">Dias sem pendências</p>
          <p
            className={cn(
              'text-2xl font-semibold',
              summary.daysOk === summary.totalDays && summary.totalDays > 0
                ? 'text-emerald-600'
                : '',
            )}
          >
            {summary.daysOk}
          </p>
        </div>
        <div className="py-4 text-center">
          <p className="text-sm text-muted-foreground">Dias com pendências</p>
          <p className="text-2xl font-semibold text-amber-600">{summary.daysWithDiff}</p>
        </div>
      </div>

      {last && Math.abs(last.diff) >= 0.005 && (
        <div
          className="rounded-md border border-amber-300 bg-amber-50 p-4 flex items-start gap-3"
          role="status"
        >
          <span className="text-amber-600 mt-0.5" aria-hidden="true">
            ⚠
          </span>
          <p className="text-sm text-amber-800">
            Diferença acumulada de {brl(Math.abs(last.diff))} no fim de {last.label} — provavelmente
            há lançamentos dos meses seguintes ainda não conciliados ou sem título vinculado.
          </p>
        </div>
      )}

      {/* Uma linha por dia — expandir mostra o desmembramento */}
      <div className="space-y-2">
        {rows.map((row) => {
          const isOpen = openDay === row.day
          return (
            <Card key={row.day} className="overflow-hidden py-0">
              <button
                type="button"
                className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]"
                aria-expanded={isOpen}
                aria-controls={`day-detail-${row.day}`}
                onClick={() => setOpenDay(isOpen ? null : row.day)}
              >
                <span className="font-semibold text-[#024756] whitespace-nowrap">{row.label}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {row.weekday}
                </span>
                <Badge
                  className={cn(
                    'shrink-0',
                    Math.abs(row.diff) < 0.005
                      ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-amber-100 text-amber-800 hover:bg-amber-100',
                  )}
                >
                  {Math.abs(row.diff) < 0.005
                    ? 'Saldo conferido'
                    : `Saldo com diferença de ${brl(Math.abs(row.diff))}`}
                </Badge>
                <span className="ml-auto text-right shrink-0">
                  <span className="block text-xs text-muted-foreground">Sistema / Banco</span>
                  <span className="block text-sm font-medium">
                    {brl(row.systemBalance)} / {brl(row.bankBalance)}
                  </span>
                </span>
                <ChevronDown
                  className={cn('h-4 w-4 shrink-0 transition-transform', isOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div
                  id={`day-detail-${row.day}`}
                  className="border-t px-4 py-3 bg-slate-50/60 space-y-4"
                >
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Movimentações do dia</p>
                      <p className="font-semibold">
                        {row.systemTxs.length} ·{' '}
                        {brl(row.systemTxs.reduce((acc, t) => acc + signedAmount(t), 0))}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Saldo do sistema ao fim do dia</p>
                      <p className="font-semibold">{brl(row.systemBalance)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Saldo do banco ao fim do dia</p>
                      <p className="font-semibold">{brl(row.bankBalance)}</p>
                    </div>
                    <p className="col-span-3 text-xs text-muted-foreground">
                      {row.allConciliated
                        ? 'Todas as movimentações do dia têm título vinculado ou transferência.'
                        : 'Há movimentações sem título vinculado — concilie na aba Conciliações pendentes.'}
                    </p>
                  </div>
                  <ul className="divide-y">
                    {row.systemTxs.map((t) => (
                      <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
                        <span className="w-14 shrink-0 text-xs text-muted-foreground">
                          {row.label}
                        </span>
                        <span className="flex-1 min-w-0 truncate">{t.description ?? '—'}</span>
                        <Badge
                          variant="outline"
                          className={cn(
                            'shrink-0 text-[10px]',
                            t?.payable_id || t?.receivable_id || t?.transfer_pair_id
                              ? 'text-emerald-700 bg-emerald-50'
                              : 'text-amber-700 bg-amber-50',
                          )}
                        >
                          {t?.payable_id || t?.receivable_id
                            ? 'Conciliado'
                            : t?.transfer_pair_id
                              ? 'Transferência'
                              : 'Pendente'}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            'shrink-0 text-[10px]',
                            t?.ofx_id ? 'text-blue-700 bg-blue-50' : 'text-slate-600 bg-slate-100',
                          )}
                        >
                          {t?.ofx_id ? 'No banco (OFX)' : 'Só no sistema'}
                        </Badge>
                        <span
                          className={cn(
                            'w-28 text-right shrink-0 font-medium',
                            signedAmount(t) >= 0 ? 'text-emerald-600' : 'text-rose-600',
                          )}
                        >
                          {signedAmount(t) >= 0 ? '+' : '-'} {brl(Math.abs(signedAmount(t)))}
                        </span>
                      </li>
                    ))}
                    {row.systemTxs.length === 0 && (
                      <li className="py-2 text-sm text-muted-foreground">
                        Nenhuma movimentação neste dia.
                      </li>
                    )}
                  </ul>
                  <p className="text-xs text-muted-foreground">
                    Fechamento do dia: sistema {brl(row.systemBalance)} · banco{' '}
                    {brl(row.bankBalance)} · diferença{' '}
                    {Math.abs(row.diff) < 0.005 ? 'zero' : brl(row.diff)}
                  </p>
                </div>
              )}
            </Card>
          )
        })}
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Nenhuma movimentação neste mês para comparar saldos.
          </p>
        )}
      </div>
    </div>
  )
}
