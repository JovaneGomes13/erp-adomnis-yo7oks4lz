import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { brl, isoToBR } from '@/lib/format'
import {
  METHOD_KEYS,
  METHOD_LABELS,
  buildCsv,
  buildDailyRows,
  fetchPdvSales,
  type DailyRow,
  type Totals,
} from '@/services/pdv-closing'

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Erro inesperado')

const firstOfMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Relatório de vendas por forma de pagamento num período, com totais por dia e consolidado. */
export function RelatorioPagamentosPeriodo() {
  const { toast } = useToast()
  const [from, setFrom] = useState(firstOfMonth())
  const [to, setTo] = useState(today())
  const [result, setResult] = useState<{
    from: string
    to: string
    rows: DailyRow[]
    consolidated: Totals
  } | null>(null)
  const [loading, setLoading] = useState(false)

  const invalid = !from || !to || from > to

  const handleGenerate = async () => {
    if (invalid) return
    setLoading(true)
    try {
      const sales = await fetchPdvSales(from, to)
      const { rows, consolidated } = buildDailyRows(sales)
      setResult({ from, to, rows, consolidated })
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erro ao gerar relatório', description: errMsg(e) })
    } finally {
      setLoading(false)
    }
  }

  const exportCsv = () => {
    if (!result) return
    const blob = new Blob([buildCsv(result.rows, result.consolidated)], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vendas-por-pagamento_${result.from}_a_${result.to}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const period = useMemo(
    () => (result ? `${isoToBR(result.from)} a ${isoToBR(result.to)}` : ''),
    [result],
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end gap-4 print:hidden">
        <div className="space-y-1.5">
          <Label htmlFor="rel-from">Data inicial</Label>
          <Input
            id="rel-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-[200px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rel-to">Data final</Label>
          <Input
            id="rel-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-[200px]"
          />
        </div>
        <Button
          onClick={handleGenerate}
          disabled={invalid || loading}
          className="bg-[#C4510A] hover:bg-[#D96B27] text-white"
        >
          {loading ? 'Gerando…' : 'Gerar relatório'}
        </Button>
        {result && (
          <>
            <Button variant="outline" onClick={exportCsv}>
              Exportar CSV
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              Imprimir
            </Button>
          </>
        )}
      </div>
      {invalid && (from || to) && (
        <p role="alert" className="text-sm text-destructive print:hidden">
          A data inicial deve ser anterior ou igual à data final.
        </p>
      )}

      {result && (
        <section aria-labelledby="rel-resultado" className="space-y-4">
          <div>
            <h2 id="rel-resultado" className="text-lg font-semibold text-[#024756]">
              Vendas por forma de pagamento — {period}
            </h2>
            <p className="text-sm text-muted-foreground">
              Vendas do PDV (exclui canceladas e vendas de serviço). Use para conferir com o extrato
              bancário e o relatório da maquininha.
            </p>
          </div>
          <div className="overflow-x-auto rounded-md border border-[#e6e6e6]">
            <table className="w-full text-sm">
              <caption className="sr-only">Totais por dia e consolidado no período</caption>
              <thead className="bg-muted/30 text-left">
                <tr>
                  <th scope="col" className="p-2">
                    Data
                  </th>
                  {METHOD_KEYS.map((k) => (
                    <th key={k} scope="col" className="p-2 text-right">
                      {METHOD_LABELS[k]}
                    </th>
                  ))}
                  <th scope="col" className="p-2 text-right">
                    Total
                  </th>
                  <th scope="col" className="p-2 text-right">
                    Vendas
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.day} className="border-t border-[#e6e6e6]">
                    <td className="p-2">{isoToBR(r.day)}</td>
                    {METHOD_KEYS.map((k) => (
                      <td key={k} className="p-2 text-right">
                        {brl(r.totals[k])}
                      </td>
                    ))}
                    <td className="p-2 text-right font-semibold">{brl(r.totals.total)}</td>
                    <td className="p-2 text-right">{r.totals.sales_count}</td>
                  </tr>
                ))}
                {result.rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={METHOD_KEYS.length + 3}
                      className="p-4 text-center text-muted-foreground"
                    >
                      Nenhuma venda no período.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="border-t-2 border-[#024756] bg-[#024756]/5 font-semibold">
                <tr>
                  <th scope="row" className="p-2 text-left">
                    Consolidado
                  </th>
                  {METHOD_KEYS.map((k) => (
                    <td key={k} className="p-2 text-right">
                      {brl(result.consolidated[k])}
                    </td>
                  ))}
                  <td className="p-2 text-right text-[#C4510A]">
                    {brl(result.consolidated.total)}
                  </td>
                  <td className="p-2 text-right">{result.consolidated.sales_count}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
