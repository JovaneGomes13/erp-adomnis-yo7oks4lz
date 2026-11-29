import { useState, useEffect, useMemo, Fragment } from 'react'
import { FileBarChart, Filter, Download, FileText, LayoutList, ListTree } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { withCompanyFilter, strictCompanyFilter } from '@/lib/company'
import { useToast } from '@/hooks/use-toast'
import { brl } from '@/lib/format'
import { getDrePeriod, getDreCategoryLines, CategoryLine } from '@/services/dre'

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

const GROUP_LABEL: Record<CategoryLine['group'], string> = {
  receita: 'Receitas',
  custo: 'Custos Variáveis',
  despesa: 'Despesas',
}

const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })

export default function DRE() {
  const { toast } = useToast()
  const [receivables, setReceivables] = useState<any[]>([])
  const [payables, setPayables] = useState<any[]>([])
  const [adjustments, setAdjustments] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [year, setYear] = useState('2026')
  const [month, setMonth] = useState('1')
  const [view, setView] = useState<'mensal' | 'anual'>('mensal')
  const [mode, setMode] = useState<'grupo' | 'categoria'>('grupo')

  const loadData = async () => {
    try {
      const [rData, pData, aData, cData] = await Promise.all([
        pb.collection('accounts_receivable').getFullList({ filter: withCompanyFilter() }),
        pb.collection('accounts_payable').getFullList({ filter: withCompanyFilter() }),
        pb
          .collection('conciliation_adjustments')
          .getFullList({ filter: withCompanyFilter() })
          .catch(() => [] as any[]),
        pb.collection('financial_categories').getFullList({ filter: strictCompanyFilter() }),
      ])
      setReceivables(rData)
      setPayables(pData)
      setAdjustments(aData)
      setCategories(cData)
    } catch (e) {
      console.error(e)
      toast({
        title: 'Erro ao carregar dados da DRE',
        description: 'Não foi possível buscar os títulos. Recarregue a página.',
        variant: 'destructive',
      })
    }
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useRealtime('accounts_receivable', loadData)
  useRealtime('accounts_payable', loadData)
  useRealtime('conciliation_adjustments', loadData)

  const y = Number(year)
  const m = Number(month)
  const current = useMemo(
    () => getDrePeriod(receivables, payables, y, m, adjustments, categories),
    [receivables, payables, y, m, adjustments, categories],
  )
  const annual = useMemo(
    () => getDrePeriod(receivables, payables, y, null, adjustments, categories),
    [receivables, payables, y, adjustments, categories],
  )
  const prev = useMemo(
    () => getDrePeriod(receivables, payables, y - 1, m, adjustments, categories),
    [receivables, payables, y, m, adjustments, categories],
  )

  const catLines = useMemo(() => {
    const args = [
      receivables,
      payables,
      adjustments,
      categories,
      y,
      view === 'mensal' ? m : null,
    ] as const
    return getDreCategoryLines(...args)
  }, [receivables, payables, adjustments, categories, y, m, view])

  const variation = (curr: number, pr: number) => {
    if (pr === 0) return curr > 0 ? 100 : 0
    return ((curr - pr) / pr) * 100
  }

  const vertical = (val: number, total: number) => {
    if (total === 0) return 0
    return (val / total) * 100
  }

  const exportPDF = () => {
    window.print()
    toast({ title: 'Impressão iniciada' })
  }
  const exportXML = () => {
    const period = view === 'mensal' ? `${MONTHS[m - 1]} de ${year}` : `Ano ${year}`
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<dre ano="${year}" mes="${view === 'mensal' ? month : ''}" periodo="${period}" regime="competencia">
  <receita_bruta>${current.receita.toFixed(2)}</receita_bruta>
  <custos_variaveis>${current.custos.toFixed(2)}</custos_variaveis>
  <lucro_bruto>${current.bruto.toFixed(2)}</lucro_bruto>
  <despesas_fixas>${current.despesas.toFixed(2)}</despesas_fixas>
  <lucro_liquido>${current.liquido.toFixed(2)}</lucro_liquido>
</dre>`
    const blob = new Blob([xml], { type: 'text/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `DRE_${period.replace(/\s+/g, '_')}.xml`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Download do XML iniciado' })
  }

  const shown = view === 'mensal' ? current : annual

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <FileBarChart className="w-6 h-6" /> DRE Avançado
          </h1>
          <p className="text-muted-foreground">
            Análise Vertical e Horizontal do Demonstrativo de Resultados — regime de competência
            (contabiliza pela competência dos títulos, independentemente do recebimento). Inclui
            ajustes de conciliação (descontos/acréscimos) pela data do ajuste.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#fdfdfd] p-1.5 rounded-lg border border-[#e6e6e6]">
            <Filter className="w-4 h-4 text-muted-foreground ml-2" />
            <div className="w-px h-6 bg-[#e6e6e6] mx-1"></div>
            <Select value={view} onValueChange={(v) => setView(v as 'mensal' | 'anual')}>
              <SelectTrigger className="w-[110px] border-none shadow-none focus:ring-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mensal">Mensal</SelectItem>
                <SelectItem value="anual">Anual</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {view === 'mensal' && (
            <div className="flex items-center bg-[#fdfdfd] p-1.5 rounded-lg border border-[#e6e6e6]">
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="w-[140px] border-none shadow-none focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((mm, i) => (
                    <SelectItem key={mm} value={String(i + 1)}>
                      {mm}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex items-center bg-[#fdfdfd] p-1.5 rounded-lg border border-[#e6e6e6]">
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-[100px] border-none shadow-none focus:ring-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2024">2024</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Alternador de visão: por grupo (padrão) ou por categoria */}
          <div
            className="flex items-center bg-[#fdfdfd] p-1.5 rounded-lg border border-[#e6e6e6]"
            role="group"
            aria-label="Modo de exibição da DRE"
          >
            <Button
              size="sm"
              variant={mode === 'grupo' ? 'default' : 'ghost'}
              className={mode === 'grupo' ? 'bg-[#024756] hover:bg-[#024756]/90' : ''}
              onClick={() => setMode('grupo')}
              aria-pressed={mode === 'grupo'}
            >
              <ListTree className="w-4 h-4 mr-1" aria-hidden="true" /> Por grupo
            </Button>
            <Button
              size="sm"
              variant={mode === 'categoria' ? 'default' : 'ghost'}
              className={mode === 'categoria' ? 'bg-[#024756] hover:bg-[#024756]/90' : ''}
              onClick={() => setMode('categoria')}
              aria-pressed={mode === 'categoria'}
            >
              <LayoutList className="w-4 h-4 mr-1" aria-hidden="true" /> Por categoria
            </Button>
          </div>

          <Button variant="outline" onClick={exportPDF}>
            <FileText className="w-4 h-4 mr-2" /> Exportar PDF
          </Button>
          <Button variant="outline" onClick={exportXML}>
            <Download className="w-4 h-4 mr-2" /> Exportar XML
          </Button>
        </div>
      </div>

      <Card className="border-[#e6e6e6] shadow-sm max-w-5xl print:shadow-none print:border-none">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6] print:bg-transparent">
          <CardTitle className="text-lg font-semibold text-[#024756]">
            {view === 'mensal' ? `DRE Mensal - ${MONTHS[m - 1]}/${year}` : `DRE Anual - ${year}`}
            {' · '}
            {mode === 'grupo' ? 'visão por grupo' : 'visão por categoria'}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {mode === 'grupo' ? (
            <Table>
              <TableBody>
                <TableRow className="bg-slate-50">
                  <TableCell className="font-semibold py-3">Indicador</TableCell>
                  <TableCell className="text-right font-semibold">Valor (R$)</TableCell>
                  <TableCell className="text-right font-semibold text-muted-foreground">
                    Análise Vertical (%)
                  </TableCell>
                  <TableCell className="text-right font-semibold text-muted-foreground">
                    Análise Horizontal (
                    {view === 'mensal' ? 'mês x mesmo mês ano anterior' : 'A/A-1'})
                  </TableCell>
                </TableRow>

                <TableRow className="hover:bg-slate-50/50">
                  <TableCell className="font-semibold text-emerald-700 py-4">
                    (+) Receita Bruta Total
                  </TableCell>
                  <TableCell className="text-right font-bold text-emerald-700">
                    R$ {fmt(shown.receita)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">100.00%</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {variation(shown.receita, prev.receita).toFixed(2)}%
                  </TableCell>
                </TableRow>

                <TableRow className="hover:bg-transparent">
                  <TableCell className="font-medium text-rose-600 pl-8">
                    (-) Custos Variáveis
                  </TableCell>
                  <TableCell className="text-right font-medium text-rose-600">
                    - R$ {fmt(shown.custos)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {vertical(shown.custos, shown.receita).toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {variation(shown.custos, prev.custos).toFixed(2)}%
                  </TableCell>
                </TableRow>

                <TableRow className="bg-[#fdfdfd] hover:bg-[#fdfdfd] border-y-2 border-[#e6e6e6]">
                  <TableCell className="font-bold text-[#024756] py-4 text-base">
                    (=) Lucro Bruto
                  </TableCell>
                  <TableCell className="text-right font-bold text-[#024756] text-lg">
                    R$ {fmt(shown.bruto)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {vertical(shown.bruto, shown.receita).toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {variation(shown.bruto, prev.bruto).toFixed(2)}%
                  </TableCell>
                </TableRow>

                <TableRow className="hover:bg-transparent">
                  <TableCell className="font-medium text-rose-600 pl-8">
                    (-) Despesas Fixas
                  </TableCell>
                  <TableCell className="text-right font-medium text-rose-600">
                    - R$ {fmt(shown.despesas)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {vertical(shown.despesas, shown.receita).toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {variation(shown.despesas, prev.despesas).toFixed(2)}%
                  </TableCell>
                </TableRow>

                <TableRow className="bg-[#024756] hover:bg-[#024756] text-white">
                  <TableCell className="font-bold text-base py-5">(=) Lucro Líquido</TableCell>
                  <TableCell className="text-right font-bold text-xl">
                    R$ {fmt(shown.liquido)}
                  </TableCell>
                  <TableCell className="text-right opacity-90">
                    {vertical(shown.liquido, shown.receita).toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right opacity-90">
                    {variation(shown.liquido, prev.liquido).toFixed(2)}%
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="py-3">Categoria</TableHead>
                  <TableHead>Grupo</TableHead>
                  <TableHead className="text-right">Valor lançado (R$)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {catLines.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                      Nenhum lançamento no período.
                    </TableCell>
                  </TableRow>
                )}
                {(['receita', 'custo', 'despesa'] as const).map((g) => {
                  const rows = catLines.filter((l) => l.group === g)
                  if (rows.length === 0) return null
                  const total = rows.reduce((a, l) => a + l.amount, 0)
                  return (
                    <Fragment key={g}>
                      {rows.map((l) => (
                        <TableRow key={`${g}:${l.id}`}>
                          <TableCell className="font-medium">{l.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {GROUP_LABEL[g]}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className={`text-right font-medium ${g === 'receita' ? 'text-emerald-700' : 'text-rose-600'}`}
                          >
                            {g === 'receita' ? '' : '- '}
                            {fmt(l.amount)}
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow key={`${g}-total`} className="bg-slate-50 font-semibold">
                        <TableCell colSpan={2}>Total — {GROUP_LABEL[g]}</TableCell>
                        <TableCell
                          className={`text-right ${g === 'receita' ? 'text-emerald-700' : 'text-rose-600'}`}
                        >
                          {g === 'receita' ? '' : '- '}
                          {fmt(total)}
                        </TableCell>
                      </TableRow>
                    </Fragment>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
