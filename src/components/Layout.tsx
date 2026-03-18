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
        <main className="flex-1 p-6 lg:p-8 w-full max-w-[1600px] mx-auto page-transition">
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
