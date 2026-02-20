"use client"

import { useState, useEffect } from "react"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { ClienteForm } from "@/components/clientes/cliente-form"
import { ClienteBreadcrumb } from "@/components/clientes/cliente-breadcrumb"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2 } from "lucide-react"
import { useRouter, useParams } from "next/navigation"
import type { ClienteResponseDTO } from "@/types/cliente"
import { apiClient } from "@/lib/api-client"

export default function EditarClientePage() {
  const params = useParams()
  const clienteId = params?.id as string
  const router = useRouter()
  const [cliente, setCliente] = useState<ClienteResponseDTO | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const carregarCliente = async () => {
      if (!clienteId) {
        setError("ID do cliente não encontrado")
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setError("")

      try {
        const response = await apiClient.buscarClientePorId(clienteId)

        if (response.error) {
          setError(response.error)
        } else if (response.data) {
          setCliente(response.data)
        } else {
          setError("Cliente não encontrado")
        }
      } catch (err) {
        console.error("Erro ao carregar cliente:", err)
        setError("Erro ao carregar dados do cliente")
      } finally {
        setIsLoading(false)
      }
    }

    carregarCliente()
  }, [clienteId])

  const handleSuccess = () => {
    if (cliente) {
      // Navega de volta usando o nome do cliente em vez do ID na URL
      router.replace(`/clientes/${clienteId}`)
    }
  }

  const handleCancel = () => {
    if (cliente) {
      // Navega para a página de detalhes do cliente
      router.push(`/clientes/${clienteId}`)
    } else {
      router.replace('/clientes')
    }
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )
    }

    if (error) {
      return (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )
    }

    if (!cliente) {
      return (
        <Alert>
          <AlertDescription>Cliente não encontrado</AlertDescription>
        </Alert>
      )
    }

    return (
      <ClienteForm
        cliente={cliente}
        onSuccess={handleSuccess}
        onCancel={handleCancel}
      />
    )
  }

  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
            <div className="space-y-6">
              <ClienteBreadcrumb 
                clienteNome={cliente?.nome} 
                acao="Editar" 
              />
              
              <div>
                <h1 className="text-3xl font-bold tracking-tight">
                  {cliente ? `Editar ${cliente.nome}` : 'Editar Cliente'}
                </h1>
                <p className="text-muted-foreground">
                  Atualize as informações do cliente.
                </p>
              </div>

              {renderContent()}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
