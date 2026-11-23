import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { AuthProvider } from '@/hooks/use-auth'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Layout from './components/Layout'
import Index from './pages/Index'
import ContasPagar from './pages/financeiro/ContasPagar'
import ContasReceber from './pages/financeiro/ContasReceber'
import FluxoCaixa from './pages/financeiro/FluxoCaixa'
import DRE from './pages/financeiro/DRE'
import ContasFinanceiras from './pages/financeiro/ContasFinanceiras'
import ConciliacaoBancaria from './pages/financeiro/ConciliacaoBancaria'
import ExtratoMovimentacoes from './pages/financeiro/ExtratoMovimentacoes'
import Comissoes from './pages/financeiro/Comissoes'
import CategoriasFinanceiras from './pages/financeiro/Categorias'
import EmitirNFe from './pages/notas/EmitirNFe'
import EmitirNFSe from './pages/notas/EmitirNFSe'
import HistoricoNotas from './pages/notas/HistoricoNotas'
import ConfiguracoesFiscais from './pages/notas/ConfiguracoesFiscais'
import Clientes from './pages/cadastros/Clientes'
import Fornecedores from './pages/cadastros/Fornecedores'
import Produtos from './pages/cadastros/Produtos'
import Estoque from './pages/estoque/Estoque'
import PDV from './pages/pdv/PDV'
import Movimentacao from './pages/pdv/Movimentacao'
import Vendedores from './pages/pdv/Vendedores'
import VendasVendedor from './pages/pdv/VendasVendedor'
import NotasFiscaisPDV from './pages/pdv/NotasFiscais'
import CurvaABC from './pages/relatorios/CurvaABC'
import ImportarXML from './pages/compras/ImportarXML'
import VendasServicos from './pages/servicos/VendasServicos'
import MinhaEmpresa from './pages/configuracoes/MinhaEmpresa'
import NotFound from './pages/NotFound'
import {
  OrcamentosPage,
  ContratosPage,
  OrdensServicoPage,
  ConsultaSerasaPage,
} from './pages/coming-soon'

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Index />} />
            <Route path="/financeiro/pagar" element={<ContasPagar />} />
            <Route path="/financeiro/receber" element={<ContasReceber />} />
            <Route path="/financeiro/fluxo" element={<FluxoCaixa />} />
            <Route path="/financeiro/dre" element={<DRE />} />
            <Route path="/financeiro/contas" element={<ContasFinanceiras />} />
            <Route path="/financeiro/conciliacao" element={<ConciliacaoBancaria />} />
            <Route path="/financeiro/extrato" element={<ExtratoMovimentacoes />} />
            <Route path="/financeiro/comissoes" element={<Comissoes />} />
            <Route path="/financeiro/categorias" element={<CategoriasFinanceiras />} />
            <Route path="/notas/nfe" element={<EmitirNFe />} />
            <Route path="/notas/nfse" element={<EmitirNFSe />} />
            <Route path="/notas/historico" element={<HistoricoNotas />} />
            <Route path="/notas/configuracoes" element={<ConfiguracoesFiscais />} />
            <Route path="/configuracoes/minha-empresa" element={<MinhaEmpresa />} />
            <Route path="/cadastros/clientes" element={<Clientes />} />
            <Route path="/cadastros/fornecedores" element={<Fornecedores />} />
            <Route path="/cadastros/produtos" element={<Produtos />} />
            <Route path="/estoque" element={<Estoque />} />
            <Route path="/pdv" element={<PDV />} />
            <Route path="/pdv/movimentacao" element={<Movimentacao />} />
            <Route path="/pdv/vendedores" element={<Vendedores />} />
            <Route path="/pdv/vendas-vendedor" element={<VendasVendedor />} />
            <Route path="/pdv/notas-fiscais" element={<NotasFiscaisPDV />} />
            <Route path="/relatorios/curva-abc" element={<CurvaABC />} />
            <Route path="/compras/importar-xml" element={<ImportarXML />} />
            <Route path="/servicos/vendas" element={<VendasServicos />} />
            <Route path="/servicos/orcamentos" element={<OrcamentosPage />} />
            <Route path="/servicos/contratos" element={<ContratosPage />} />
            <Route path="/servicos/ordens-de-servico" element={<OrdensServicoPage />} />
            <Route path="/servicos/consulta-serasa" element={<ConsultaSerasaPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </BrowserRouter>
  </AuthProvider>
)

export default App
