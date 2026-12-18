import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Wallet,
  FileText,
  Store,
  FileSignature,
  ClipboardList,
  ArrowUpToLine,
  Receipt,
  Search,
  LayoutDashboard,
  Landmark,
  ArrowLeftRight,
  ArrowDownToLine,
  LineChart,
  FileBarChart,
  Percent,
  BarChart3,
  ShoppingCart,
  FileCheck2,
  History,
  ChevronDown,
  Users,
  Truck,
  Wrench,
  Package,
  ReceiptText,
  FolderTree,
  UserCheck,
  Terminal,
  Vault,
  Building2,
  Calculator,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/use-auth'
import { companyProfileOf } from '@/services/mei'

type NavItem = {
  label: string
  to?: string
  icon: LucideIcon
  children?: NavItem[]
}

type NavGroup = {
  title: string
  items: NavItem[]
  defaultOpen?: boolean
}

const dashboardItem: NavItem = { label: 'Dashboard', to: '/', icon: LayoutDashboard }

// PDV fora dos grupos: uso diário + vitrine do sistema para prospects —
// com os SUBGRUPOS originais de volta (notas, caixa, vendedores, vendas).
const pdvItem: NavItem = {
  label: 'Frente de Loja',
  to: '/pdv',
  icon: Terminal,
  children: [
    { label: 'Caixas', to: '/cadastros/caixas', icon: Vault },
    { label: 'Notas Fiscais (PDV)', to: '/pdv/notas-fiscais', icon: ReceiptText },
    { label: 'Fechamento de Caixa', to: '/pdv/fechamento', icon: Calculator },
    { label: 'Relatório por Pagamento', to: '/pdv/relatorios-pagamento', icon: CalendarDays },
    { label: 'Movimentação de Caixa', to: '/pdv/movimentacao', icon: ArrowDownToLine },
    { label: 'Vendedores', to: '/pdv/vendedores', icon: UserCheck },
    { label: 'Vendas por Vendedor', to: '/pdv/vendas-vendedor', icon: ShoppingCart },
  ],
}

const cadastrosItems: NavItem[] = [
  { label: 'Clientes', to: '/cadastros/clientes', icon: Users },
  { label: 'Fornecedores', to: '/cadastros/fornecedores', icon: Truck },
  { label: 'Produtos', to: '/cadastros/produtos', icon: Package },
  { label: 'Serviços', to: '/cadastros/servicos', icon: Wrench },
  { label: 'Transportadoras', to: '/cadastros/transportadoras', icon: ArrowLeftRight },
]

const operacaoItems: NavItem[] = [
  // Reposicionamento pedido pelo usuário: vendas por tipo com seus subgrupos.
  // PDV continua FORA daqui (item exclusivo no topo do menu).
  {
    label: 'Vendas de Produtos',
    to: '/vendas-produtos/orcamentos',
    icon: Store,
    children: [
      // Subgrupos estilo Conta Azul: Orçamentos primeiro, depois Vendas por
      // Vendedor e Estoque — antes dos demais links do grupo.
      { label: 'Orçamentos', to: '/vendas-produtos/orcamentos', icon: ClipboardList },
      { label: 'Vendas por Vendedor', to: '/pdv/vendas-vendedor', icon: ShoppingCart },
      { label: 'Estoque', to: '/estoque', icon: Package },
      { label: 'Vendas de produtos', to: '/vendas-produtos/vendas', icon: ShoppingCart },
      { label: 'Notas fiscais de produtos (NFe)', to: '/vendas-produtos/nfe', icon: FileText },
      { label: 'Importar XML (Compras)', to: '/compras/importar-xml', icon: FileText },
      { label: 'Curva ABC', to: '/relatorios/curva-abc', icon: BarChart3 },
    ],
  },
  {
    label: 'Vendas de Serviços',
    to: '/servicos/vendas',
    icon: Wrench,
    children: [
      { label: 'Vendas de Serviços', to: '/servicos/vendas', icon: Store },
      { label: 'Notas Fiscais de Serviços', to: '/servicos/notas-fiscais', icon: ReceiptText },
      { label: 'Orçamentos', to: '/servicos/orcamentos', icon: ClipboardList },
      { label: 'Contratos', to: '/servicos/contratos', icon: FileSignature },
      { label: 'Ordens de Serviço', to: '/servicos/ordens-de-servico', icon: ClipboardList },
    ],
  },
  // Estrutura original de Financeiro e Bancos restaurada (submenus).
  {
    label: 'Financeiro',
    to: '/financeiro/receber',
    icon: ArrowUpToLine,
    children: [
      { label: 'Contas a Receber', to: '/financeiro/receber', icon: ArrowUpToLine },
      { label: 'Contas a Pagar', to: '/financeiro/pagar', icon: Receipt },
      { label: 'Fluxo de Caixa', to: '/financeiro/fluxo', icon: LineChart },
      { label: 'DRE', to: '/financeiro/dre', icon: FileBarChart },
      { label: 'Comissões', to: '/financeiro/comissoes', icon: Percent },
      { label: 'Extrato de Movimentações', to: '/financeiro/extrato', icon: History },
      { label: 'Plano de Contas', to: '/financeiro/categorias', icon: FolderTree },
    ],
  },
  {
    label: 'Bancos',
    to: '/financeiro/contas',
    icon: Landmark,
    children: [
      { label: 'Contas Financeiras', to: '/financeiro/contas', icon: Landmark },
      { label: 'Conciliação Bancária', to: '/financeiro/conciliacao', icon: ArrowLeftRight },
    ],
  },
]

