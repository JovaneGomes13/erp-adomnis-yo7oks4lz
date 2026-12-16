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
import { useLocation, useNavigate, Link } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { reportClientError } from '@/lib/report-client-error'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

// Hierarquia de navegação do menu lateral (grupo → página) para o breadcrumb.
const routeGroups: { prefix: string; group: string; names: Record<string, string> }[] = [
  {
    prefix: '/pdv',
    group: 'Frente de Caixa',
    names: {
      '/pdv': 'Terminal PDV',
      '/cadastros/caixas': 'Caixas',
      '/pdv/movimentacao': 'Movimentação de Caixa',
      '/pdv/vendas-vendedor': 'Vendas por Vendedor',
      '/pdv/vendedores': 'Vendedores',
      '/pdv/notas-fiscais': 'Notas Fiscais (PDV/NFC-e)',
    },
  },
  {
    prefix: '/servicos',
    group: 'Serviços',
    names: {
      '/servicos/vendas': 'Vendas de serviços',
      '/servicos/orcamentos': 'Orçamentos',
      '/servicos/contratos': 'Contratos',
      '/servicos/ordens-de-servico': 'Ordens de serviço',
      '/servicos/consulta-serasa': 'Consulta Serasa',
    },
  },
  {
    prefix: '/financeiro',
    group: 'Financeiro',
    names: {
      '/financeiro/pagar': 'Contas a Pagar',
      '/financeiro/receber': 'Contas a Receber',
      '/financeiro/fluxo': 'Fluxo de Caixa',
      '/financeiro/dre': 'DRE',
      '/financeiro/contas': 'Contas Financeiras',
      '/financeiro/conciliacao': 'Conciliação Bancária',
      '/financeiro/extrato': 'Extrato de movimentações',
      '/financeiro/comissoes': 'Comissões',
      '/financeiro/categorias': 'Plano de Contas',
    },
  },
  {
    prefix: '/notas',
    group: 'Fiscal',
    names: {
      '/notas/nfe': 'Emitir NFe',
      '/notas/nfse': 'Emissor NFS-e',
      '/notas/historico': 'Histórico de Notas',
      '/notas/configuracoes': 'Configurações Fiscais',
    },
  },
  {
    prefix: '/configuracoes',
    group: 'Configurações',
    names: {
      '/configuracoes/minha-empresa': 'Minha empresa',
    },
  },
  {
    prefix: '/cadastros',
    group: 'Cadastros',
    names: {
      '/cadastros/clientes': 'Clientes',
      '/cadastros/produtos': 'Produtos',
      '/cadastros/servicos': 'Serviços',
      '/cadastros/transportadoras': 'Transportadoras',
      '/cadastros/fornecedores': 'Fornecedores',
    },
  },
  {
    prefix: '/relatorios',
    group: 'Relatórios',
    names: {
      '/relatorios/curva-abc': 'Curva ABC',
    },
  },
  {
    prefix: '/compras',
    group: 'Compras',
    names: {
      '/compras/importar-xml': 'Importar XML',
    },
  },
  {
    prefix: '/estoque',
    group: 'Estoque e Kardex',
    names: {
      '/estoque': 'Estoque e Kardex',
    },
  },
]

function resolveRoute(pathname: string): { group: string; name: string } | null {
  if (pathname === '/') return null
  for (const rg of routeGroups) {
    const name = rg.names[pathname]
    if (name) return { group: rg.group, name }
  }
  return null
}

/**
 * Cabeçalho global (compartilhado por TODAS as rotas): envolto em boundary
 * própria — um erro aqui apagava o chrome do app inteiro (todas as rotas caíam
 * juntas, inclusive a rota inicial). Com a boundary, o conteúdo da rota segue
 * renderizando mesmo se o header falhar.
 */
export function AppHeader() {
  return (
    <HeaderErrorShield>
      <HeaderContent />
    </HeaderErrorShield>
  )
}

/** Fallback mínimo do header: mantém a barra (h-16) e o menu lateral usável. */
function HeaderErrorShield({ children }: { children: ReactNode }) {
  return (
    <HeaderBoundary
      fallback={
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-[#e6e6e6] bg-background px-4 shadow-sm md:px-6">
          <SidebarTrigger className="shrink-0" />
        </header>
      }
    >
      {children}
    </HeaderBoundary>
  )
}

/** Boundary de classe minúscula, sem dependências da tela. */
import { Component, ErrorInfo, ReactNode } from 'react'

class HeaderBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AppHeader] erro no cabeçalho global:', error, info.componentStack)
    // Fire-and-forget: chega aos logs do servidor com prefixo CLIENT_ERROR
    reportClientError(error, info.componentStack)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function HeaderContent() {
  const location = useLocation()
  const navigate = useNavigate()
  const resolved = resolveRoute(location.pathname)

  const pageTitle = resolved?.name ?? (location.pathname === '/' ? 'Dashboard' : 'Página')
  const groupName = resolved?.group

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-[#e6e6e6] bg-background px-4 shadow-sm md:px-6">
      <SidebarTrigger className="shrink-0" />

      <div className="flex flex-1 items-center gap-4 md:gap-8">
        <Breadcrumb className="hidden md:flex">
          <BreadcrumbList>
            {groupName && (
              <>
                <BreadcrumbItem>{groupName}</BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold text-lg text-[#024756]">
                {pageTitle}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="ml-auto flex items-center space-x-4">
          <form className="hidden lg:block relative" role="search">
            <Search
              className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder="Buscar em todo sistema..."
              aria-label="Buscar em todo sistema"
              className="w-full bg-background pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] rounded-full border-[#e6e6e6] focus-visible:ring-[#024756]"
            />
          </form>

          <Button
            variant="ghost"
            size="icon"
            className="relative text-[#024756]"
            aria-label="Notificações"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background"></span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className="rounded-full bg-[#e6e6e6]/50 text-[#024756] hover:bg-[#e6e6e6]"
              >
                <User className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only">Abrir menu do usuário</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/configuracoes/minha-empresa">Minha empresa</Link>
              </DropdownMenuItem>
              <DropdownMenuItem>Suporte</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-rose-500 focus-visible:text-rose-500"
                onSelect={(e) => {
                  e.preventDefault()
                  try {
                    pb.authStore.clear()
                  } finally {
                    navigate('/login', { replace: true })
                  }
                }}
              >
                Sair do sistema
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
