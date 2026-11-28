import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import Login from './pages/Login'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Layout from './components/Layout'
import { ErrorBoundary } from './components/ErrorBoundary'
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

/**
 * Proteção de rotas: sem sessão válida, REDIRECIONA para /login em vez de
 * renderizar a tela (que derrubaria "/" no ErrorBoundary). Enquanto o
 * AuthProvider valida a sessão (authRefresh), segura a renderização.
 */
function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background">
        <div
          className="h-8 w-8 rounded-full border-2 border-[#024756] border-t-transparent animate-spin"
          role="status"
          aria-label="Carregando"
        />
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Routes>
          {/* Rota pública de login */}
          <Route path="/login" element={<Login />} />
          {/* Demais rotas: protegidas por sessão válida */}
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route
                path="/"
                element={
                  <ErrorBoundary>
                    <Index />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/pagar"
                element={
                  <ErrorBoundary>
                    <ContasPagar />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/receber"
                element={
                  <ErrorBoundary>
                    <ContasReceber />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/fluxo"
                element={
                  <ErrorBoundary>
                    <FluxoCaixa />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/dre"
                element={
                  <ErrorBoundary>
                    <DRE />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/contas"
                element={
                  <ErrorBoundary>
                    <ContasFinanceiras />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/conciliacao"
                element={
                  <ErrorBoundary>
                    <ConciliacaoBancaria />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/extrato"
                element={
                  <ErrorBoundary>
                    <ExtratoMovimentacoes />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/comissoes"
                element={
                  <ErrorBoundary>
                    <Comissoes />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/financeiro/categorias"
                element={
                  <ErrorBoundary>
                    <CategoriasFinanceiras />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/notas/nfe"
                element={
                  <ErrorBoundary>
                    <EmitirNFe />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/notas/nfse"
                element={
                  <ErrorBoundary>
                    <EmitirNFSe />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/notas/historico"
                element={
                  <ErrorBoundary>
                    <HistoricoNotas />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/notas/configuracoes"
                element={
                  <ErrorBoundary>
                    <ConfiguracoesFiscais />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/configuracoes/minha-empresa"
                element={
                  <ErrorBoundary>
                    <MinhaEmpresa />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/cadastros/clientes"
                element={
                  <ErrorBoundary>
                    <Clientes />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/cadastros/fornecedores"
                element={
                  <ErrorBoundary>
                    <Fornecedores />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/cadastros/produtos"
                element={
                  <ErrorBoundary>
                    <Produtos />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/estoque"
                element={
                  <ErrorBoundary>
                    <Estoque />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/pdv"
                element={
                  <ErrorBoundary>
                    <PDV />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/pdv/movimentacao"
                element={
                  <ErrorBoundary>
                    <Movimentacao />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/pdv/vendedores"
                element={
                  <ErrorBoundary>
                    <Vendedores />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/pdv/vendas-vendedor"
                element={
                  <ErrorBoundary>
                    <VendasVendedor />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/pdv/notas-fiscais"
                element={
                  <ErrorBoundary>
                    <NotasFiscaisPDV />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/relatorios/curva-abc"
                element={
                  <ErrorBoundary>
                    <CurvaABC />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/compras/importar-xml"
                element={
                  <ErrorBoundary>
                    <ImportarXML />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/servicos/vendas"
                element={
                  <ErrorBoundary>
                    <VendasServicos />
                  </ErrorBoundary>
                }
              />
              <Route path="/servicos/orcamentos" element={<OrcamentosPage />} />
              <Route path="/servicos/contratos" element={<ContratosPage />} />
              <Route path="/servicos/ordens-de-servico" element={<OrdensServicoPage />} />
              <Route path="/servicos/consulta-serasa" element={<ConsultaSerasaPage />} />
            </Route>
          </Route>
          {/* Rota catch-all fora da área protegida */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </BrowserRouter>
  </AuthProvider>
)

export default App
