import { pb } from '@/lib/pocketbase/client'
import { companyFilter, withCompany, withCompanyFilter } from '@/lib/company'
import { isoToBR } from '@/lib/format'

/**
 * Fechamento de caixa do PDV e relatórios de vendas por forma de pagamento.
 * Fonte: coleção `sales` (vendas do PDV). Leitura apenas, exceto a gravação
 * do fechamento diário em `pdv_closings`.
 */

export type MethodKey = 'dinheiro' | 'credito' | 'debito' | 'pix' | 'outros'

export const METHOD_KEYS: MethodKey[] = ['dinheiro', 'credito', 'debito', 'pix', 'outros']

export const METHOD_LABELS: Record<MethodKey, string> = {
  dinheiro: 'Dinheiro',
  credito: 'Cartão de crédito',
  debito: 'Cartão de débito',
  pix: 'PIX',
  outros: 'Outros / cartão sem tipo',
}

export type Totals = Record<MethodKey, number> & { total: number; sales_count: number }

export type DailyRow = { day: string; totals: Totals }

export type SaleLike = {
  id: string
  total?: unknown
  payment_method?: unknown
  status?: unknown
  natureza_operacao?: unknown
  created: string
}

export type PdvClosing = {
  id: string
  closing_date: string
  user_id: string
  responsible_name?: string
  dinheiro: number
  credito: number
  debito: number
  pix: number
  outros: number
  total: number
  sales_count: number
  notes?: string
  created: string
}

const cent = (n: number) => Math.round(n * 100) / 100
const pad = (n: number) => String(n).padStart(2, '0')

export function emptyTotals(): Totals {
  return { dinheiro: 0, credito: 0, debito: 0, pix: 0, outros: 0, total: 0, sales_count: 0 }
}

function semAcento(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Converte o texto salvo em `sales.payment_method` numa das formas do fechamento. */
export function methodKeyOf(paymentMethod: unknown): MethodKey {
  const s = semAcento(String(paymentMethod ?? ''))
  if (s.includes('dinheiro')) return 'dinheiro'
  if (s.includes('pix')) return 'pix'
  if (s.includes('credito')) return 'credito'
  if (s.includes('debito')) return 'debito'
  // "Cartão" genérico (legado do PDV) não diz crédito ou débito: vai em Outros.
  return 'outros'
}

/** Vendas do PDV: exclui canceladas e vendas de serviço (módulo Vendas de Serviços). */
export function isPdvSale(s: SaleLike): boolean {
  if (semAcento(String(s.status ?? '')).includes('cancel')) return false
  if (semAcento(String(s.natureza_operacao ?? '')).includes('servi')) return false
  return true
}

function addSale(t: Totals, s: SaleLike): void {
  const v = Number(s.total) || 0
  const k = methodKeyOf(s.payment_method)
  t[k] = cent(t[k] + v)
  t.total = cent(t.total + v)
  t.sales_count += 1
}

export function summarizeSales(sales: SaleLike[]): Totals {
  const t = emptyTotals()
  for (const s of sales) if (isPdvSale(s)) addSale(t, s)
  return t
}

/** Dia local (YYYY-MM-DD) de um timestamp do PocketBase ("2026-12-05 20:40:59.392Z"). */
export function dayKeyOf(created: string): string {
  const d = new Date(String(created).replace(' ', 'T'))
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Início (meia-noite local) de um dia YYYY-MM-DD, em UTC, no formato de filtro do PocketBase. */
function localMidnightFilter(day: string, plusDays = 0): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d + plusDays).toISOString().replace('T', ' ')
}

/** Início de um dia UTC (YYYY-MM-DD), usado para casar o fechamento salvo. */
function utcDayFilter(day: string, plusDays = 0): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + plusDays)).toISOString().replace('T', ' ')
}

/** Vendas do PDV entre duas datas locais (inclusive), da empresa do usuário. */
export async function fetchPdvSales(from: string, to: string): Promise<SaleLike[]> {
  const range = `created >= "${localMidnightFilter(from)}" && created < "${localMidnightFilter(to, 1)}"`
  const filter = [companyFilter(), range].filter(Boolean).join(' && ')
  const items = await pb.collection('sales').getFullList({ filter, sort: 'created' })
  return Array.isArray(items) ? (items as unknown as SaleLike[]) : []
}

/** Totais por dia (só dias com venda) e consolidado do período. */
export function buildDailyRows(sales: SaleLike[]): { rows: DailyRow[]; consolidated: Totals } {
  const map = new Map<string, Totals>()
  const consolidated = emptyTotals()
  for (const s of Array.isArray(sales) ? sales : []) {
    if (!isPdvSale(s)) continue
    const day = dayKeyOf(s.created)
    if (!map.has(day)) map.set(day, emptyTotals())
    addSale(map.get(day) as Totals, s)
    addSale(consolidated, s)
  }
  const rows = [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, totals]) => ({ day, totals }))
  return { rows, consolidated }
}

/** Fechamento já registrado para o dia (YYYY-MM-DD local), se houver. */
export async function getClosingForDay(day: string): Promise<PdvClosing | null> {
  const range = `closing_date >= "${utcDayFilter(day)}" && closing_date < "${utcDayFilter(day, 1)}"`
  const filter = [companyFilter(), range].filter(Boolean).join(' && ')
  const res = await pb.collection('pdv_closings').getList(1, 1, { filter })
  return (res.items[0] as unknown as PdvClosing) ?? null
}

export async function listClosings(): Promise<PdvClosing[]> {
  const res = await pb.collection('pdv_closings').getList(1, 50, {
    filter: companyFilter() || undefined,
    sort: '-closing_date',
  })
  return Array.isArray(res.items) ? (res.items as unknown as PdvClosing[]) : []
}

