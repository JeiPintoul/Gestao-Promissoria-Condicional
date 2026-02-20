/**
 * Página de Listagem de Clientes
 */

"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { ClientesList } from "@/components/clientes/clientes-list"

export default function ClientesPage() {
  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
            <ClientesList />
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
