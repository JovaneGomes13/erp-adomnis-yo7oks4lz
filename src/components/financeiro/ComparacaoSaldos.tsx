import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { brl, fmtDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type {
  DailyBalanceRow,
  DailyBalancesSummary,
  PostMonthOrigin,
  PostMonthNet,
} from '@/services/daily-balances'
import { round2, signedAmount } from '@/services/daily-balances'

export interface ComparacaoSaldosProps {
  rows: DailyBalanceRow[]
  summary: DailyBalancesSummary
  postMonthOrigin: PostMonthOrigin
  postMonth: PostMonthNet
  singleAccount: boolean
}

/** Descrição curta e estável de uma movimentação (para a decomposição). */
function txLabel(t: any): string {
  const desc = String(t?.description ?? '—')
  return desc.length > 60 ? desc.slice(0, 57) + '…' : desc
}

/** Lista compacta de movimentações de um lado da decomposição. */
function TxList({ txs, tone }: { txs: any[]; tone: 'amber' | 'sky' }) {
  if (txs.length === 0) {
    return <p className="text-xs text-muted-foreground py-1">Nenhum lançamento.</p>
  }
  return (
    <ul className="divide-y divide-border/60">
      {txs.map((t, i) => (
        <li key={t?.id ?? i} className="flex items-center justify-between gap-2 py-1 text-xs">
          <span className="min-w-0 truncate text-muted-foreground">{txLabel(t)}</span>
          <span
            className={cn(
              'shrink-0 tabular-nums font-medium',
              tone === 'amber' ? 'text-amber-700' : 'text-sky-700',
            )}
          >
            {t?.type === 'Entrada' ? '+' : '−'} {brl(Math.abs(Number(t?.amount) || 0))}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function ComparacaoSaldos({
  rows,
  summary,
  postMonthOrigin,
  postMonth,
  singleAccount,
}: ComparacaoSaldosProps) {
  const [openDay, setOpenDay] = useState<string | null>(null)
  const [showPostMonth, setShowPostMonth] = useState(false)

  const lastRow = rows.length > 0 ? rows[rows.length - 1] : null
  // Fechamento do mês (sistema) e saldo atual da conta (verdade do hook de saldo).
  const closingSystem = lastRow?.systemBalance ?? 0
  const currentBalance = round2(closingSystem + postMonth.net)
  const bankClosing = lastRow?.bankBalance ?? 0
  const diff = round2(closingSystem - bankClosing)
  const hasDiff = Math.abs(diff) >= 0.005
  const hasOrigin =
    postMonthOrigin.txs.length > 0 || postMonth.systemOnlyTxs.length > 0 || postMonth.ofxCount > 0

  return (
    <div className="px-3 pb-3">
      {/* ---------- Resumo do mês ---------- */}
      <div className="mb-1.5 rounded-md border bg-white px-3 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-0.5">
          <span className="font-semibold text-[#024756] text-sm">Resumo do mês</span>
          <span>
            Dias com diferença:{' '}
            <strong className={summary.daysWithDiff > 0 ? 'text-amber-700' : 'text-emerald-700'}>
              {summary.daysWithDiff}
            </strong>{' '}
            de {summary.totalDays}
          </span>
          <span>
            Fechamento sistema: <strong>{brl(closingSystem)}</strong>
          </span>
          <span>
            Fechamento banco: <strong>{brl(bankClosing)}</strong>
          </span>
          <span>
            Diferença:{' '}
            <strong className={hasDiff ? 'text-amber-700' : 'text-emerald-700'}>{brl(diff)}</strong>
          </span>
          <span>
            Saldo atual da conta: <strong>{brl(currentBalance)}</strong>
          </span>
        </div>
        {hasOrigin && (
          <button
            type="button"
            onClick={() => setShowPostMonth((v) => !v)}
            aria-expanded={showPostMonth}
            className="mt-0.5 text-[11px] text-[#024756] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#024756]"
          >
            {showPostMonth ? '▾ Ocultar' : '▸ Ver'} de onde vem a diferença (fechamento → saldo
            atual)
          </button>
        )}
        {showPostMonth && hasOrigin && (
          <div className="mt-1.5 space-y-2 rounded border bg-slate-50/60 p-2">
            <div className="grid gap-2 md:grid-cols-2">
              <div>
                <p className="font-medium text-amber-700">
                  Só no sistema ({postMonthOrigin.txs.length}) — líquido {brl(postMonthOrigin.net)}
                </p>
                <p className="text-[11px] text-muted-foreground mb-1">
                  Baixas de títulos/transferências ainda não refletidas no extrato importado.
                </p>
                <TxList txs={postMonthOrigin.txs} tone="amber" />
              </div>
              <div>
                <p className="font-medium text-sky-700">
                  Só no extrato OFX ({postMonth.ofxCount}) — líquido{' '}
                  {brl(round2(postMonth.net - postMonthOrigin.net))}
                </p>
                <p className="text-[11px] text-muted-foreground mb-1">
                  Lançamentos bancários após o mês, já no saldo atual e ainda não conciliados com
                  títulos.
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {postMonth.ofxCount === 0
                    ? 'Nenhum lançamento OFX posterior ao mês.'
                    : `Ex.: ${postMonth.ofxCount} lançamentos do extrato (fev→hoje). Veja o detalhe no Extrato de movimentações.`}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground border-t pt-1.5">
              Fechamento do mês {brl(closingSystem)} {postMonth.net < 0 ? '−' : '+'}{' '}
              {brl(Math.abs(postMonth.net))} (líquido posterior) = saldo atual {brl(currentBalance)}
              . A diferença vs. banco no mês ({brl(diff)}) some quando esses lançamentos são
              conciliados/importados mês a mês.
            </p>
          </div>
        )}
      </div>

      {/* ---------- Cabeçalho da tabela ---------- */}
      <div
        className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 px-2 py-1 text-[11px] font-medium text-muted-foreground border-b bg-white"
        aria-hidden="true"
      >
        <span>Data</span>
        <span className="w-28 text-right">Saldo no sistema</span>
        <span className="w-28 text-right">Saldo no banco</span>
        <span className="w-24 text-right">Diferença</span>
      </div>

      {/* ---------- Linhas por dia ---------- */}
      <div>
        {rows.map((r) => {
          const dayDiff = Math.abs(r.diff) >= 0.005
          const open = openDay === r.day
          return (
            <div key={r.day} className="border-b border-border/50">
              <button
                type="button"
                onClick={() => setOpenDay(open ? null : r.day)}
                aria-expanded={open}
                className="grid w-full grid-cols-[1fr_auto_auto_auto] items-center gap-x-3 px-2 py-0.5 text-xs text-left hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#024756]"
              >
                <span className="flex items-center gap-1 min-w-0">
                  {dayDiff ? (
                    open ? (
                      <ChevronDown
                        className="w-3.5 h-3.5 shrink-0 text-amber-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        className="w-3.5 h-3.5 shrink-0 text-amber-600"
                        aria-hidden="true"
                      />
                    )
                  ) : (
                    <span className="w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {r.label} <span className="text-muted-foreground">· {r.weekday}</span>
                  </span>
                </span>
                <span className="w-28 text-right tabular-nums">{brl(r.systemBalance)}</span>
                <span className="w-28 text-right tabular-nums">{brl(r.bankBalance)}</span>
                <span
                  className={cn(
                    'w-24 text-right tabular-nums font-medium',
                    dayDiff ? 'text-amber-700' : 'text-emerald-700',
                  )}
                >
                  {brl(r.diff)}
                </span>
              </button>
              {open && r.dayDiffDelta !== 0 && (
                <p className="px-2 pt-1 text-[11px] text-muted-foreground">
                  Variação da diferença neste dia:{' '}
                  <strong className={r.dayDiffDelta < 0 ? 'text-emerald-700' : 'text-amber-700'}>
                    {r.dayDiffDelta < 0 ? '−' : '+'} {brl(Math.abs(r.dayDiffDelta))}
                  </strong>{' '}
                  — vinda dos lançamentos "só no sistema" vs. "só no banco" listados abaixo.
                </p>
              )}
              {open && (
                <div className="grid gap-2 md:grid-cols-2 px-2 pb-2 pt-1 bg-slate-50/60 text-xs">
                  <div>
                    <p className="font-medium text-amber-700 mb-0.5">
                      No sistema — total {r.systemTxs.length}
                    </p>
                    <TxList txs={r.systemTxs} tone="amber" />
                    {r.systemOnlyTxs.length > 0 && (
                      <div className="mt-1.5">
                        <p className="font-medium text-amber-700 mb-0.5">
                          ▸ Desse total, SÓ NO SISTEMA ({r.systemOnlyTxs.length}) — líquido{' '}
                          {brl(round2(r.systemOnlyTxs.reduce((a, t) => a + signedAmount(t), 0)))}
                        </p>
                        <p className="text-[11px] text-muted-foreground mb-0.5">
                          Sem ofx_id: baixa de título/transferência lançada aqui, sem par no extrato
                          importado — se for artefato, resolve no Extrato de movimentações
                          (excluir/religar).
                        </p>
                        <TxList txs={r.systemOnlyTxs} tone="amber" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-muted-foreground mb-0.5">
                      No extrato OFX ({r.bankTxs.length})
                    </p>
                    <TxList txs={r.bankTxs} tone="sky" />
                    {r.ofxOnlyTxs.length > 0 && (
                      <div className="mt-1.5">
                        <p className="font-medium text-sky-700 mb-0.5">
                          ▸ Só no BANCO, sem par no sistema no mesmo dia/valor (
                          {r.ofxOnlyTxs.length}) — líquido{' '}
                          {brl(round2(r.ofxOnlyTxs.reduce((a, t) => a + signedAmount(t), 0)))}
                        </p>
                        <TxList txs={r.ofxOnlyTxs} tone="sky" />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
        {rows.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma movimentação neste mês.
          </p>
        )}
      </div>
    </div>
  )
}
