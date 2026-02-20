"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Edit, Trash2, Search, Eye, Filter } from "lucide-react"
import { 
  type BuscaCondicionalResponseDTO,
  StatusCondicional
} from "@/types/condicional"
import { apiClient } from "@/lib/api-client"
import { formatarData, parseDataLocal } from "@/lib/format-utils"
import { CondicionalForm } from "./condicional-form"
import { useRouter } from "next/navigation"
import { Label } from "@/components/ui/label"
import { SortToggle } from "@/components/ui/sort-toggle"

const STATUS_LABELS: Record<StatusCondicional, string> = {
  [StatusCondicional.ABERTA]: "Aberta",
  [StatusCondicional.FINALIZADA]: "Finalizada",
  [StatusCondicional.VENCIDA]: "Vencida",
}

const STATUS_VARIANTS: Record<StatusCondicional, "secondary" | "default" | "destructive"> = {
  [StatusCondicional.ABERTA]: "secondary",
  [StatusCondicional.FINALIZADA]: "default",
  [StatusCondicional.VENCIDA]: "destructive",
}

export function CondicionaisList() {
  const [condicionais, setCondicionais] = useState<BuscaCondicionalResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const router = useRouter()

  const handleClienteClick = (clienteId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    router.push(`/clientes/${clienteId}`)
  }

  // Filtros e paginação
  const [status, setStatus] = useState<StatusCondicional | undefined>(undefined)
  const [dataLimiteAte, setDataLimiteAte] = useState<string | undefined>(undefined)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10

  const carregarCondicionais = async () => {
    setIsLoading(true)
    setError("")

    try {
      const response = await apiClient.listarTodasCondicionais(
        status,
        dataLimiteAte,
        currentPage,
        pageSize,
        `dataLimiteDevolucao,${sortDirection}`
      )

      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setCondicionais(response.data.content)
        setTotalPages(response.data.totalPages)
        setTotalElements(response.data.totalElements)
      }
    } catch (err) {
      console.error("Erro ao carregar condicionais:", err)
      setError("Erro ao carregar condicionais")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarCondicionais()
  }, [status, dataLimiteAte, currentPage, sortDirection])

  const handleStatusChange = (value: StatusCondicional | "TODOS") => {
    setStatus(value === "TODOS" ? undefined : value)
    setCurrentPage(0)
  }

  const handleDataLimiteChange = (value: string) => {
    setDataLimiteAte(value || undefined)
    setCurrentPage(0)
  }

  const handleDelete = async (id: string, nomeCliente: string) => {
    if (!confirm(`Tem certeza que deseja deletar a condicional do cliente "${nomeCliente}"?`)) return

    try {
      const response = await apiClient.deletarCondicional(id)
      if (response.error) {
        setError(response.error)
      } else {
        carregarCondicionais()
      }
    } catch (err) {
      console.error("Erro ao deletar condicional:", err)
      setError("Erro ao deletar condicional")
    }
  }

  const handleFormSuccess = () => {
    setShowForm(false)
    carregarCondicionais()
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

  // Usa formatarData centralizada do format-utils
  const formatDate = formatarData

  const clearFilters = () => {
    setStatus(undefined)
    setDataLimiteAte(undefined)
    setCurrentPage(0)
  }

  // Função auxiliar para determinar avisos adicionais sobre o vencimento
  const getVencimentoStatus = (dataLimite: string, statusCondicional: StatusCondicional) => {
    if (statusCondicional !== StatusCondicional.ABERTA) {
      return null; // Só exibe aviso adicional para condicionais ABERTAS
    }
    
    // Usa parseDataLocal para evitar problemas de timezone
    const limite = parseDataLocal(dataLimite);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0); // Zera a hora para comparar apenas a data

    const diffTime = limite.getTime() - hoje.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    // Se está vencida, não mostramos aviso adicional pois o status já será VENCIDA
    if (diffDays <= 3 && diffDays > 0) {
      return { text: "Vence em breve", variant: "outline" };
    }
    return null;
  }

  if (showForm) {
    return <CondicionalForm onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Gestão de Condicionais</CardTitle>
            <CardDescription>Gerencie as condicionais do sistema ({totalElements} condicionais)</CardDescription>
          </div>
          <div className="flex gap-2">
            <SortToggle
              currentSort={sortDirection}
              onToggle={() => setSortDirection(prev => prev === "asc" ? "desc" : "asc")}
              label="Data Limite"
            />
            <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="h-4 w-4 mr-2" />
              Filtros
            </Button>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Condicional
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filtros */}
        {showFilters && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Filtros</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={status || "TODOS"}
                    onValueChange={(value: StatusCondicional | "TODOS") => 
                      handleStatusChange(value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Todos os status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODOS">Todos os status</SelectItem>
                      {Object.values(StatusCondicional).map((statusValue) => (
                        <SelectItem key={statusValue} value={statusValue}>
                          {STATUS_LABELS[statusValue as StatusCondicional]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Data Limite Até</Label>
                  <Input
                    type="date"
                    value={dataLimiteAte || ""}
                    onChange={(e) => handleDataLimiteChange(e.target.value)}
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
                    <TableHead>Data Limite</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {condicionais.map((condicional) => {
                    // ALTERADO: Chamamos a função auxiliar para obter o status de vencimento
                    const vencimento = getVencimentoStatus(condicional.dataLimiteDevolucao, condicional.status);
                    
                    return (
                      <TableRow key={condicional.id}>
                        <TableCell>
                          <Button 
                            variant="link" 
                            className="p-0 h-auto font-medium hover:no-underline"
                            onClick={(e) => handleClienteClick(condicional.clienteId, e)}
                          >
                            {condicional.nomeCliente}
                          </Button>
                        </TableCell>
                        <TableCell>{formatCurrency(condicional.valorTotal)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span>{formatDate(condicional.dataLimiteDevolucao)}</span>
                            {/* ALTERADO: Lógica de renderização agora usa o objeto 'vencimento' */}
                            {vencimento && (
                              <Badge variant={vencimento.variant as any} className="text-xs mt-1 w-fit">
                                {vencimento.text}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANTS[condicional.status]}>{STATUS_LABELS[condicional.status]}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/condicionais/${condicional.id}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {/* ALTERADO: Ação de editar só aparece para condicionais ABERTAS */}
                            {condicional.status === StatusCondicional.ABERTA && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.push(`/condicionais/${condicional.id}/editar`)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(condicional.id, condicional.nomeCliente)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Paginação */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center mt-4">
                <p className="text-sm text-muted-foreground">
                  Página {currentPage + 1} de {totalPages} • {totalElements} condicionais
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
