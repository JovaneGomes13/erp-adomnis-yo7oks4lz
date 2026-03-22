import { useState, useMemo } from 'react'
import { FileBarChart, Filter, CreditCard, Banknote, QrCode } from 'lucide-react'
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
import { cn } from '@/lib/utils'
import useFinancialStore from '@/stores/useFinancialStore'

const PERIODS = [
  { value: 'mensal', label: 'Mensal' },
  { value: 'bimestral', label: 'Bimestral' },
  { value: 'semestral', label: 'Semestral' },
  { value: 'anual', label: 'Anual' },
]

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

const BIMESTERS = Array.from({ length: 6 }, (_, i) => ({
  value: `${i + 1}`,
  label: `${i + 1}º Bimestre`,
}))
const SEMESTERS = [
  { value: '1', label: '1º Semestre' },
  { value: '2', label: '2º Semestre' },
]
const YEARS = ['2026', '2025', '2024']

export default function DRE() {
  const [periodType, setPeriodType] = useState('mensal')
  const [periodValue, setPeriodValue] = useState('03')
  const [year, setYear] = useState('2026')
  const [viewType, setViewType] = useState<'sintetico' | 'analitico'>('sintetico')

  const { payables, receivables } = useFinancialStore()

  const handleTypeChange = (v: string) => {
    setPeriodType(v)
    if (v === 'mensal') setPeriodValue('03')
    else if (v === 'bimestral' || v === 'semestral') setPeriodValue('1')
  }

  const dre = useMemo(() => {
    const periodFilter = (dateStr: string) => {
      if (!dateStr) return false
      const [y, m] = dateStr.split('-')
      if (y !== year) return false
      if (periodType === 'anual') return true

      const mNum = parseInt(m, 10)
      if (periodType === 'mensal') return m === periodValue
      if (periodType === 'bimestral') return Math.ceil(mNum / 2).toString() === periodValue
      if (periodType === 'semestral') return Math.ceil(mNum / 6).toString() === periodValue
      return false
    }

    // Para o DRE (Competência), consideramos a data de emissão/vencimento original
    // Filter out zero-value records ensuring accuracy
    const periodReceivables = receivables.filter((r) => periodFilter(r.dueDate) && r.value > 0)
    const periodPayables = payables.filter((p) => periodFilter(p.dueDate) && p.value > 0)

    let vendas = 0,
      custosVariaveis = 0,
      despesasFixas = 0
    let vendasDinheiro = 0,
      vendasPix = 0,
      vendasCartao = 0,
      outrasVendas = 0

    const analitico = { vendas: {} as any, custos: {} as any, despesas: {} as any }

    const addAnalitico = (type: 'vendas' | 'custos' | 'despesas', item: any) => {
      if (!analitico[type][item.accountId])
        analitico[type][item.accountId] = { name: item.accountName, value: 0 }
      analitico[type][item.accountId].value += item.value
    }

    periodReceivables.forEach((r) => {
      if (r.accountId.startsWith('1.')) {
        vendas += r.value
        addAnalitico('vendas', r)

        // Classificação por meio de pagamento baseada na descrição (Integração PDV)
        const desc = r.description.toLowerCase()
        if (desc.includes('dinheiro')) vendasDinheiro += r.value
        else if (desc.includes('pix')) vendasPix += r.value
        else if (desc.includes('cartão') || desc.includes('cartao')) vendasCartao += r.value
        else outrasVendas += r.value
      }
    })

    periodPayables.forEach((p) => {
      if (p.accountId.startsWith('3.') || p.accountId.startsWith('4.')) {
        custosVariaveis += p.value
        addAnalitico('custos', p)
      } else if (!p.accountId.startsWith('5.')) {
        despesasFixas += p.value
        addAnalitico('despesas', p)
      }
    })

    const sortAnalitico = (obj: any) =>
      Object.entries(obj)
        .map(([id, d]: any) => ({ id, ...d }))
        .sort((a, b) => a.id.localeCompare(b.id))

    return {
      vendas,
      vendasDinheiro,
      vendasPix,
      vendasCartao,
      outrasVendas,
      custosVariaveis,
      despesasFixas,
      lucroBruto: vendas - custosVariaveis,
      lucroLiquido: vendas - custosVariaveis - despesasFixas,
      analitico: {
        vendas: sortAnalitico(analitico.vendas),
        custos: sortAnalitico(analitico.custos),
        despesas: sortAnalitico(analitico.despesas),
      },
    }
  }, [payables, receivables, periodType, periodValue, year])

  const valueOptions =
    periodType === 'mensal' ? MONTHS : periodType === 'bimestral' ? BIMESTERS : SEMESTERS
  const periodLabel =
    periodType === 'anual'
      ? `Ano ${year}`
      : `${valueOptions.find((o) => o.value === periodValue)?.label}/${year}`

  const renderAnalitico = (items: any[], isReceita: boolean) => {
    if (viewType !== 'analitico' || items.length === 0) return null
    return items.map((item) => (
      <TableRow key={item.id} className="bg-slate-50/30 hover:bg-slate-50/50">
        <TableCell
          className={cn(
            'pl-12 py-2 text-sm',
            isReceita ? 'text-emerald-700/80' : 'text-rose-600/80',
          )}
        >
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40"></div>
            {item.id} - {item.name}
          </div>
        </TableCell>
        <TableCell
          className={cn(
            'text-right text-sm font-medium py-2',
            isReceita ? 'text-emerald-700/80' : 'text-rose-600/80',
          )}
        >
          {isReceita ? '' : '- '}R${' '}
          {item.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </TableCell>
      </TableRow>
    ))
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#024756] flex items-center gap-2">
            <FileBarChart className="w-6 h-6" /> DRE & Faturamento
          </h1>
          <p className="text-muted-foreground">
            Demonstrativo de Resultados com análise de faturamento por meio de pagamento (PDV).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-[#fdfdfd] p-1.5 rounded-lg border border-[#e6e6e6]">
          <Filter className="w-4 h-4 text-muted-foreground ml-2" />
          <Select value={periodType} onValueChange={handleTypeChange}>
            <SelectTrigger className="w-[120px] border-none shadow-none focus:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {periodType !== 'anual' && (
            <>
              <div className="w-px h-6 bg-[#e6e6e6] mx-1"></div>
              <Select value={periodValue} onValueChange={setPeriodValue}>
                <SelectTrigger className="w-[150px] border-none shadow-none focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {valueOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}

          <div className="w-px h-6 bg-[#e6e6e6] mx-1"></div>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[90px] border-none shadow-none focus:ring-0">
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

          <div className="w-px h-6 bg-[#e6e6e6] mx-2"></div>
          <div className="flex bg-muted/50 p-1 rounded-md">
            <Button
              variant={viewType === 'sintetico' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewType('sintetico')}
              className={cn(
                'h-7 px-3 text-xs',
                viewType === 'sintetico' && 'bg-background text-foreground shadow-sm',
              )}
            >
              Sintético
            </Button>
            <Button
              variant={viewType === 'analitico' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewType('analitico')}
              className={cn(
                'h-7 px-3 text-xs',
                viewType === 'analitico' && 'bg-background text-foreground shadow-sm',
              )}
            >
              Analítico
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <Card className="border-[#e6e6e6] bg-emerald-50/50">
          <CardHeader className="py-3">
            <CardTitle className="text-xs text-emerald-800 flex items-center gap-2">
              <Banknote className="w-4 h-4" /> Vendas em Dinheiro
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-emerald-700">
              R$ {dre.vendasDinheiro.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="border-[#e6e6e6] bg-teal-50/50">
          <CardHeader className="py-3">
            <CardTitle className="text-xs text-teal-800 flex items-center gap-2">
              <QrCode className="w-4 h-4" /> Vendas via PIX
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-teal-700">
              R$ {dre.vendasPix.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="border-[#e6e6e6] bg-blue-50/50">
          <CardHeader className="py-3">
            <CardTitle className="text-xs text-blue-800 flex items-center gap-2">
              <CreditCard className="w-4 h-4" /> Vendas no Cartão
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-blue-700">
              R$ {dre.vendasCartao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card className="border-[#e6e6e6] bg-slate-50">
          <CardHeader className="py-3">
            <CardTitle className="text-xs text-slate-600 flex items-center gap-2">
              Outras Faturamentos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-slate-700">
              R$ {dre.outrasVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#e6e6e6] shadow-sm max-w-5xl">
        <CardHeader className="bg-[#fdfdfd] border-b border-[#e6e6e6]">
          <CardTitle className="text-lg font-semibold text-[#024756]">
            Estrutura de Resultados - {periodLabel}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableBody>
              <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                <TableCell className="font-semibold text-emerald-700 py-4">
                  (+) Receita Bruta Total (Vendas PDV + Serviços)
                </TableCell>
                <TableCell className="text-right font-bold text-emerald-700">
                  R$ {dre.vendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
              {renderAnalitico(dre.analitico.vendas, true)}

              <TableRow className="hover:bg-transparent">
                <TableCell className="font-medium text-rose-600 pl-8">
                  (-) Custos Variáveis (Impostos, Comissões, Fretes)
                </TableCell>
                <TableCell className="text-right font-medium text-rose-600">
                  - R$ {dre.custosVariaveis.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
              {renderAnalitico(dre.analitico.custos, false)}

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
              {renderAnalitico(dre.analitico.despesas, false)}

              <TableRow className="bg-[#024756] hover:bg-[#024756] text-white">
                <TableCell className="font-bold text-base py-5">
                  (=) Lucro Líquido do Exercício
                </TableCell>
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