const configuracoesItems: NavItem[] = [
  { label: 'Minha empresa', to: '/configuracoes/minha-empresa', icon: Building2 },
  { label: 'Plano de Contas', to: '/financeiro/categorias', icon: FolderTree },
  { label: 'Emissor NFS-e (prestador)', to: '/notas/nfse', icon: Receipt },
  { label: 'Configurações Fiscais', to: '/notas/configuracoes', icon: FileCheck2 },
]

const collapsibleGroups: NavGroup[] = [
  { title: 'Cadastros', items: cadastrosItems, defaultOpen: true },
  { title: 'Operação', items: operacaoItems, defaultOpen: true },
  { title: 'Configurações', items: configuracoesItems },
]

export const sidebarGroups = collapsibleGroups

/**
 * MODO MEI — regra de visibilidade por perfil da empresa. NÃO muda nada para
 * empresas 'completa' (incluindo a S2 Contabilidade): elas continuam com o
 * menu de hoje. Para profile='mei' o menu é enxuto por decisão do usuário:
 * Dashboard + PDV/Vendas/Estoque + Financeiro básico. NFS-e, Serviços,
 * Conciliação, Bancos avançados e relatórios fiscais ficam OCULTOS.
 * O PDV em si (rotas/internos) não é alterado — só o menu.
 */
const meiPdvChildren: NavItem[] = [
  { label: 'Vendas por Vendedor', to: '/pdv/vendas-vendedor', icon: ShoppingCart },
  { label: 'Estoque', to: '/estoque', icon: Package },
  { label: 'Fechamento de Caixa', to: '/pdv/fechamento', icon: Calculator },
]

const meiCadastros: NavItem[] = [
  { label: 'Clientes', to: '/cadastros/clientes', icon: Users },
  { label: 'Fornecedores', to: '/cadastros/fornecedores', icon: Truck },
  { label: 'Produtos', to: '/cadastros/produtos', icon: Package },
]

const meiOperacao: NavItem[] = [
  {
    label: 'Financeiro',
    to: '/financeiro/receber',
    icon: ArrowUpToLine,
    children: [
      { label: 'Contas a Receber', to: '/financeiro/receber', icon: ArrowUpToLine },
      { label: 'Contas a Pagar', to: '/financeiro/pagar', icon: Receipt },
      // Cadastros básicos pedidos pelo usuário MEI: contas bancárias e plano
      // de contas — MESMAS telas/rotas do ERP completo, sem mudar comportamento.
      { label: 'Contas', to: '/financeiro/contas', icon: Landmark },
      { label: 'Plano de Contas', to: '/financeiro/categorias', icon: FolderTree },
    ],
  },
]

// MODO MEI: "Frente de Loja" enxuto — sem caixas múltiplos, notas de PDV ou
// relatórios avançados. O PDV em si não muda (decisão fixa do usuário).
const meiPdvItem: NavItem = {
  label: 'Frente de Loja',
  to: '/pdv',
  icon: Terminal,
  children: meiPdvChildren,
}

const meiConfiguracoes: NavItem[] = [
  { label: 'Minha empresa', to: '/configuracoes/minha-empresa', icon: Building2 },
]

const meiGroups: NavGroup[] = [
  { title: 'Cadastros', items: meiCadastros, defaultOpen: true },
  { title: 'Operação', items: meiOperacao, defaultOpen: true },
  { title: 'Configurações', items: meiConfiguracoes, defaultOpen: true },
]

function NavItemLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive = item.to !== undefined && pathname === item.to

  return (
    <SidebarMenuItem className="list-none">
      <SidebarMenuButton
        asChild
        isActive={isActive}
        className="data-[active=true]:bg-[#D96B27] data-[active=true]:text-white"
      >
        <Link to={item.to ?? '#'}>
          <item.icon />
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function hasActiveNav(item: NavItem, pathname: string): boolean {
  if (item.to !== undefined && pathname === item.to) return true
  return (item.children ?? []).some((c) => c.to !== undefined && pathname === c.to)
}

/** Item com subgrupos: o rótulo navega (rota própria) e o clique abre o submenu. */
function CollapsibleNavItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = hasActiveNav(item, pathname)
  const [open, setOpen] = useState(active)

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="list-none">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            asChild
            isActive={active}
            className="data-[active=true]:bg-[#D96B27] data-[active=true]:text-white"
          >
            <Link to={item.to ?? '#'}>
              <item.icon />
              <span>{item.label}</span>
              <ChevronDown
                className={cn('ml-auto size-4 shrink-0 transition-transform', open && 'rotate-180')}
              />
            </Link>
          </SidebarMenuButton>
        </CollapsibleTrigger>
      </SidebarMenuItem>
      <CollapsibleContent>
        <SidebarMenu className="gap-0.5 pl-4">
          {(item.children ?? []).map((child) =>
            child.children?.length ? (
              <CollapsibleNavItem key={child.label} item={child} pathname={pathname} />
            ) : (
              <NavItemLink key={child.label} item={child} pathname={pathname} />
            ),
          )}
        </SidebarMenu>
      </CollapsibleContent>
    </Collapsible>
  )
}

function CollapsibleNavGroup({
  group,
  pathname,
  open,
  onToggle,
}: {
  group: NavGroup
  pathname: string
  open: boolean
  onToggle: () => void
}) {
  const hasActive = group.items.some((i) => hasActiveNav(i, pathname))

  return (
    <Collapsible open={open} onOpenChange={onToggle}>
      <SidebarMenuItem className="list-none">
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className={cn(
              'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm font-semibold text-sidebar-foreground/80 transition-colors hover:text-sidebar-foreground',
              hasActive && 'text-sidebar-foreground',
            )}
          >
            <span>{group.title}</span>
            <ChevronDown
              className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')}
            />
          </button>
        </CollapsibleTrigger>
      </SidebarMenuItem>
      <CollapsibleContent>
        <SidebarMenu className="gap-0.5 pl-3">
          {group.items.map((item) =>
            item.children?.length ? (
              <CollapsibleNavItem key={item.label} item={item} pathname={pathname} />
            ) : (
              <NavItemLink key={item.label} item={item} pathname={pathname} />
            ),
          )}
        </SidebarMenu>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function AppSidebar() {
  const location = useLocation()
  const { user, company } = useAuth()
  const isMei = companyProfileOf(company) === 'mei'
  const groups = isMei ? meiGroups : collapsibleGroups

  const pdv = isMei ? meiPdvItem : pdvItem

  // Persiste durante a sessão quais grupos estão abertos/fechados.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    try {
      const stored = sessionStorage.getItem('erp-sidebar-open-groups')
      if (stored) return JSON.parse(stored) as Record<string, boolean>
    } catch {
      // sessionStorage indisponível — cai para o default abaixo
    }
    return Object.fromEntries(groups.map((g) => [g.title, g.defaultOpen ?? false]))
  })

  useEffect(() => {
    try {
      sessionStorage.setItem('erp-sidebar-open-groups', JSON.stringify(openGroups))
    } catch {
      // sem persistência disponível — estado vive só em memória
    }
  }, [openGroups])

  const toggleGroup = useCallback((title: string) => {
    setOpenGroups((prev) => ({ ...prev, [title]: !prev[title] }))
  }, [])

  return (
    <Sidebar variant="sidebar" className="border-r-0">
      <SidebarHeader className="p-4 flex flex-row items-center gap-3">
        <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-[#D96B27] text-white">
          <Wallet className="size-4" />
        </div>
        <div className="grid flex-1 text-left text-sm leading-tight">
          <span className="truncate font-semibold text-sidebar-foreground">ERP Adomnis</span>
          <span className="truncate text-xs text-sidebar-foreground/70">Pro Edition</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu className="p-2">
          <NavItemLink item={dashboardItem} pathname={location.pathname} />
        </SidebarMenu>

        <div className="mx-2 my-1 border-t border-sidebar-border" />

        <SidebarMenu className="p-2 pt-0">
          <CollapsibleNavItem item={pdv} pathname={location.pathname} />
        </SidebarMenu>

        <div className="mx-2 my-1 border-t border-sidebar-border" />

        <SidebarMenu className="gap-1 p-2 pt-0">
          {groups.map((group) => (
            <CollapsibleNavGroup
              key={group.title}
              group={group}
              pathname={location.pathname}
              open={openGroups[group.title] ?? group.defaultOpen ?? false}
              onToggle={() => toggleGroup(group.title)}
            />
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  )
}
