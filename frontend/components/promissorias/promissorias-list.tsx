"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Edit, Trash2, Search, Eye, Filter } from "lucide-react"
import type { BuscaPromissoriaResponseDTO, PromissoriaFilters, StatusPromissoria } from "@/types/promissoria"
import { apiClient } from "@/lib/api-client"
import { formatarData } from "@/lib/format-utils"
import { PromissoriaForm } from "./promissoria-form"
import { useRouter } from "next/navigation"
import { Label } from "@/components/ui/label"
import { SortToggle } from "@/components/ui/sort-toggle"

const STATUS_LABELS = {
  PENDENTE: "Pendente",
  PAGA: "Paga",
  ATRASADA: "Atrasada",
  PAGA_COM_ATRASO: "Paga com Atraso",
}

const STATUS_VARIANTS = {
  PENDENTE: "secondary" as const,
  PAGA: "default" as const,
  ATRASADA: "destructive" as const,
  PAGA_COM_ATRASO: "outline" as const,
}

export function PromissoriasList() {
  const [promissorias, setPromissorias] = useState<BuscaPromissoriaResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const router = useRouter()

  // Filtros e paginação
  const [filters, setFilters] = useState<PromissoriaFilters>({})

  const handleClienteClick = (clienteId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    router.push(`/clientes/${clienteId}`)
  }
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10

  const carregarPromissorias = async () => {
    setIsLoading(true)
    setError("")

    try {
      const response = await apiClient.listarTodasPromissorias(
        filters, 
        currentPage, 
        pageSize,
        `dataVencimento,${sortDirection}`
      )

      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setPromissorias(response.data.content)
        setTotalPages(response.data.totalPages)
        setTotalElements(response.data.totalElements)
      }
    } catch (error) {
      setError("Erro ao carregar promissórias")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarPromissorias()
  }, [filters, currentPage, sortDirection])

  const handleFilterChange = (field: keyof PromissoriaFilters, value: string | number | StatusPromissoria | "TODOS" | undefined) => {
    if (field === "status" && value === "TODOS") {
      setFilters((prev) => ({ ...prev, [field]: undefined }))
    } else {
      setFilters((prev) => ({ ...prev, [field]: value }))
    }
    setCurrentPage(0)
  }

  const handleDelete = async (id: string, nomeCliente: string) => {
    if (!confirm(`Tem certeza que deseja deletar a promissória do cliente "${nomeCliente}"?`)) return

    try {
      const response = await apiClient.deletarPromissoria(id)
      if (response.error) {
        setError(response.error)
      } else {
        carregarPromissorias()
      }
    } catch (error) {
      setError("Erro ao deletar promissória")
    }
  }

  const handleFormSuccess = () => {
    setShowForm(false)
    carregarPromissorias()
  }

  const handleFormCancel = () => {
    setShowForm(false)
  }

  const formatCurrency = (value: number | bigint | string) => {
    const numericValue = typeof value === 'string' ? Number(value) : value
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number(numericValue))
  }

  // Usa formatarData centralizada do format-utils
  const formatDate = formatarData

  const clearFilters = () => {
    setFilters({})
    setCurrentPage(0)
  }

  if (showForm) {
    return <PromissoriaForm onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Gestão de Promissórias</CardTitle>
            <CardDescription>Gerencie as promissórias do sistema ({totalElements} promissórias)</CardDescription>
          </div>
          <div className="flex gap-2">
            <SortToggle
              currentSort={sortDirection}
              onToggle={() => setSortDirection(prev => prev === "asc" ? "desc" : "asc")}
              label="Vencimento"
            />
            <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="h-4 w-4 mr-2" />
              Filtros
            </Button>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Promissória
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filtros Avançados */}
        {showFilters && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Filtros</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={filters.status || "TODOS"}
                    onValueChange={(value: StatusPromissoria | "TODOS") => 
                      handleFilterChange("status", value === "TODOS" ? undefined : value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Todos os status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODOS">Todos os status</SelectItem>
                      <SelectItem value="PENDENTE">Pendente</SelectItem>
                      <SelectItem value="PAGA">Paga</SelectItem>
                      <SelectItem value="ATRASADA">Atrasada</SelectItem>
                      <SelectItem value="PAGA_COM_ATRASO">Paga com Atraso</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Data de Emissão (De)</Label>
                  <Input
                    type="date"
                    value={filters.dataEmissaoDe || ""}
                    onChange={(e) => handleFilterChange("dataEmissaoDe", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Data de Emissão (Até)</Label>
                  <Input
                    type="date"
                    value={filters.dataEmissaoAte || ""}
                    onChange={(e) => handleFilterChange("dataEmissaoAte", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Vencimento Até</Label>
                  <Input
                    type="date"
                    value={filters.dataVencimentoAte || ""}
                    onChange={(e) => handleFilterChange("dataVencimentoAte", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Valor Mínimo</Label>
                  <MoneyInput
                    value={filters.valorMinimo || 0}
                    onChange={(value) => handleFilterChange("valorMinimo", value || undefined)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Valor Máximo</Label>
                  <MoneyInput
                    value={filters.valorMaximo || 0}
                    onChange={(value) => handleFilterChange("valorMaximo", value || undefined)}
                  />
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button variant="outline" onClick={clearFilters}>
                  <Search className="h-4 w-4 mr-2" />
                  Limpar Filtros
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Valor Total</TableHead>
                    <TableHead>Valor Pago</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {promissorias.map((promissoria) => (
                    <TableRow key={promissoria.id}>
                      <TableCell>
                        <Button 
                          variant="link" 
                          className="p-0 h-auto font-medium hover:no-underline"
                          onClick={(e) => handleClienteClick(promissoria.clienteId, e)}
                        >
                          {promissoria.nomeCliente}
                        </Button>
                      </TableCell>
                      <TableCell>{formatCurrency(promissoria.valorTotal)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{formatCurrency(promissoria.valorPago)}</span>
                          <span className="text-xs text-muted-foreground">
                            {((promissoria.valorPago / promissoria.valorTotal) * 100).toFixed(1)}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(promissoria.dataVencimento)}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANTS[promissoria.status]}>{STATUS_LABELS[promissoria.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/promissorias/${promissoria.id}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/promissorias/${promissoria.id}/editar`)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(promissoria.id, promissoria.nomeCliente)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
                  Página {currentPage + 1} de {totalPages} • {totalElements} promissórias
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
          </>
        )}
      </CardContent>
    </Card>
  )
}
