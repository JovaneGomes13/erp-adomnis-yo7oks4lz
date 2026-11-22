import { Bell, Search, User } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SidebarTrigger } from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLocation } from 'react-router-dom'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb'

const routeNames: Record<string, string> = {
  '/': 'Dashboard',
  '/financeiro/pagar': 'Contas a Pagar',
  '/financeiro/receber': 'Contas a Receber',
  '/financeiro/fluxo': 'Fluxo de Caixa',
  '/financeiro/dre': 'DRE',
  '/notas/nfe': 'Emitir NFe',
  '/notas/nfse': 'Emitir NFSe',
  '/notas/historico': 'Histórico de Notas',
  '/cadastros/clientes': 'Clientes',
  '/cadastros/produtos': 'Produtos',
  '/pdv': 'Frente de Caixa (PDV)',
  '/pdv/movimentacao': 'Movimentação de Caixa',
  '/pdv/vendas-vendedor': 'Vendas por Vendedor',
  '/pdv/notas-fiscais': 'Notas Fiscais (PDV)',
  '/servicos/vendas': 'Vendas de serviços',
  '/servicos/orcamentos': 'Orçamentos',
  '/servicos/contratos': 'Contratos',
  '/servicos/ordens-de-servico': 'Ordens de serviço',
  '/servicos/consulta-serasa': 'Consulta Serasa',
}

export function AppHeader() {
  const location = useLocation()
  const currentPathName = routeNames[location.pathname] || 'Página'

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-[#e6e6e6] bg-background px-4 shadow-sm md:px-6">
      <SidebarTrigger className="shrink-0" />

      <div className="flex flex-1 items-center gap-4 md:gap-8">
        <Breadcrumb className="hidden md:flex">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold text-lg text-[#024756]">
                {currentPathName}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="ml-auto flex items-center space-x-4">
          <form className="hidden lg:block relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar em todo sistema..."
              className="w-full bg-background pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] rounded-full border-[#e6e6e6] focus-visible:ring-[#024756]"
            />
          </form>

          <Button variant="ghost" size="icon" className="relative text-[#024756]">
            <Bell className="h-5 w-5" />
            <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background"></span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className="rounded-full bg-[#e6e6e6]/50 text-[#024756] hover:bg-[#e6e6e6]"
              >
                <User className="h-5 w-5" />
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Configurações</DropdownMenuItem>
              <DropdownMenuItem>Suporte</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-rose-500">Sair do sistema</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
