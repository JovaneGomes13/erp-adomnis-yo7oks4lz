import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Wallet,
  ArrowDownToLine,
  ArrowUpToLine,
  LineChart,
  FileText,
  Receipt,
  FolderTree,
  History,
  Users,
  Box,
  ArrowLeftRight,
  UserCheck,
  ReceiptText,
  Package,
  FileBarChart,
  Landmark,
  Percent,
  BarChart3,
  Truck,
  Settings,
  Store,
  ShoppingCart,
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'

export function AppSidebar() {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <Sidebar variant="sidebar" className="border-r-0">
      <SidebarHeader className="p-4 flex flex-row items-center gap-3">
        <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-white/10 text-white">
          <Wallet className="size-4" />
        </div>
        <div className="grid flex-1 text-left text-sm leading-tight">
          <span className="truncate font-semibold text-sidebar-foreground">ERP Financeiro</span>
          <span className="truncate text-xs text-sidebar-foreground/70">Pro Edition</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">Visão Geral</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/')}>
                  <Link to="/">
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">
            Frente de Caixa
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/pdv')}>
                  <Link to="/pdv">
                    <Store />
                    <span>Terminal PDV</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/pdv/movimentacao')}>
                  <Link to="/pdv/movimentacao">
                    <ArrowLeftRight />
                    <span>Movimentação</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/pdv/vendas-vendedor')}>
                  <Link to="/pdv/vendas-vendedor">
                    <UserCheck />
                    <span>Vendas por vendedor</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/pdv/notas-fiscais')}>
                  <Link to="/pdv/notas-fiscais">
                    <ReceiptText />
                    <span>Notas fiscais</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">Financeiro</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/contas')}>
                  <Link to="/financeiro/contas">
                    <Landmark />
                    <span>Contas Financeiras</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/conciliacao')}>
                  <Link to="/financeiro/conciliacao">
                    <ArrowLeftRight />
                    <span>Conciliação Bancária</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/extrato')}>
                  <Link to="/financeiro/extrato">
                    <FileText />
                    <span>Extrato de movimentações</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/pagar')}>
                  <Link to="/financeiro/pagar">
                    <ArrowDownToLine className="text-rose-400" />
                    <span>Contas a Pagar</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/receber')}>
                  <Link to="/financeiro/receber">
                    <ArrowUpToLine className="text-emerald-400" />
                    <span>Contas a Receber</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/categorias')}>
                  <Link to="/financeiro/categorias">
                    <FolderTree />
                    <span>Plano de Contas</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/fluxo')}>
                  <Link to="/financeiro/fluxo">
                    <LineChart />
                    <span>Fluxo de Caixa</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/dre')}>
                  <Link to="/financeiro/dre">
                    <FileBarChart />
                    <span>DRE</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">
            Fiscal & Faturamento
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/notas/nfe')}>
                  <Link to="/notas/nfe">
                    <FileText />
                    <span>Emitir NFe (Produtos)</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/notas/nfse')}>
                  <Link to="/notas/nfse">
                    <Receipt />
                    <span>Emitir NFSe (Serviços)</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/notas/historico')}>
                  <Link to="/notas/historico">
                    <History />
                    <span>Gestão de Notas</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/notas/configuracoes')}>
                  <Link to="/notas/configuracoes">
                    <Settings />
                    <span>Configurações Fiscais</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">Relatórios</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/financeiro/comissoes')}>
                  <Link to="/financeiro/comissoes">
                    <Percent />
                    <span>Comissões</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/relatorios/curva-abc')}>
                  <Link to="/relatorios/curva-abc">
                    <BarChart3 />
                    <span>Curva ABC</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">
            Compras & Importação
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/compras/importar-xml')}>
                  <Link to="/compras/importar-xml">
                    <ShoppingCart />
                    <span>Importar NFe (XML)</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">
            Cadastros e Estoque
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/cadastros/clientes')}>
                  <Link to="/cadastros/clientes">
                    <Users />
                    <span>Clientes</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/cadastros/fornecedores')}>
                  <Link to="/cadastros/fornecedores">
                    <Truck />
                    <span>Fornecedores</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/cadastros/produtos')}>
                  <Link to="/cadastros/produtos">
                    <Box />
                    <span>Produtos</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isActive('/estoque')}>
                  <Link to="/estoque">
                    <Package />
                    <span>Estoque e Kardex</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
