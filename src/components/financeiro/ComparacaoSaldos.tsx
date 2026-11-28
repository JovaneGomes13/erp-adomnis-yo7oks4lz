import { useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronRight, MoreHorizontal } from 'lucide-react'
import { brl, fmtDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type {
  DailyBalanceRow,
  DailyBalancesSummary,
  PostMonthOrigin,
  PostMonthNet,
  AccountBalanceAnchor,
} from '@/services/daily-balances'
import { round2, signedAmount } from '@/services/daily-balances'

export interface ComparacaoSaldosProps {
  rows: DailyBalanceRow[]
  summary: DailyBalancesSummary
  postMonthOrigin: PostMonthOrigin
  postMonth: PostMonthNet
  singleAccount: boolean
  /** Categorias financeiras (para o nome junto ao lançamento do sistema) */
  categories?: any[]
  /** Âncoras de saldo de extrato por conta (migração 0049) — fundamento da causa "rendimento lançado só no banco" */
  anchors?: AccountBalanceAnchor[]
}

/** Descrição curta e estável de uma movimentação (para a decomposição). */
function txLabel(t: any): string {
  const desc = String(t?.description ?? '—')
  return desc.length > 48 ? desc.slice(0, 45) + '…' : desc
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
  categories = [],
  anchors = [],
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
              {open && (
                <DayDetail
                  row={r}
                  singleAccount={singleAccount}
                  categories={categories}
                  hasStatementAnchor={anchors.length > 0}
                  onClose={() => setOpenDay(null)}
                />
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

/* ------------------------------------------------------------------ */
/* Detalhe do dia expandido — layout Conta Azul                        */
/* ------------------------------------------------------------------ */

interface DayDetailProps {
  row: DailyBalanceRow
  singleAccount: boolean
  categories: any[]
  /** true quando a conta tem saldo oficial de extrato gravado (âncora) */
  hasStatementAnchor: boolean
  onClose: () => void
}

/**
 * Painel do dia expandido (referência: tela "Contas financeiras" do Conta Azul):
 * banner "Saldo com diferença", duas colunas — "Lançado no Conta Azul" (sistema)
 * e "Movimentado no banco" (OFX) com pares alinhados por valor/dia — e linha
 * "Totais do dia" com Conta Azul (R$) / Banco (R$) / Diferença (R$).
 */
function DayDetail({
  row,
  singleAccount,
  categories,
  hasStatementAnchor,
  onClose,
}: DayDetailProps) {
  const dayDiff = Math.abs(row.diff) >= 0.005
  const categoryName = (id: any) => {
    const c = categories?.find((x) => x?.id === id)
    return String(c?.name ?? '')
  }
  // Pares sistema↔banco: casa por valor EXATO (com sinal) dentro do mesmo dia.
  // O que sobra de cada lado vira linha sem par — a origem da diferença do dia.
  const bankPool = [...row.bankTxs]
  const pairedBank = new Set<string>()
  const systemRows = row.systemTxs.map((t: any) => {
    const amount = signedAmount(t)
    const match = bankPool.find((o) => !pairedBank.has(o.id) && signedAmount(o) === amount)
    if (match) pairedBank.add(match.id)
    return { system: t, bank: match ?? null }
  })
  const bankRows = bankPool
    .filter((o) => !pairedBank.has(o.id))
    .map((o: any) => ({
      system: null,
      bank: o,
    }))
  const pairs = [...systemRows, ...bankRows]

  const systemTotal = round2(row.systemTxs.reduce((a: number, t: any) => a + signedAmount(t), 0))
  const bankTotal = round2(row.bankTxs.reduce((a: number, t: any) => a + signedAmount(t), 0))

  return (
    <div className="px-2 pb-2 pt-1 bg-white text-xs">
      {dayDiff && (
        <div className="mb-1.5 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />
          <p>
            <strong>Saldo com diferença de {brl(row.diff)}</strong> — os lançamentos sem par no
            outro lado explicam a diferença deste dia.
            {!singleAccount && ' Confira também as outras contas.'}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhe do dia"
            className="ml-auto shrink-0 rounded p-0.5 text-amber-700 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#024756]"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto_1fr_auto_auto] items-stretch gap-x-2 bg-slate-50/80 border rounded-t-md px-2 py-1 text-[11px] font-medium text-muted-foreground">
        <span>Lançado no Conta Azul</span>
        <span className="text-right w-20">Valor (R$)</span>
        <span>Movimentado no banco</span>
        <span className="text-right w-20">Valor (R$)</span>
        <span className="text-right w-24">Conciliação</span>
      </div>

      <ul className="border-x border-b rounded-b-md divide-y divide-border/60">
        {pairs.map((p, i) => {
          const sys = p.system
          const bank = p.bank
          const sysVal = sys ? signedAmount(sys) : null
          const bankVal = bank ? signedAmount(bank) : null
          const matched = !!sys && !!bank
          return (
            <li
              key={sys?.id ?? bank?.id ?? i}
              className="grid grid-cols-[1fr_auto_1fr_auto_auto] items-center gap-x-2 px-2 py-1 hover:bg-slate-50/60"
            >
              {/* — Coluna sistema — */}
              <div className="min-w-0">
                {sys ? (
                  <>
                    <p className="truncate text-foreground" title={String(sys?.description ?? '')}>
                      {txLabel(sys)}
                    </p>
                    {sys?.category_id && (
                      <p className="truncate text-[10px] text-muted-foreground">
                        {categoryName(sys.category_id) || 'Categoria'}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-muted-foreground/60 italic">—</p>
                )}
              </div>
              <span
                className={cn(
                  'text-right w-20 tabular-nums font-medium',
                  sysVal === null
                    ? 'text-transparent'
                    : sysVal >= 0
                      ? 'text-emerald-700'
                      : 'text-red-600',
                )}
              >
                {sysVal === null ? '—' : brl(sysVal)}
              </span>

              {/* — Coluna banco — */}
              <div className="min-w-0">
                {bank ? (
                  <p className="truncate text-foreground" title={String(bank?.description ?? '')}>
                    {txLabel(bank)}
                  </p>
                ) : (
                  <p className="text-muted-foreground/60 italic">—</p>
                )}
              </div>
              <span
                className={cn(
                  'text-right w-20 tabular-nums font-medium',
                  bankVal === null
                    ? 'text-transparent'
                    : bankVal >= 0
                      ? 'text-emerald-700'
                      : 'text-red-600',
                )}
              >
                {bankVal === null ? '—' : brl(bankVal)}
              </span>
              <span className="text-right w-24">
                {matched ? (
                  <span className="inline-flex items-center rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                    Manual
                  </span>
                ) : sys ? (
                  <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                    Só no sistema
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                    Só no banco
                  </span>
                )}
              </span>
            </li>
          )
        })}
        {pairs.length === 0 && (
          <li className="px-2 py-2 text-muted-foreground">Nenhum lançamento neste dia.</li>
        )}
      </ul>

      {/* — Totais do dia — */}
      <div className="mt-1.5 rounded-md border bg-white px-2 py-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <span>
            <strong>Totais do dia</strong>{' '}
            <span className="text-muted-foreground">{fmtDate(row.day)}</span>
          </span>
          <span className="flex items-center gap-4 tabular-nums">
            <span>
              Conta Azul (R$) <strong>{brl(systemTotal)}</strong>
            </span>
            <span>
              Banco (R$) <strong>{brl(bankTotal)}</strong>
            </span>
            <span className={dayDiff ? 'text-amber-700' : 'text-emerald-700'}>
              Diferença (R$) <strong>{brl(row.diff)}</strong>
            </span>
          </span>
        </div>
        {row.dayDiffDelta !== 0 && (
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Variação da diferença acumulada neste dia:{' '}
            <strong className={row.dayDiffDelta < 0 ? 'text-emerald-700' : 'text-amber-700'}>
              {row.dayDiffDelta < 0 ? '−' : '+'} {brl(Math.abs(row.dayDiffDelta))}
            </strong>{' '}
            — vinda dos lançamentos sem par listados acima.
          </p>
        )}
        {/* Causa NOMEADA da diferença: o que o banco lançou e o extrato OFX não
            traz como transação (rendimento/juros/tarifa), apurado pela âncora
            do saldo oficial do extrato (bank_statement_final_balance). */}
        {row.untrackedBankDelta !== 0 && (
          <p className="mt-0.5 text-[11px] text-amber-800">
            <strong>Causa: rendimento lançado só no banco</strong> —{' '}
            {row.untrackedBankDelta > 0 ? '+' : '−'} {brl(Math.abs(row.untrackedBankDelta))}{' '}
            creditado pelo banco e ausente do extrato OFX importado (apurado pelo saldo oficial do
            extrato
            {hasStatementAnchor ? '' : ', âncora não gravada'}). Diferença ajustada:{' '}
            <strong>{brl(row.adjustedDiff)}</strong>.
          </p>
        )}
      </div>

      {/* Menu de ações por lançamento OFX (visual Conta Azul) */}
      {row.bankTxs.length > 0 && (
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          <MoreHorizontal className="h-3 w-3" aria-hidden /> Use as ações na lista de movimentações
          abaixo para conciliar/desfazer cada lançamento do banco.
        </p>
      )}
    </div>
  )
}
