import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FechamentoDiario } from '@/components/pdv/FechamentoDiario'
import { RelatorioPagamentosPeriodo } from '@/components/pdv/RelatorioPagamentosPeriodo'

/**
 * Fechamento do caixa do PDV. Duas rotas usam esta página:
 * /pdv/fechamento (aba Fechamento do dia) e /pdv/relatorios-pagamento (aba Relatório por período).
 */
export default function FechamentoCaixa({ initialTab }: { initialTab: 'fechamento' | 'periodo' }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#024756]">Fechamento de Caixa</h1>
        <p className="text-muted-foreground">
          Resumo das vendas do PDV por forma de pagamento, para conferência com a maquininha e o
          extrato bancário.
        </p>
      </div>
      <Tabs defaultValue={initialTab}>
        <TabsList>
          <TabsTrigger value="fechamento">Fechamento do dia</TabsTrigger>
          <TabsTrigger value="periodo">Relatório por período</TabsTrigger>
        </TabsList>
        <TabsContent value="fechamento" className="mt-6">
          <FechamentoDiario />
        </TabsContent>
        <TabsContent value="periodo" className="mt-6">
          <RelatorioPagamentosPeriodo />
        </TabsContent>
      </Tabs>
    </div>
  )
}
