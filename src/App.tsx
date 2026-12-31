import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { Toaster } from '@/components/ui/toaster'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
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
import Servicos from './pages/cadastros/Servicos'
import Estoque from './pages/estoque/Estoque'
import PDV from './pages/pdv/PDV'
import Movimentacao from './pages/pdv/Movimentacao'
import Vendedores from './pages/pdv/Vendedores'
import VendasVendedor from './pages/pdv/VendasVendedor'
import NotasFiscaisPDV from './pages/pdv/NotasFiscais'
import FechamentoCaixa from './pages/pdv/FechamentoCaixa'
import CaixasCadastro from './pages/cadastros/Caixas'
import CurvaABC from './pages/relatorios/CurvaABC'
import ImportarXML from './pages/compras/ImportarXML'
import VendasServicos from './pages/servicos/VendasServicos'
import NotasFiscaisServicos from './pages/notas/NotasFiscaisServicos'
import MinhaEmpresa from './pages/configuracoes/MinhaEmpresa'
import ConvitePage from './pages/Convite'
import NotFound from './pages/NotFound'
import {
  ContratosPage,
  OrdensServicoPage,
  ConsultaSerasaPage,
  TransportadorasPage,
} from './pages/coming-soon'
import Orcamentos from './pages/servicos/Orcamentos'
import ProdutoOrcamentos from './pages/vendas-produtos/ProdutoOrcamentos'
import ProdutoVendas from './pages/vendas-produtos/ProdutoVendas'
import ProdutoNfe from './pages/vendas-produtos/ProdutoNfe'

/**
 * Proteção de rotas: sem sessão válida, REDIRECIONA para /login em vez de
 * renderizar a tela (que derrubaria "/" no ErrorBoundary). Enquanto o
 * AuthProvider valida a sessão (authRefresh), segura a renderização.
 *
 * FASE 1 DO ONBOARDING: usuário logado SEM empresa vinculada cai no
 * assistente /onboarding (fora do Layout padrão). Usuário COM empresa segue
 * o fluxo atual — nada muda para quem já usa o sistema.
 */
function RequireAuth() {
  const { user, loading, companyId } = useAuth()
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
  // Sem usuário no contexto: o AuthProvider já limpou a sessão (inválida,
  // expirada ou inexistente) — vai para /login. NUNCA renderiza a tela.
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  // Defesa em profundidade: usuário presente mas SEM token válido no authStore
  // (sessão morreu no meio do uso, localStorage podre) — limpa e vai ao login
  // em vez de renderizar a rota com credenciais mortas.
  if (!pb.authStore.isValid) {
    pb.authStore.clear()
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  // Sem empresa vinculada: assistente de criação (self-service, sem painel).
  if (!companyId) {
    return <Onboarding />
  }
  return <Outlet />
}

/**
 * /onboarding: renderizada direto pelo guard (sem Layout/menu), apenas
 * quando não há empresa vinculada — usuário COM empresa que digitar a URL
 * cai na home (fluxo atual intacto).
 */
function OnboardingRoute() {
  const { companyId } = useAuth()
  return companyId ? <Navigate to="/" replace /> : <Onboarding />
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
          {/* MODO MEI — página PÚBLICA de aceite do link de convite (fora do
              RequireAuth): o convidado chega sem sessão, geralmente por celular. */}
          <Route path="/convite/:token" element={<ConvitePage />} />
          {/* Demais rotas: protegidas por sessão válida */}
          <Route element={<RequireAuth />}>
            {/* /onboarding: renderizada direto pelo guard (sem Layout/menu),
                apenas quando não há empresa vinculada — usuário COM empresa
                que digitar a URL cai na home (fluxo atual intacto). */}
            <Route path="/onboarding" element={<OnboardingRoute />} />
            {/* A CASINHA TAMBÉM É COBERTA: Layout/AppHeader/AppSidebar ficavam
                FORA da boundary por rota — um erro na renderização do shell
                derrubava a rota inteira (a "/" mostrava o ErrorBoundary com
                nenhuma boundary acima dele). A boundary agora envolve o Layout;
                as boundaries por rota continuam como segunda camada. */}
            <Route
              element={
                <ErrorBoundary>
                  <Layout />
                </ErrorBoundary>
              }
            >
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
                path="/cadastros/servicos"
                element={
                  <ErrorBoundary>
                    <Servicos />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/cadastros/transportadoras"
                element={
                  <ErrorBoundary>
                    <TransportadorasPage />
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
                path="/cadastros/caixas"
                element={
                  <ErrorBoundary>
                    <CaixasCadastro />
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
                path="/pdv/fechamento"
                element={
                  <ErrorBoundary>
                    <FechamentoCaixa initialTab="fechamento" />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/pdv/relatorios-pagamento"
                element={
                  <ErrorBoundary>
                    <FechamentoCaixa initialTab="periodo" />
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
              <Route
                path="/servicos/notas-fiscais"
                element={
                  <ErrorBoundary>
                    <NotasFiscaisServicos />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/servicos/orcamentos"
                element={
                  <ErrorBoundary>
                    <Orcamentos />
                  </ErrorBoundary>
                }
              />
              <Route path="/servicos/contratos" element={<ContratosPage />} />
              <Route path="/servicos/ordens-de-servico" element={<OrdensServicoPage />} />
              <Route path="/servicos/consulta-serasa" element={<ConsultaSerasaPage />} />
              {/* Vendas de Produtos (modelo Conta Azul) — orçamento de PRODUTO
                  é distinto do orçamento de SERVIÇOS acima. PDV intocado. */}
              <Route
                path="/vendas-produtos/orcamentos"
                element={
                  <ErrorBoundary>
                    <ProdutoOrcamentos />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/vendas-produtos/vendas"
                element={
                  <ErrorBoundary>
                    <ProdutoVendas />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/vendas-produtos/nfe"
                element={
                  <ErrorBoundary>
                    <ProdutoNfe />
                  </ErrorBoundary>
                }
              />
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
