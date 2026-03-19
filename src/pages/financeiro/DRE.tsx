import { useState, useMemo } from 'react'
import { FileBarChart, Filter } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import useFinancialStore from '@/stores/useFinancialStore'

const MONTHS = [
  { value: '01', label: 'Janeiro' },
  { value: '02', label: 'Fevereiro' },
  { value: '03', label: 'Março' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Maio' },
  { value: '06', label: 'Junho' },
  { value: '07', label: 'Julho' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
]

const YEARS = ['2026', '2025', '2024']

export default function DRE() {
  const [month, setMonth] = useState('03')
  const [year, setYear] = useState('2026')

  const { payables, receivables } = useFinancialStore()

  const dre = useMemo(() => {
    const periodFilter = (dateStr: string) => {
      if (!dateStr) return false
      return dateStr.startsWith(`${year}-${month}`)
    }

    const periodReceivables = receivables.filter((r) => periodFilter(r.dueDate))
    const periodPayables = payables.filter((p) => periodFilter(p.dueDate))

    let vendas = 0
    let custosVariaveis = 0
    let despesasFixas = 0

    periodReceivables.forEach((r) => {
      if (r.accountId.startsWith('1.')) vendas += r.value
    })

    periodPayables.forEach((p) => {
      if (p.accountId.startsWith('3.') || p.accountId.startsWith('4.')) {
        custosVariaveis += p.value
      } else {
        // Assume anything else as fixed expenses for this level of DRE abstraction
        despesasFixas += p.value
      }
    })

    const lucroBruto = vendas - custosVariaveis
    const lucroLiquido = lucroBruto - despesasFixas

    return { vendas, custosVariaveis, lucroBruto, despesasFixas, lucroLiquido }
  }, [payables, receivables, month, year])

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <FileBarChart className="w-6 h-6" />
            Dashboard DRE
          </h1>
          <p className="text-muted-foreground">
            Demonstrativo de Resultados do Exercício (Gerencial e Contábil).
          </p>
        </div>
        <div className="flex items-center gap-2 bg-[#fdfdfd] p-1.5 rounded-lg border border-[#e6e6e6]">
          <Filter className="w-4 h-4 text-muted-foreground ml-2" />
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[130px] border-none shadow-none focus:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="w-px h-6 bg-[#e6e6e6] mx-1"></div>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[100px] border-none shadow-none focus:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="border-[#e6e6e6] shadow-sm max-w-4xl">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle className="text-lg font-semibold text-[#024756]">
            Estrutura Analítica de Resultados - {MONTHS.find((m) => m.value === month)?.label}/
            {year}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableBody>
              <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                <TableCell className="font-semibold text-emerald-700 py-4">
                  (+) Vendas Brutas / Receitas de Serviços
                </TableCell>
                <TableCell className="text-right font-bold text-emerald-700">
                  R$ {dre.vendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
              <TableRow className="hover:bg-transparent">
                <TableCell className="font-medium text-rose-600 pl-8">
                  (-) Custos Variáveis (Impostos, Comissões, Fretes)
                </TableCell>
                <TableCell className="text-right font-medium text-rose-600">
                  - R$ {dre.custosVariaveis.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
              <TableRow className="bg-[#fdfdfd] hover:bg-[#fdfdfd] border-y-2 border-[#e6e6e6]">
                <TableCell className="font-bold text-[#024756] py-4 text-base">
                  (=) Lucro Bruto (Margem de Contribuição)
                </TableCell>
                <TableCell className="text-right font-bold text-[#024756] text-lg">
                  R$ {dre.lucroBruto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
              <TableRow className="hover:bg-transparent">
                <TableCell className="font-medium text-rose-600 pl-8">
                  (-) Despesas Fixas (Operacionais, Aluguel, Pessoal)
                </TableCell>
                <TableCell className="text-right font-medium text-rose-600">
                  - R$ {dre.despesasFixas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
              <TableRow className="bg-[#024756] hover:bg-[#024756] text-white">
                <TableCell className="font-bold text-base py-5">(=) Lucro Líquido</TableCell>
                <TableCell className="text-right font-bold text-xl">
                  R$ {dre.lucroLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
