"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  LayoutDashboard,
  Users,
  FileText,
  CreditCard,
  DollarSign,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
// NOVO: Importe o hook useAuth para acessar as informações do usuário
import { useAuth } from "@/contexts/auth-context"

const navigationItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, adminOnly: false },
  { name: "Clientes", href: "/clientes", icon: Users, adminOnly: false },
  { name: "Promissórias", href: "/promissorias", icon: FileText, adminOnly: false },
  { name: "Condicionais", href: "/condicionais", icon: CreditCard, adminOnly: false },
  { name: "Pagamentos", href: "/pagamentos", icon: DollarSign, adminOnly: false },
  { name: "Impressão", href: "/relatorios", icon: BarChart3, adminOnly: false },
  // NOVO: Adicionada a propriedade 'adminOnly' para controle de acesso
  { name: "Usuários", href: "/usuarios", icon: Users, adminOnly: true },
  { name: "Configurações", href: "/configuracoes", icon: Settings, adminOnly: false },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  // NOVO: Use o hook para obter a função de verificação de permissão
  const { temPermissaoAdmin } = useAuth()

  // NOVO: Filtra os itens de navegação com base na permissão do usuário
  const accessibleNavigation = navigationItems.filter(item => {
    // Se o item não requer permissão de admin, sempre mostra
    if (!item.adminOnly) {
      return true
    }
    // Se o item requer permissão, só mostra se o usuário for admin
    return temPermissaoAdmin()
  })

  return (
    <div
      className={cn(
        "relative flex flex-col bg-background border-r transition-all duration-300",
        collapsed ? "w-16" : "w-64",
      )}
    >
      {/* Header */}
      <div className="flex h-14 items-center border-b px-4">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            <span className="font-semibold">Sistema de Gestão</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={cn("ml-auto h-8 w-8", collapsed && "mx-auto")}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1">
        <div className="space-y-2 p-2">
          {/* ALTERADO: Mapeia a lista já filtrada */}
          {accessibleNavigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn("w-full justify-start", collapsed && "h-9 w-9 p-0 justify-center")}
                >
                  <item.icon className={cn("h-4 w-4", !collapsed && "mr-2")} />
                  {!collapsed && <span>{item.name}</span>}
                </Button>
              </Link>
            )
          })}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="border-t p-2">
        <div className={cn("text-xs text-muted-foreground", collapsed && "text-center")}>
          {collapsed ? "v1.0" : "Sistema de Gestão v1.0"}
        </div>
      </div>
    </div>
  )
}
