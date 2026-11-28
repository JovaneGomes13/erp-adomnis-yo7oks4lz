import { Outlet } from 'react-router-dom'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from './AppSidebar'
import { AppHeader } from './AppHeader'

export default function Layout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-muted/30">
        <AppHeader />
        {/* py-3/lg:py-4 (classe global .page-container): vão mínimo entre o
            cabeçalho e o conteúdo — vale para TODAS as telas do sistema. */}
        <main className="page-container page-transition motion-reduce:motion-reduce:animate-none">
          <Outlet />
        </main>
        <footer className="py-6 px-8 mt-auto border-t bg-background/50 text-center text-sm text-muted-foreground">
          <p>
            Status do Sistema: <span className="text-emerald-500 font-medium">Online</span> |
            Período Fiscal: Março 2026
          </p>
        </footer>
      </SidebarInset>
    </SidebarProvider>
  )
}
