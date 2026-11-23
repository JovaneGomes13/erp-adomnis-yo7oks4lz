import { useState, useEffect, useMemo } from 'react'
import { FileBarChart, Filter, Download, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import pb from '@/lib/pocketbase/client'
import { useRealtime } from '@/hooks/use-realtime'
import { withCompanyFilter } from '@/lib/company'
import { useToast } from '@/hooks/use-toast'

export default function DRE() {
  const { toast } = useToast()
  const [sales, setSales] = useState<any[]>([])
  const [payables, setPayables] = useState<any[]>([])
  const [year, setYear] = useState(new Date().getFullYear().toString())

  const loadData = async () => {
    try {
      const [sData, pData] = await Promise.all([
        pb.collection('sales').getFullList({ filter: withCompanyFilter() }),
        pb.collection('accounts_payable').getFullList({ filter: withCompanyFilter() }),
      ])
      setSales(sData)
      setPayables(pData)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadData()
  }, [])
  useRealtime('sales', loadData)
  useRealtime('accounts_payable', loadData)

  const calcPeriod = (yearFilter: string) => {
    const pSales = sales.filter((s) => s.created.startsWith(yearFilter))
    const pPayables = payables.filter((p) => p.due_date.startsWith(yearFilter))

    const receita = pSales.reduce((a, s) => a + s.total, 0)
    const custos = pPayables
      .filter((p) => p.category === 'Mercadorias para Revenda' || p.category === 'Matéria Prima')
      .reduce((a, p) => a + p.amount, 0)
    const despesas = pPayables
      .filter((p) => p.category === 'Consumo' || !p.category)
      .reduce((a, p) => a + p.amount, 0)
    const bruto = receita - custos
    const liquido = bruto - despesas

    return { receita, custos, despesas, bruto, liquido }
  }

  const current = useMemo(() => calcPeriod(year), [sales, payables, year])
  const prev = useMemo(() => calcPeriod((Number(year) - 1).toString()), [sales, payables, year])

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
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<dre ano="${year}">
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
    a.download = `DRE_${year}.xml`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Download do XML iniciado' })
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <FileBarChart className="w-6 h-6" /> DRE Avançado
          </h1>
          <p className="text-muted-foreground">
            Análise Vertical e Horizontal do Demonstrativo de Resultados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#fdfdfd] p-1.5 rounded-lg border border-[#e6e6e6]">
            <Filter className="w-4 h-4 text-muted-foreground ml-2" />
            <div className="w-px h-6 bg-[#e6e6e6] mx-1"></div>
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
          <CardTitle className="text-lg font-semibold text-[#024756]">DRE Anual - {year}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableBody>
              <TableRow className="bg-slate-50">
                <TableCell className="font-semibold py-3">Indicador</TableCell>
                <TableCell className="text-right font-semibold">Valor (R$)</TableCell>
                <TableCell className="text-right font-semibold text-muted-foreground">
                  Análise Vertical (%)
                </TableCell>
                <TableCell className="text-right font-semibold text-muted-foreground">
                  Análise Horizontal (A/A-1)
                </TableCell>
              </TableRow>

              <TableRow className="hover:bg-slate-50/50">
                <TableCell className="font-semibold text-emerald-700 py-4">
                  (+) Receita Bruta Total
                </TableCell>
                <TableCell className="text-right font-bold text-emerald-700">
                  R$ {current.receita.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">100.00%</TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {variation(current.receita, prev.receita).toFixed(2)}%
                </TableCell>
              </TableRow>

              <TableRow className="hover:bg-transparent">
                <TableCell className="font-medium text-rose-600 pl-8">
                  (-) Custos Variáveis
                </TableCell>
                <TableCell className="text-right font-medium text-rose-600">
                  - R$ {current.custos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {vertical(current.custos, current.receita).toFixed(2)}%
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {variation(current.custos, prev.custos).toFixed(2)}%
                </TableCell>
              </TableRow>

              <TableRow className="bg-[#fdfdfd] hover:bg-[#fdfdfd] border-y-2 border-[#e6e6e6]">
                <TableCell className="font-bold text-[#024756] py-4 text-base">
                  (=) Lucro Bruto
                </TableCell>
                <TableCell className="text-right font-bold text-[#024756] text-lg">
                  R$ {current.bruto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {vertical(current.bruto, current.receita).toFixed(2)}%
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {variation(current.bruto, prev.bruto).toFixed(2)}%
                </TableCell>
              </TableRow>

              <TableRow className="hover:bg-transparent">
                <TableCell className="font-medium text-rose-600 pl-8">(-) Despesas Fixas</TableCell>
                <TableCell className="text-right font-medium text-rose-600">
                  - R$ {current.despesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {vertical(current.despesas, current.receita).toFixed(2)}%
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {variation(current.despesas, prev.despesas).toFixed(2)}%
                </TableCell>
              </TableRow>

              <TableRow className="bg-[#024756] hover:bg-[#024756] text-white">
                <TableCell className="font-bold text-base py-5">(=) Lucro Líquido</TableCell>
                <TableCell className="text-right font-bold text-xl">
                  R$ {current.liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right opacity-90">
                  {vertical(current.liquido, current.receita).toFixed(2)}%
                </TableCell>
                <TableCell className="text-right opacity-90">
                  {variation(current.liquido, prev.liquido).toFixed(2)}%
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
