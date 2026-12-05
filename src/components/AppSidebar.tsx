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
  Box,
  Package,
  ReceiptText,
  FolderTree,
  UserCheck,
  Terminal,
  Building2,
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

type NavGroup = {
  title: string
  items: NavItem[]
  defaultOpen?: boolean
}

const dashboardItem: NavItem = { label: 'Dashboard', to: '/', icon: LayoutDashboard }

const frenteDeCaixaItems: NavItem[] = [
  { label: 'Terminal PDV', to: '/pdv', icon: Terminal },
  { label: 'Notas fiscais (PDV/NFC-e)', to: '/pdv/notas-fiscais', icon: ReceiptText },
  { label: 'Movimentação de caixa', to: '/pdv/movimentacao', icon: ArrowLeftRight },
  { label: 'Vendas por vendedor', to: '/pdv/vendas-vendedor', icon: UserCheck },
  { label: 'Vendedores', to: '/pdv/vendedores', icon: Users },
]

const produtosItems: NavItem[] = [
  { label: 'Produtos e Serviços', to: '/cadastros/produtos', icon: Box },
  { label: 'Importar XML (produtos)', to: '/compras/importar-xml', icon: ShoppingCart },
]

const servicosItems: NavItem[] = [
  { label: 'Vendas de serviços', to: '/servicos/vendas', icon: Store },
  { label: 'Parcelas a receber', to: '/financeiro/receber', icon: ArrowUpToLine },
  { label: 'Notas fiscais de serviço (NFS-e)', to: '/notas/nfse', icon: Receipt },
  { label: 'Clientes', to: '/cadastros/clientes', icon: Users },
  { label: 'Orçamentos', to: '/servicos/orcamentos', icon: FileText },
  { label: 'Contratos', to: '/servicos/contratos', icon: FileSignature },
  { label: 'Ordens de serviço', to: '/servicos/ordens-de-servico', icon: ClipboardList },
  { label: 'Consulta Serasa', to: '/servicos/consulta-serasa', icon: Search },
]

const comprasItems: NavItem[] = [
  { label: 'Importar XML de compras', to: '/compras/importar-xml', icon: ShoppingCart },
  { label: 'Fornecedores', to: '/cadastros/fornecedores', icon: Truck },
]

const financeiroItems: NavItem[] = [
  { label: 'Contas a Pagar', to: '/financeiro/pagar', icon: ArrowDownToLine },
  { label: 'Contas a Receber', to: '/financeiro/receber', icon: ArrowUpToLine },
  { label: 'Contas Financeiras', to: '/financeiro/contas', icon: Landmark },
  { label: 'Conciliação Bancária', to: '/financeiro/conciliacao', icon: ArrowLeftRight },
  { label: 'Extrato de movimentações', to: '/financeiro/extrato', icon: FileText },
  { label: 'Fluxo de Caixa', to: '/financeiro/fluxo', icon: LineChart },
  { label: 'Comissões', to: '/financeiro/comissoes', icon: Percent },
  { label: 'Plano de Contas', to: '/financeiro/categorias', icon: FolderTree },
]

const estoqueItems: NavItem[] = [{ label: 'Estoque e Kardex', to: '/estoque', icon: Package }]

const fiscalItems: NavItem[] = [
  { label: 'Emitir NFe (Produtos)', to: '/notas/nfe', icon: FileCheck2 },
  { label: 'Gestão de Notas', to: '/notas/historico', icon: History },
  { label: 'Configurações Fiscais', to: '/notas/configuracoes', icon: FileCheck2 },
]

const relatoriosItems: NavItem[] = [
  { label: 'Curva ABC', to: '/relatorios/curva-abc', icon: BarChart3 },
  { label: 'DRE', to: '/financeiro/dre', icon: FileBarChart },
]

const configuracoesItems: NavItem[] = [
  { label: 'Minha empresa', to: '/configuracoes/minha-empresa', icon: Building2 },
  { label: 'Emissor NFS-e (prestador)', to: '/notas/nfse', icon: Receipt },
  { label: 'Contas Financeiras', to: '/financeiro/contas', icon: Landmark },
  { label: 'Configurações Fiscais', to: '/notas/configuracoes', icon: FileCheck2 },
]

const collapsibleGroups: NavGroup[] = [
  { title: 'Frente de Caixa', items: frenteDeCaixaItems },
  { title: 'Produtos e Serviços', items: produtosItems },
  { title: 'Serviços', items: servicosItems, defaultOpen: true },
  { title: 'Compras', items: comprasItems },
  { title: 'Financeiro', items: financeiroItems, defaultOpen: true },
  { title: 'Estoque', items: estoqueItems },
  { title: 'Fiscal', items: fiscalItems },
  { title: 'Relatórios', items: relatoriosItems },
  { title: 'Configurações', items: configuracoesItems },
]
// Grupos de rota para o breadcrumb do AppHeader (AppHeader tem seu próprio mapa).
// Checagem de rotas órfãs (fonte: src/App.tsx):
//  /                        Dashboard (item direto)
//  /pdv, /pdv/*             Frente de Caixa
//  /cadastros/produtos      Produtos
//  /cadastros/clientes      Serviços
//  /cadastros/fornecedores  Compras
//  /compras/importar-xml    Produtos + Compras
//  /financeiro/*            Financeiro (+ DRE em Relatórios, /receber também em Serviços)
//  /estoque                 Estoque
//  /notas/*                 Fiscal + NFS-e também em Serviços/Configurações
//  /relatorios/curva-abc    Relatórios
//  /servicos/*              Serviços
export const sidebarGroups = collapsibleGroups

function NavItemLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive = item.to !== undefined && pathname === item.to

  return (
    <SidebarMenuItem className="list-none">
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
  const hasActive = group.items.some((i) => i.to !== undefined && pathname === i.to)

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
          {group.items.map((item) => (
            <NavItemLink key={item.label} item={item} pathname={pathname} />
          ))}
        </SidebarMenu>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function AppSidebar() {
  const location = useLocation()

  // Persiste durante a sessão quais grupos estão abertos/fechados.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    try {
      const stored = sessionStorage.getItem('erp-sidebar-open-groups')
      if (stored) return JSON.parse(stored) as Record<string, boolean>
    } catch {
      // sessionStorage indisponível — cai para o default abaixo
    }
    return Object.fromEntries(collapsibleGroups.map((g) => [g.title, g.defaultOpen ?? false]))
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
          <NavItemLink item={dashboardItem} pathname={location.pathname} />
        </SidebarMenu>

        <div className="mx-2 my-1 border-t border-sidebar-border" />

        <SidebarMenu className="gap-1 p-2 pt-0">
          {collapsibleGroups.map((group) => (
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
