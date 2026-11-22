import { useState } from 'react'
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
  Box,
  Package,
  ReceiptText,
  Settings,
  FolderTree,
  UserCheck,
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

type NavItem = {
  label: string
  to?: string
  icon: LucideIcon
}

const servicosItems: NavItem[] = [
  { label: 'Orçamentos', to: '/servicos/orcamentos', icon: FileText },
  { label: 'Vendas de serviços', to: '/servicos/vendas', icon: Store },
  { label: 'Contratos', to: '/servicos/contratos', icon: FileSignature },
  { label: 'Ordens de serviço', to: '/servicos/ordens-de-servico', icon: ClipboardList },
  { label: 'Parcelas a receber', to: '/financeiro/receber', icon: ArrowUpToLine },
  { label: 'Notas fiscais de serviço', to: '/notas/nfse', icon: Receipt },
  { label: 'Consulta Serasa', to: '/servicos/consulta-serasa', icon: Search },
]

const financeiroItems: NavItem[] = [
  { label: 'Contas a Pagar', to: '/financeiro/pagar', icon: ArrowDownToLine },
  { label: 'Contas a Receber', to: '/financeiro/receber', icon: ArrowUpToLine },
  { label: 'Contas Financeiras', to: '/financeiro/contas', icon: Landmark },
  { label: 'Conciliação Bancária', to: '/financeiro/conciliacao', icon: ArrowLeftRight },
  { label: 'Extrato de movimentações', to: '/financeiro/extrato', icon: FileText },
  { label: 'Fluxo de Caixa', to: '/financeiro/fluxo', icon: LineChart },
  { label: 'DRE', to: '/financeiro/dre', icon: FileBarChart },
]

const fiscalPdvItems: NavItem[] = [
  { label: 'Terminal PDV', to: '/pdv', icon: Store },
  { label: 'Notas fiscais (PDV)', to: '/pdv/notas-fiscais', icon: ReceiptText },
  { label: 'Movimentação de caixa', to: '/pdv/movimentacao', icon: ArrowLeftRight },
  { label: 'Vendas por vendedor', to: '/pdv/vendas-vendedor', icon: UserCheck },
  { label: 'Vendedores', to: '/pdv/vendedores', icon: UserCheck },
  { label: 'Emitir NFe (Produtos)', to: '/notas/nfe', icon: FileCheck2 },
  { label: 'Gestão de Notas', to: '/notas/historico', icon: History },
]

const cadastrosItems: NavItem[] = [
  { label: 'Clientes', to: '/cadastros/clientes', icon: Users },
  { label: 'Produtos', to: '/cadastros/produtos', icon: Box },
  { label: 'Produtos e Serviços (import. XML)', to: '/compras/importar-xml', icon: ShoppingCart },
  { label: 'Fornecedores', to: '/cadastros/fornecedores', icon: Truck },
  { label: 'Estoque e Kardex', to: '/estoque', icon: Package },
]

const configuracoesItems: NavItem[] = [
  { label: 'Configurações Fiscais', to: '/notas/configuracoes', icon: FileCheck2 },
  { label: 'Configurador do emissor NFS-e', to: '/notas/nfse', icon: Receipt },
  { label: 'Plano de Contas', to: '/financeiro/categorias', icon: FolderTree },
  { label: 'Contas Financeiras', to: '/financeiro/contas', icon: Landmark },
  { label: 'Comissões', to: '/financeiro/comissoes', icon: Percent },
  { label: 'Curva ABC', to: '/relatorios/curva-abc', icon: BarChart3 },
]

const collapsibleGroups: { title: string; items: NavItem[]; defaultOpen?: boolean }[] = [
  { title: 'Financeiro', items: financeiroItems, defaultOpen: true },
  { title: 'Frente de Caixa & Fiscal', items: fiscalPdvItems },
  { title: 'CADASTROS', items: cadastrosItems },
  { title: 'CONFIGURAÇÕES', items: configuracoesItems },
]

function NavItemLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive = item.to !== undefined && pathname === item.to

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive}>
        <Link to={item.to ?? '#'}>
          <item.icon />
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function CollapsibleNavGroup({
  title,
  items,
  pathname,
  defaultOpen = false,
}: {
  title: string
  items: NavItem[]
  pathname: string
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  const hasActive = items.some((i) => i.to !== undefined && pathname === i.to)

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <SidebarMenuItem className="list-none">
        <CollapsibleTrigger asChild>
          <button
            className={cn(
              'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/60 transition-colors hover:text-sidebar-foreground',
              hasActive && 'text-sidebar-foreground',
            )}
          >
            <span>{title}</span>
            <ChevronDown
              className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')}
            />
          </button>
        </CollapsibleTrigger>
      </SidebarMenuItem>
      <CollapsibleContent>
        <SidebarMenu className="gap-0.5 pl-3">
          {items.map((item) => (
            <NavItemLink key={item.label} item={item} pathname={pathname} />
          ))}
        </SidebarMenu>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function AppSidebar() {
  const location = useLocation()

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
        <SidebarMenu className="p-2">
          <SidebarMenuItem className="list-none">
            <SidebarMenuButton asChild isActive={location.pathname === '/'}>
              <Link to="/">
                <LayoutDashboard />
                <span>Dashboard</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem className="list-none pt-1">
            <div className="flex items-center gap-2 px-2 py-1.5">
              <span className="text-sm font-semibold text-sidebar-foreground">Serviços</span>
            </div>
          </SidebarMenuItem>

          {servicosItems.map((item) => (
            <NavItemLink key={item.label} item={item} pathname={location.pathname} />
          ))}
        </SidebarMenu>

        <div className="mx-2 my-1 border-t border-sidebar-border" />

        <SidebarMenu className="gap-1 p-2 pt-0">
          {collapsibleGroups.map((group) => (
            <CollapsibleNavGroup
              key={group.title}
              title={group.title}
              items={group.items}
              pathname={location.pathname}
              defaultOpen={group.defaultOpen}
            />
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  )
}
