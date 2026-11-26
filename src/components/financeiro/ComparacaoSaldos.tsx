import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { brl } from '@/lib/format'
import {
  type DailyBalanceRow,
  type DailyBalancesSummary,
  type PostMonthOrigin,
  type PostMonthNet,
  signedAmount,
} from '@/services/daily-balances'

interface ComparacaoSaldosProps {
  rows: DailyBalanceRow[]
  summary: DailyBalancesSummary
  /** Movimentações pós-mês que só existem no sistema — decompõe a diferença. */
  postMonthOrigin?: PostMonthOrigin
  /** TODAS as movimentações pós-mês (OFX + só-sistema) — reconcilia saldo atual ↔ fechamento. */
  postMonth?: PostMonthNet
  /** true quando UMA conta está selecionada (comparativo banco↔sistema só fecha por conta). */
  singleAccount?: boolean
}

/** "2026-01-05 12:00:00.000Z" → "05/01/2026" sem fuso; nunca lança. */
const fmtDayOf = (value: any): string => {
  const day = String(value ?? '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '—'
  return `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`
}

const valorComSinal = (t: any) => {
  const v = signedAmount(t)
  return `${v >= 0 ? '+' : '−'} ${brl(Math.abs(v))}`
}

/**
 * Aba "Comparação de saldos" — visão DIÁRIA no estilo Conta Azul: uma linha
 * por dia com saldo acumulado do sistema vs banco e a diferença destacada;
 * ao expandir, o desmembramento das movimentações daquele dia. Somente
 * leitura: conciliar segue na aba "Conciliações pendentes".
 */
export function ComparacaoSaldos({
  rows,
  summary,
  postMonthOrigin,
  singleAccount = false,
}: ComparacaoSaldosProps) {
  const [openDay, setOpenDay] = useState<string | null>(null)
  const last = rows[rows.length - 1]
  const lastHasDiff = !!last && Math.abs(last.diff) >= 0.005
  // A diferença fechada é exatamente −(líquido pós-mês só no sistema): quando
  // a conta bate, a decomposição abaixo EXPLICA 100% do valor exibido.
  const decomposta =
    !!postMonthOrigin && singleAccount && Math.abs(postMonthOrigin.net + last.diff) < 0.005
  const monthLabel = last ? `${last.day.slice(5, 7)}/${last.day.slice(0, 4)}` : ''

  return (
    <div className="space-y-2">
      {/* Cards de resumo (Tudo / Dias sem pendências / Dias com pendências) */}
      <div className="grid grid-cols-3 rounded-md border overflow-hidden divide-x bg-white">
        <div className="py-1 text-center">
          <p className="text-xs text-muted-foreground">Tudo</p>
          <p className="text-base font-semibold leading-tight">{summary.totalDays}</p>
        </div>
        <div className="py-1 text-center">
          <p className="text-xs text-muted-foreground">Dias sem pendências</p>
          <p
            className={cn(
              'text-base font-semibold leading-tight',
              summary.daysOk === summary.totalDays && summary.totalDays > 0
                ? 'text-emerald-600'
                : '',
            )}
          >
            {summary.daysOk}
          </p>
        </div>
        <div className="py-1 text-center">
          <p className="text-xs text-muted-foreground">Dias com pendências</p>
          <p className="text-base font-semibold leading-tight text-amber-600">
            {summary.daysWithDiff}
          </p>
        </div>
      </div>

      {/* Nota de método: com o corte por mês, o saldo banco do fechamento é o
          saldo de 31/mês, NÃO o saldo atual da conta (que já reflete hoje). */}
      {!lastHasDiff && last && (
        <div
          className="rounded-md border border-emerald-200 bg-emerald-50 p-2 text-sm"
          role="status"
        >
          <p className="font-medium text-emerald-900">
            Fechamento de {last.label} bate: sistema {brl(last.systemBalance)} · banco{' '}
            {brl(last.bankBalance)} — diferença zero.
          </p>
          <p className="text-emerald-800">
            O saldo do banco aqui é o fechamento de {monthLabel} (corte por mês), não o saldo atual
            da conta, que já inclui os lançamentos dos meses seguintes importados do extrato OFX.
          </p>
        </div>
      )}

      {lastHasDiff && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-sm" role="status">
          <p className="font-medium text-amber-900">
            Diferença acumulada de {brl(Math.abs(last!.diff))} no fechamento de {last!.label} —
            sistema {brl(last!.systemBalance)} · banco {brl(last!.bankBalance)}
          </p>
          {decomposta && postMonthOrigin!.txs.length > 0 && (
            <div className="mt-1.5">
              <p className="text-amber-800">
                Origem: lançamentos DEPOIS de {monthLabel} que existem apenas no sistema (sem
                correspondência no extrato OFX importado) — entram no saldo do sistema, mas ainda
                não no extrato:
              </p>
              <ul className="mt-1 divide-y divide-amber-200">
                {postMonthOrigin!.txs.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-0.5">
                    <span className="w-20 shrink-0 text-xs text-amber-700">{fmtDayOf(t.date)}</span>
                    <span className="flex-1 min-w-0 truncate text-amber-900">
                      {t.description ?? '—'}
                    </span>
                    <span className="w-28 shrink-0 text-right font-medium text-amber-900">
                      {valorComSinal(t)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 font-medium text-amber-900">
                Soma dos lançamentos só no sistema: {brl(postMonthOrigin!.net)} → diferença no mês:{' '}
                {brl(-postMonthOrigin!.net)} ✓
              </p>
            </div>
          )}
          {decomposta && postMonthOrigin!.txs.length === 0 && (
            <p className="mt-1 text-amber-800">
              Nenhum lançamento pós-{monthLabel} só no sistema explica o valor — verifique
              movimentações datadas depois de {monthLabel} sem vínculo com o extrato OFX.
            </p>
          )}
          {!decomposta && !singleAccount && (
            <p className="mt-1 text-amber-800">
              Selecione uma conta bancária para decompor a diferença — o comparativo sistema × banco
              só fecha por conta (com "Todas as contas" os saldos se misturam).
            </p>
          )}
          {!decomposta && singleAccount && (
            <p className="mt-1 text-amber-800">
              A diferença não foi totalmente explicada pelos lançamentos listados — verifique
              movimentações sem vínculo com o extrato OFX nos meses seguintes.
            </p>
          )}
        </div>
      )}

      {/* Uma linha por dia — expandir mostra o desmembramento */}
      <div className="space-y-1">
        {rows.map((row) => {
          const isOpen = openDay === row.day
          return (
            <Card key={row.day} className="overflow-hidden py-0 gap-0">
              <button
                type="button"
                className="w-full text-left px-3 py-1.5 flex items-center gap-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024756]"
                aria-expanded={isOpen}
                aria-controls={`day-detail-${row.day}`}
                onClick={() => setOpenDay(isOpen ? null : row.day)}
              >
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                    isOpen && 'rotate-180',
                  )}
                  aria-hidden
                />
                <span className="font-semibold text-sm text-[#024756] whitespace-nowrap">
                  {row.label}
                </span>
                <span className="hidden md:inline text-xs text-muted-foreground whitespace-nowrap">
                  {row.weekday}
                </span>
                <span className="flex-1" />
                <span className="text-sm text-right tabular-nums whitespace-nowrap">
                  {brl(row.systemBalance)}
                </span>
                <span className="text-sm text-right tabular-nums whitespace-nowrap">
                  {brl(row.bankBalance)}
                </span>
                <span
                  className={cn(
                    'w-24 text-sm text-right tabular-nums whitespace-nowrap font-medium',
                    Math.abs(row.diff) < 0.005 ? 'text-emerald-600' : 'text-amber-600',
                  )}
                >
                  {Math.abs(row.diff) < 0.005 ? '—' : brl(row.diff)}
                </span>
              </button>
              {isOpen && (
                <div
                  id={`day-detail-${row.day}`}
                  className="border-t px-3 py-1.5 text-sm bg-slate-50/60"
                >
                  {row.systemTxs.length === 0 && (
                    <p className="text-muted-foreground py-1">Sem movimentações neste dia.</p>
                  )}
                  {row.systemTxs.map((t) => (
                    <div key={t.id} className="flex items-center gap-3 py-0.5">
                      <span className="w-40 shrink-0 truncate text-xs text-muted-foreground">
                        {t?.expand?.payable_id?.expand?.supplier_id?.name ??
                          t?.expand?.payable_id?.description ??
                          t?.expand?.receivable_id?.expand?.customer_id?.name ??
                          t?.description?.slice(0, 60) ??
                          '—'}
                      </span>
                      <span className="flex-1 min-w-0 truncate">{t?.description ?? '—'}</span>
                      {t?.ofx_id ? (
                        <span className="text-[11px] text-emerald-700 shrink-0">OFX</span>
                      ) : (
                        <span className="text-[11px] text-amber-700 shrink-0">só sistema</span>
                      )}
                      <span className="w-28 shrink-0 text-right tabular-nums font-medium">
                        {valorComSinal(t)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