export type ClosingInput = {
  day: string
  userId: string
  responsibleName: string
  totals: Totals
  notes: string
}

/** Grava o fechamento do dia. Índice UNIQUE (empresa, data) barra o segundo fechamento. */
export async function createClosing(input: ClosingInput): Promise<PdvClosing> {
  const t = input.totals
  const rec = await pb.collection('pdv_closings').create(
    withCompany({
      user_id: input.userId,
      closing_date: `${input.day} 12:00:00.000Z`,
      responsible_name: input.responsibleName,
      dinheiro: t.dinheiro,
      credito: t.credito,
      debito: t.debito,
      pix: t.pix,
      outros: t.outros,
      total: t.total,
      sales_count: t.sales_count,
      notes: input.notes.trim(),
    }),
  )
  return rec as unknown as PdvClosing
}

/** Sessões de caixa que intersectam o dia local (abertas ou fechadas nele). */
export type SessionInfo = {
  id: string
  status: string
  caixa_nome: string
  operador_nome: string
  fundo_troco: number
  aberto_em: string
  fechado_em: string
  esperado_por_metodo: Totals
  contado_por_metodo: Totals | null
  total_contado: number
}

function filterByLocalDay(field: string, day: string): string {
  return `${field} >= "${localMidnightFilter(day)}" && ${field} < "${localMidnightFilter(day, 1)}"`
}

export async function fetchSessionsOfDay(day: string): Promise<SessionInfo[]> {
  const cond = `(${filterByLocalDay('aberto_em', day)} || (${filterByLocalDay(
    'fechado_em',
    day,
  )} && status = "fechada"))`
  const filter = [companyFilter(), cond].filter(Boolean).join(' && ')
  const res = await pb.collection('pdv_sessions').getFullList({
    filter,
    sort: 'aberto_em',
    expand: 'caixa,operador',
  })
  const rows = (Array.isArray(res.items) ? res.items : []) as unknown as Array<
    Record<string, unknown> & { id: string }
  >
  return rows.map(toSessionInfo)
}

/**
 * Sessões ABERTAS da empresa (qualquer dia de abertura) no mesmo formato da
 * tabela de sessões do fechamento diário. A tela de fechamento une este
 * resultado ao do dia: uma sessão aberta ontem e ainda não fechada continua
 * visível em "Sessões de caixa do dia" em vez de sumir da listagem.
 */
export async function fetchOpenSessions(): Promise<SessionInfo[]> {
  const filter = withCompanyFilter('status = "aberta"')
  const res = await pb.collection('pdv_sessions').getFullList({
    filter: filter || undefined,
    sort: 'aberto_em',
    expand: 'caixa,operador',
  })
  const rows = (Array.isArray(res.items) ? res.items : []) as unknown as Array<
    Record<string, unknown> & { id: string }
  >
  return rows.map(toSessionInfo)
}

function toSessionInfo(r: Record<string, unknown> & { id: string }): SessionInfo {
  const esperadoRaw = safeParse(r.valores_esperados)
  const contadoRaw = safeParse(r.valores_contados)
  const e = emptyTotals()
  const c = contadoRaw ? emptyTotals() : null
  for (const k of METHOD_KEYS) {
    e[k] = Number(esperadoRaw?.[k]) || 0
    if (c) c[k] = Number(contadoRaw?.[k]) || 0
  }
  e.total = cent(e.total + METHOD_KEYS.reduce((acc, k) => acc + e[k], 0))
  if (c) c.total = cent(c.total + METHOD_KEYS.reduce((acc, k) => acc + c[k], 0))
  return {
    id: r.id,
    status: String(r.status ?? ''),
    caixa_nome: String(r.expand?.caixa?.nome ?? ''),
    operador_nome: String(r.expand?.operador?.name ?? r.expand?.operador?.email ?? '') || '—',
    fundo_troco: Number(r.fundo_troco) || 0,
    aberto_em: String(r.aberto_em ?? ''),
    fechado_em: String(r.fechado_em ?? ''),
    esperado_por_metodo: e,
    contado_por_metodo: c,
    total_contado: Number(r.total_contado) || 0,
  }
}

function safeParse(v: unknown): Record<string, number> | null {
  if (!v) return null
  try {
    const p = typeof v === 'string' ? JSON.parse(v) : v
    return p && typeof p === 'object' ? (p as Record<string, number>) : null
  } catch {
    return null
  }
}

/** Linhas de console por sessão, para o fechamento diário consolidar. */
export function sessionConsoleRows(
  sessions: SessionInfo[],
): Array<{ caixa: string; esperado: number; contado: number; diferenca: number }> {
  return (Array.isArray(sessions) ? sessions : []).map((s) => {
    const esperado = s.esperado_por_metodo.total
    const contado = s.contado_por_metodo ? s.contado_por_metodo.total : s.total_contado
    return { caixa: s.caixa_nome || '—', esperado, contado, diferenca: cent(contado - esperado) }
  })
}

/** CSV com separador ";" e decimal "," (abre certo no Excel em pt-BR). */
export function buildCsv(rows: DailyRow[], consolidated: Totals): string {
  const fmt = (n: number) => n.toFixed(2).replace('.', ',')
  const head = ['Data', ...METHOD_KEYS.map((k) => METHOD_LABELS[k]), 'Total', 'Vendas']
  const line = (label: string, t: Totals) => [
    label,
    ...METHOD_KEYS.map((k) => fmt(t[k])),
    fmt(t.total),
    String(t.sales_count),
  ]
  const lines = [
    head,
    ...(Array.isArray(rows) ? rows : []).map((r) => line(isoToBR(r.day), r.totals)),
    line('Consolidado', consolidated),
  ]
  return (
    '\uFEFF' +
    lines.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n')
  )
}
