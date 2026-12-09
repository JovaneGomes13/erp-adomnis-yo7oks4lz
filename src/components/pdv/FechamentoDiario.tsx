import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { brl, todayISO } from '@/lib/format'
import {
  METHOD_KEYS,
  METHOD_LABELS,
  createClosing,
  emptyTotals,
  fetchPdvSales,
  fetchOpenSessions,
  fetchSessionsOfDay,
  getClosingForDay,
  listClosings,
  summarizeSales,
  type PdvClosing,
  type SessionInfo,
  type Totals,
} from '@/services/pdv-closing'

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Erro inesperado')

/** Fechamento do caixa do dia: resumo por forma de pagamento + registro imutável. */
export function FechamentoDiario() {
  const { toast } = useToast()
  const { user } = useAuth()
  const [day, setDay] = useState(todayISO())
  const [totals, setTotals] = useState<Totals>(emptyTotals())
  const [closing, setClosing] = useState<PdvClosing | null>(null)
  const [history, setHistory] = useState<PdvClosing[]>([])
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sessions, setSessions] = useState<SessionInfo[]>([])
  const [sessionsError, setSessionsError] = useState<string | null>(null)

  const load = useCallback(
    async (d: string) => {
      setLoading(true)
      try {
        // Sessões carregam em promessa SEPARADA: falha lá não derruba o resumo
        // de vendas nem o fechamento — e o erro fica VISÍVEL (não engolido).
        const [sales, existing] = await Promise.all([fetchPdvSales(d, d), getClosingForDay(d)])
        setTotals(summarizeSales(sales))
        setClosing(existing)
      } catch (e) {
        toast({ variant: 'destructive', title: 'Erro ao carregar o dia', description: errMsg(e) })
      } finally {
        setLoading(false)
      }
      try {
        const [ofDay, open] = await Promise.all([fetchSessionsOfDay(d), fetchOpenSessions()])
        // Sessões ABERTAS de qualquer dia (fonte da verdade de "sessão ativa")
        // entram sempre na tabela, mesmo abertas em dia anterior — senão uma
        // sessão aberta ontem e ainda não fechada sumiria daqui.
        const merged = [...(Array.isArray(ofDay) ? ofDay : [])]
        for (const o of Array.isArray(open) ? open : []) {
          if (!merged.some((s) => s.id === o.id)) merged.push(o)
        }
        setSessions(merged)
        setSessionsError(null)
      } catch (e) {
        setSessions([])
        setSessionsError(errMsg(e))
      }
    },
    [toast],
  )

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await listClosings())
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erro ao listar fechamentos', description: errMsg(e) })
    }
  }, [toast])

  useEffect(() => {
    load(day)
  }, [day, load])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const handleSave = async () => {
    if (closing || saving) return
    setSaving(true)
    try {
      // Recalcula no momento do registro, para gravar exatamente o que foi somado.
      const sales = await fetchPdvSales(day, day)
      const fresh = summarizeSales(sales)
      const rec = await createClosing({
        day,
        userId: user?.id ?? '',
        responsibleName: user?.name || user?.email || '',
        totals: fresh,
        notes,
      })
      setTotals(fresh)
      setClosing(rec)
      setNotes('')
      toast({ title: 'Caixa fechado', description: `Fechamento de ${day} registrado.` })
      loadHistory()
    } catch (e) {
      // Índice único (empresa, data): se já existe, mostra o fechamento existente.
      const existing = await getClosingForDay(day).catch(() => null)
      if (existing) setClosing(existing)
      toast({
        variant: 'destructive',
        title: 'Não foi possível fechar o caixa',
        description: errMsg(e),
      })
    } finally {
      setSaving(false)
    }
  }

  const when = (iso: string) => new Date(iso.replace(' ', 'T')).toLocaleString('pt-BR')

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end gap-4 print:hidden">
        <div className="space-y-1.5">
          <Label htmlFor="fechamento-dia">Dia do fechamento</Label>
          <Input
            id="fechamento-dia"
            type="date"
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            className="w-[200px]"
          />
        </div>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">
          Imprimir resumo do dia
        </Button>
      </div>

      <section aria-labelledby="resumo-dia" className="space-y-3">
        <h2 id="resumo-dia" className="text-lg font-semibold text-[#024756]">
          Vendas do dia por forma de pagamento
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {METHOD_KEYS.map((k) => (
            <Card key={k} className="border-[#e6e6e6]">
              <CardHeader className="pb-2">
                <CardDescription>{METHOD_LABELS[k]}</CardDescription>
                <CardTitle className="text-xl text-[#024756]">{brl(totals[k])}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
        <Card className="border-[#C4510A]/40">
          <CardContent className="py-4 flex flex-wrap gap-x-8 gap-y-2 justify-between">
            <p className="text-sm text-muted-foreground">
              Total do dia: <span className="font-bold text-[#024756]">{brl(totals.total)}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              Vendas: <span className="font-bold text-[#024756]">{totals.sales_count}</span>
            </p>
            {loading && <p className="text-sm text-muted-foreground">Carregando…</p>}
          </CardContent>
        </Card>
      </section>

      {sessionsError && (
        <Alert className="border-red-300 bg-red-50 print:hidden">
          <AlertTitle className="text-red-700">Erro ao carregar as sessões de caixa</AlertTitle>
          <AlertDescription className="text-red-700">
            {sessionsError} — a tabela de sessões do dia não pôde ser carregada. Verifique os campos
            valores_esperados/valores_contados/total_contado em pdv_sessions.
          </AlertDescription>
        </Alert>
      )}

      {sessions.length > 0 && (
        <section aria-labelledby="sessoes-do-dia" className="space-y-3">
          <h2 id="sessoes-do-dia" className="text-lg font-semibold text-[#024756]">
            Sessões de caixa do dia
          </h2>
          <p className="text-xs text-muted-foreground">
            Inclui sessões abertas de dias anteriores, ainda não fechadas.
          </p>
          <div className="overflow-x-auto rounded-md border border-[#e6e6e6]">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-left">
                <tr>
                  <th scope="col" className="p-2">
                    Caixa
                  </th>
                  <th scope="col" className="p-2">
                    Operador
                  </th>
                  <th scope="col" className="p-2">
                    Status
                  </th>
                  <th scope="col" className="p-2">
                    Abertura
                  </th>
                  <th scope="col" className="p-2">
                    Fechamento
                  </th>
                  <th scope="col" className="p-2 text-right">
                    Fundo de troco
                  </th>
                  {METHOD_KEYS.map((k) => (
                    <th key={k} scope="col" className="p-2 text-right">
                      {METHOD_LABELS[k]}
                    </th>
                  ))}
                  <th scope="col" className="p-2 text-right">
                    Esperado
                  </th>
                  <th scope="col" className="p-2 text-right">
                    Contado
                  </th>
                  <th scope="col" className="p-2 text-right">
                    Diferença
                  </th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => {
                  const contado = s.contado_por_metodo
                    ? s.contado_por_metodo.total
                    : s.total_contado
                  const esperado = s.esperado_por_metodo.total
                  const dif = Math.round((contado - esperado) * 100) / 100
                  return (
                    <tr key={s.id} className="border-t border-[#e6e6e6]">
                      <td className="p-2 font-medium text-[#024756]">{s.caixa_nome || '—'}</td>
                      <td className="p-2">{s.operador_nome}</td>
                      <td className="p-2">
                        {s.status === 'aberta' ? (
                          <span className="text-[#C4510A] font-medium">Aberta</span>
                        ) : (
                          <span className="text-muted-foreground">Fechada</span>
                        )}
                      </td>
                      <td className="p-2 whitespace-nowrap">
                        {s.aberto_em ? when(s.aberto_em) : '—'}
                      </td>
                      <td className="p-2 whitespace-nowrap">
                        {s.fechado_em ? when(s.fechado_em) : '—'}
                      </td>
                      <td className="p-2 text-right">{brl(s.fundo_troco)}</td>
                      {METHOD_KEYS.map((k) => (
                        <td key={k} className="p-2 text-right text-muted-foreground">
                          {brl(s.esperado_por_metodo[k])}
                        </td>
                      ))}
                      <td className="p-2 text-right font-semibold">{brl(esperado)}</td>
                      <td className="p-2 text-right">{contado > 0 ? brl(contado) : '—'}</td>
                      <td
                        className={`p-2 text-right font-semibold ${
                          dif === 0
                            ? 'text-emerald-700'
                            : dif > 0
                              ? 'text-emerald-700'
                              : 'text-red-600'
                        }`}
                      >
                        {s.status === 'fechada' ? brl(dif) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            Valores por forma de pagamento referem-se ao esperado da sessão (fundo + vendas +
            suprimentos − sangrias). A diferença é calculada no fechamento da sessão.
          </p>
        </section>
      )}

      {closing ? (
        <Alert className="border-[#024756]">
          <AlertTitle className="text-[#024756]">Caixa já fechado neste dia</AlertTitle>
          <AlertDescription>
            Fechado por {closing.responsible_name || 'usuário não identificado'} em{' '}
            {when(closing.created)}. Total registrado: {brl(closing.total)} ({closing.sales_count}{' '}
            vendas). Um dia só pode ser fechado uma vez.
          </AlertDescription>
        </Alert>
      ) : (
        <section aria-labelledby="registrar-fechamento" className="space-y-3 print:hidden">
          <h2 id="registrar-fechamento" className="text-lg font-semibold text-[#024756]">
            Registrar fechamento
          </h2>
          <div className="space-y-1.5 max-w-xl">
            <Label htmlFor="fechamento-obs">Observações (opcional)</Label>
            <Textarea
              id="fechamento-obs"
              value={notes}
              maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: diferença de R$ 2,00 no troco"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={loading || saving}
            className="bg-[#C4510A] hover:bg-[#D96B27] text-white"
          >
            {saving ? 'Registrando…' : 'Registrar fechamento do dia'}
          </Button>
        </section>
      )}

      <section aria-labelledby="historico-fechamentos" className="space-y-3">
        <h2 id="historico-fechamentos" className="text-lg font-semibold text-[#024756]">
          Fechamentos registrados
        </h2>
        <div className="overflow-x-auto rounded-md border border-[#e6e6e6]">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 text-left">
              <tr>
                <th scope="col" className="p-2">
                  Data
                </th>
                <th scope="col" className="p-2">
                  Responsável
                </th>
                <th scope="col" className="p-2 text-right">
                  Dinheiro
                </th>
                <th scope="col" className="p-2 text-right">
                  Crédito
                </th>
                <th scope="col" className="p-2 text-right">
                  Débito
                </th>
                <th scope="col" className="p-2 text-right">
                  PIX
                </th>
                <th scope="col" className="p-2 text-right">
                  Outros
                </th>
                <th scope="col" className="p-2 text-right">
                  Total
                </th>
                <th scope="col" className="p-2">
                  Registrado em
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id} className="border-t border-[#e6e6e6]">
                  <td className="p-2">
                    {h.closing_date?.slice(0, 10).split('-').reverse().join('/')}
                  </td>
                  <td className="p-2">{h.responsible_name || '—'}</td>
                  <td className="p-2 text-right">{brl(Number(h.dinheiro) || 0)}</td>
                  <td className="p-2 text-right">{brl(Number(h.credito) || 0)}</td>
                  <td className="p-2 text-right">{brl(Number(h.debito) || 0)}</td>
                  <td className="p-2 text-right">{brl(Number(h.pix) || 0)}</td>
                  <td className="p-2 text-right">{brl(Number(h.outros) || 0)}</td>
                  <td className="p-2 text-right font-semibold">{brl(Number(h.total) || 0)}</td>
                  <td className="p-2">{when(h.created)}</td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-4 text-center text-muted-foreground">
                    Nenhum fechamento registrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
