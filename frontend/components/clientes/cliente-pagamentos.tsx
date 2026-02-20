"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, DollarSign, History } from "lucide-react"
import type { PagamentoResponseDTO, TipoPagamento } from "@/types/pagamento"
import { apiClient } from "@/lib/api-client"
import { formatarDataHora } from "@/lib/format-utils"
import { DistribuirPagamentoForm } from "../pagamentos/distribuir-pagamento-form"

interface ClientePagamentosProps {
  clienteId: string
  nomeCliente: string
}

const TIPO_LABELS: Record<TipoPagamento, string> = {
  DINHEIRO: "Dinheiro",
  PIX: "PIX",
  CARTAO_CREDITO: "Cartão de Crédito",
  CARTAO_DEBITO: "Cartão de Débito",
  ESTORNO: "Estorno",
} as const

const TIPO_VARIANTS: Record<TipoPagamento, "default" | "secondary" | "outline" | "destructive"> = {
  DINHEIRO: "default",
  PIX: "secondary",
  CARTAO_CREDITO: "outline",
  CARTAO_DEBITO: "outline",
  ESTORNO: "destructive",
} as const

export function ClientePagamentos({ clienteId, nomeCliente }: Readonly<ClientePagamentosProps>) {
  const [pagamentos, setPagamentos] = useState<PagamentoResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10

  const carregarPagamentos = async () => {
    setIsLoading(true)
    setError("")

    try {
      const response = await apiClient.listarPagamentosPorCliente(clienteId, currentPage, pageSize)

      if (response.data) {
        setPagamentos(response.data.content)
        setTotalPages(response.data.totalPages)
        setTotalElements(response.data.totalElements)
      }
    } catch (error) {
      setError("Erro ao carregar pagamentos do cliente")
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarPagamentos()
  }, [clienteId, currentPage])

  const handleFormSuccess = () => {
    setShowForm(false)
    carregarPagamentos()
  }

  const handleFormCancel = () => {
    setShowForm(false)
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value)
  }

  // Usa formatarDataHora centralizada do format-utils
  const formatDateTime = formatarDataHora

  const calcularTotais = () => {
    const totalPagamentos = pagamentos
      .filter((p) => p.tipo !== "ESTORNO")
      .reduce((total, pagamento) => total + Number(pagamento.valor), 0)
    
    const totalEstornos = pagamentos
      .filter((p) => p.tipo === "ESTORNO")
      .reduce((total, pagamento) => total + Number(pagamento.valor), 0)

    // Total pago é o total de pagamentos menos os estornos
    return {
      totalPago: totalPagamentos - totalEstornos,
      totalEstornado: totalEstornos
    }
  }

  if (showForm) {
    return (
      <DistribuirPagamentoForm
        clienteId={clienteId}
        nomeCliente={nomeCliente}
        onSuccess={handleFormSuccess}
        onCancel={handleFormCancel}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Histórico de Pagamentos</h3>
          <p className="text-sm text-muted-foreground">{totalElements} transações encontradas</p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Distribuir Pagamento
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )}

      {!isLoading && pagamentos.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <History className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum pagamento encontrado</p>
            <Button className="mt-4" onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Registrar primeiro pagamento
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && pagamentos.length > 0 && (
        <>
          {/* Resumo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Pago</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{formatCurrency(calcularTotais().totalPago)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Estornado</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{formatCurrency(calcularTotais().totalEstornado)}</div>
              </CardContent>
            </Card>
          </div>

          {/* Tabela de Pagamentos */}
          <Card>
            <CardHeader>
              <CardTitle>Transações</CardTitle>
              <CardDescription>Histórico completo de pagamentos e estornos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data/Hora</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Observações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagamentos.map((pagamento) => (
                      <TableRow key={pagamento.id}>
                        <TableCell>{formatDateTime(pagamento.dataPagamento)}</TableCell>
                        <TableCell>
                          <Badge variant={TIPO_VARIANTS[pagamento.tipo]}>
                            {TIPO_LABELS[pagamento.tipo]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className={pagamento.tipo === "ESTORNO" ? "text-red-600" : "text-green-600"}>
                            {pagamento.tipo === "ESTORNO" ? "-" : "+"}
                            {formatCurrency(Number(pagamento.valor))}
                          </span>
                        </TableCell>
                        <TableCell>{pagamento.nomeUsuario}</TableCell>
                        <TableCell>
                          {pagamento.tipo === "ESTORNO" ? "Estorno de pagamento" : (
                            pagamento.observacoes && (
                              <span className="text-sm text-muted-foreground">{pagamento.observacoes}</span>
                            )
                          ) || (
                            "-"
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paginação */}
              {totalPages > 1 && (
                <div className="flex justify-between items-center mt-4">
                  <p className="text-sm text-muted-foreground">
                    Página {currentPage + 1} de {totalPages} • {totalElements} transações
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 0}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages - 1}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
