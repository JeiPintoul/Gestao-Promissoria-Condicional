/**
 * Componente de Lista de Clientes
 * Exibe tabela com clientes, filtros e paginação
 */

"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Edit, Trash2, Search, Eye } from "lucide-react"
import type { ClienteResponseDTO, ClienteFilters } from "@/types/cliente"
import { apiClient } from "@/lib/api-client"
import { formatarData } from "@/lib/format-utils"
import { ClienteForm } from "./cliente-form"
import { useRouter } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatarTelefone } from "@/lib/format-utils"

export function ClientesList() {
  // Estados do componente
  const [clientes, setClientes] = useState<ClienteResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editingCliente, setEditingCliente] = useState<ClienteResponseDTO | undefined>()
  const router = useRouter()

  // Estados de filtros e paginação
  const [filters, setFilters] = useState<ClienteFilters>({})
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10

  /**
   * Carrega a lista de clientes da API
   */
  const carregarClientes = async () => {
    setIsLoading(true)
    setError("")

    try {
      let elegivelParam: boolean | undefined = undefined;
      if (filters.elegivel === 'true') {
        elegivelParam = true;
      } else if (filters.elegivel === 'false') {
        elegivelParam = false;
      }

      const response = await apiClient.listarClientes(
        filters.nome,
        filters.cpf,
        filters.telefone,
        elegivelParam,
        currentPage,
        pageSize,
      )

      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setClientes(response.data.content)
        setTotalPages(response.data.totalPages)
        setTotalElements(response.data.totalElements)
      }
    } catch (error) {
      setError("Erro ao carregar clientes")
    } finally {
      setIsLoading(false)
    }
  }

  // Recarrega quando filtros ou página mudam
  useEffect(() => {
    carregarClientes()
  }, [filters, currentPage])

  /**
   * Atualiza filtros de busca
   */
  const handleFilterChange = (field: keyof ClienteFilters, value: string) => {
    const newValue = value === "todos" ? undefined : value;
    setFilters((prev) => ({ ...prev, [field]: newValue || undefined }))
    setCurrentPage(0) // Volta para primeira página
  }

  /**
   * Deleta cliente após confirmação
   */
  const handleDelete = async (id: string, nome: string) => {
    if (!confirm(`Tem certeza que deseja deletar o cliente "${nome}"?`)) return

    try {
      const response = await apiClient.deletarCliente(id)
      if (response.error) {
        setError(response.error)
      } else {
        carregarClientes()
      }
    } catch (error) {
      setError("Erro ao deletar cliente")
    }
  }

  /**
   * Callbacks do formulário
   */
  const handleFormSuccess = () => {
    setShowForm(false)
    setEditingCliente(undefined)
    carregarClientes()
  }

  const handleFormCancel = () => {
    setShowForm(false)
    setEditingCliente(undefined)
  }

  /**
   * Formatadores
   */
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value)
  }

  // Usa formatarData centralizada do format-utils
  const formatDate = formatarData

  // Se está mostrando formulário, renderiza apenas ele
  if (showForm) {
    return <ClienteForm cliente={editingCliente} onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Gestão de Clientes</CardTitle>
            <CardDescription>Gerencie os clientes do sistema ({totalElements} clientes)</CardDescription>
          </div>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Cliente
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filtros de Busca */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Input
            placeholder="Filtrar por nome..."
            value={filters.nome || ""}
            onChange={(e) => handleFilterChange("nome", e.target.value)}
          />
          <Input
            placeholder="Filtrar por CPF..."
            value={filters.cpf || ""}
            onChange={(e) => handleFilterChange("cpf", e.target.value)}
          />
          <Input
            placeholder="Filtrar por telefone..."
            value={filters.telefone || ""}
            onChange={(e) => handleFilterChange("telefone", e.target.value)}
          />
          <Select
            value={filters.elegivel || "todos"}
            onValueChange={(value) => handleFilterChange("elegivel", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filtrar por status..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Status</SelectItem>
              <SelectItem value="false">Bloqueados</SelectItem>
              <SelectItem value="true">Não Bloqueados</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            onClick={() => {
              setFilters({})
              setCurrentPage(0)
            }}
            className="w-full"
          >
            <Search className="h-4 w-4 mr-2" />
            Limpar Filtros
          </Button>
        </div>

        {/* Mensagem de Erro */}
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Loading ou Tabela */}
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
                    <TableHead>Nome</TableHead>
                    <TableHead>CPF</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Limite de Crédito</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Criado em</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clientes.map((cliente) => (
                    <TableRow key={cliente.id}>
                      <TableCell className="font-medium">
                        <div>
                          <div>{cliente.nome}</div>
                          {cliente.apelido && <div className="text-sm text-muted-foreground">({cliente.apelido})</div>}
                        </div>
                      </TableCell>
                      <TableCell>{cliente.cpf}</TableCell>
                      <TableCell>{formatarTelefone(cliente.telefone)}</TableCell>
                      <TableCell>{formatCurrency(cliente.limiteDeCredito)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant={!cliente.elegivel ? "destructive" : "default"}>
                            {!cliente.elegivel ? "Bloqueado" : "Não Bloqueado"}
                          </Badge>
                          {cliente.permiteCobrancaAutomatica && (
                            <Badge variant="outline" className="text-xs">
                              Cobrança Auto
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(cliente.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => router.push(`/clientes/${cliente.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingCliente(cliente)
                              setShowForm(true)
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDelete(cliente.id, cliente.nome)}>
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
                  Página {currentPage + 1} de {totalPages} • {totalElements} clientes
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
