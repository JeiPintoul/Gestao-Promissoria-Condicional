"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { DollarSign, Plus } from "lucide-react"
import { useState, useEffect } from "react"
import { apiClient } from "@/lib/api-client"
import { ListaPagamentos } from "@/components/pagamentos/lista-pagamentos"
import { DistribuirPagamentoForm } from "@/components/pagamentos/distribuir-pagamento-form"
import { PagamentosFiltros } from "@/components/pagamentos/pagamentos-filtros"
import { PagamentoResponseDTO, BuscarPagamentosParams } from "@/types/pagamento"
import { SortToggle } from "@/components/ui/sort-toggle"

export default function PagamentosPage() {
  const [pagamentos, setPagamentos] = useState<PagamentoResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")

  useEffect(() => {
    loadPagamentos()
  }, [sortDirection])

  const loadPagamentos = async (filtros?: BuscarPagamentosParams) => {
    setIsLoading(true)
    try {
      const page = filtros?.page ?? 0
      const size = filtros?.size ?? 20
      
      // Montar parâmetros da URL
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
        sort: `dataPagamento,${sortDirection}`
      })
      
      // Adicionar propriedades de filtragem
      if (filtros) {
        if (filtros.nomeCliente) params.append("nomeCliente", filtros.nomeCliente)
        if (filtros.tipo && filtros.tipo !== "TODOS") params.append("tipo", filtros.tipo)
        if (filtros.status) params.append("status", filtros.status)
        if (filtros.valorMinimo) params.append("valorMinimo", filtros.valorMinimo.toString())
        if (filtros.valorMaximo) params.append("valorMaximo", filtros.valorMaximo.toString())
        
        if (filtros.dataPagamentoDe) {
          params.append("dataPagamentoDe", new Date(filtros.dataPagamentoDe).toISOString())
        }
        if (filtros.dataPagamentoAte) {
          params.append("dataPagamentoAte", new Date(filtros.dataPagamentoAte).toISOString())
        }
      }
      
      // Chamar API com os filtros
      const response = await apiClient.listarPagamentos(params)
      
      if (response.success && response.data) {
        setPagamentos(response.data.content)
      }
    } catch (error) {
      console.error("Erro ao carregar pagamentos:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Pagamentos</h1>
                  <p className="text-muted-foreground">Gerencie pagamentos e recebimentos</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Registrar Pagamento
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Registrar Novo Pagamento</DialogTitle>
                      <DialogDescription>
                        Registre um novo pagamento e distribua automaticamente entre as parcelas
                      </DialogDescription>
                    </DialogHeader>
                    <DistribuirPagamentoForm
                      clienteId=""
                      nomeCliente=""
                      onSuccess={() => {
                        setIsDialogOpen(false)
                        loadPagamentos()
                      }}
                      onCancel={() => setIsDialogOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
              </div>

              {/* Lista de Pagamentos */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Histórico de Pagamentos</CardTitle>
                      <CardDescription>Lista de todos os pagamentos registrados no sistema</CardDescription>
                    </div>
                    <SortToggle
                      currentSort={sortDirection}
                      onToggle={() => setSortDirection(prev => prev === "asc" ? "desc" : "asc")}
                      label="Data"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Filtros */}
                  <Card className="mb-6">
                    <CardContent>
                      <PagamentosFiltros onFilter={loadPagamentos} />
                    </CardContent>
                  </Card>
                  
                  {/* Lista */}
                  {isLoading ? (
                    <div className="text-center py-8">
                      <DollarSign className="h-16 w-16 mx-auto mb-4 opacity-50 animate-spin" />
                      <p>Carregando pagamentos...</p>
                    </div>
                  ) : (
                    <ListaPagamentos pagamentos={pagamentos} />
                  )}
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
