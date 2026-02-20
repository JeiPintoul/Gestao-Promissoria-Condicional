"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Eye, Package } from "lucide-react"
import { 
  type CondicionalResponseDTO,
  type ItemResponseDTO,
  StatusCondicional,
  StatusItem,
  CondicionalUtils
} from "@/types/condicional"
import { apiClient } from "@/lib/api-client"
import { CondicionalForm } from "../condicionais/condicional-form"
import { useRouter } from "next/navigation"
import { SortToggle } from "../ui/sort-toggle"

interface ClienteCondicionaisProps {
  clienteId: string
}

// Define a função para obter a variante do status do item
const getItemStatusVariant = (status: StatusItem): "secondary" | "outline" | "default" => {
  switch (status) {
    case StatusItem.COM_CLIENTE:
      return "secondary"
    case StatusItem.DEVOLVIDO:
      return "outline"
    case StatusItem.VENDIDO:
      return "default"
    default:
      return "secondary"
  }
}

export function ClienteCondicionais({ clienteId }: Readonly<ClienteCondicionaisProps>) {
  const [condicionais, setCondicionais] = useState<CondicionalResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<Partial<import("@/types/condicional").CondicionalFilters>>({})
  const [filteredCondicionais, setFilteredCondicionais] = useState<CondicionalResponseDTO[] | null>(null)
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const router = useRouter()

  const carregarCondicionais = async () => {
    setIsLoading(true)
    setError("")

    try {
      const response = await apiClient.listarCondicionaisPorCliente(clienteId)

      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setCondicionais(response.data)
      }
    } catch (err) {
      console.error("Erro ao carregar condicionais:", err)
      setError("Erro ao carregar condicionais do cliente")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarCondicionais()
  }, [clienteId])

  const handleFilterChange = (field: string, value: any) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const aplicarFiltros = () => {
    if (!condicionais) return
    const resultado = condicionais.filter((c) => {
      if (filters.status && filters.status !== "TODOS" && c.status !== filters.status) return false
      if (filters.dataLimiteAte && new Date(c.dataLimiteDevolucao) > new Date(filters.dataLimiteAte)) return false
      return true
    })
    setFilteredCondicionais(resultado)
  }

  const limparFiltros = () => {
    setFilters({})
    setFilteredCondicionais(null)
  }

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
  }

  const sortCondicionais = (lista: CondicionalResponseDTO[]) => {
    return [...lista].sort((a, b) => {
      const dateA = new Date(a.dataRetirada).getTime()
      const dateB = new Date(b.dataRetirada).getTime()
      return sortOrder === "asc" ? dateA - dateB : dateB - dateA
    })
  }

  const handleFormSuccess = () => {
    setShowForm(false)
    carregarCondicionais()
  }

  const handleFormCancel = () => {
    setShowForm(false)
  }

  const formatCurrency = (value: number | string) => {
    const numericValue = typeof value === 'string' ? parseFloat(value) : value
    return CondicionalUtils.formatarValor(numericValue)
  }

  const formatDate = (dateString: string) => {
    return CondicionalUtils.formatarData(dateString)
  }

  const isVencimentoProximo = (dataLimite: string) => {
    const diasRestantes = CondicionalUtils.calcularDiasRestantes(dataLimite)
    return diasRestantes <= 3 && diasRestantes >= 0
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )
    }

    if (condicionais.length === 0) {
      return (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma condicional encontrada</p>
            <Button className="mt-4" onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar primeira condicional
            </Button>
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="space-y-4">
        {sortCondicionais(condicionais).map((condicional) => (
          <Card key={condicional.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">
                    Condicional #{condicional.id.slice(-8)}
                    <Badge variant={CondicionalUtils.getStatusVariant(condicional.status)} className="ml-2">
                      {CondicionalUtils.statusToString(condicional.status)}
                    </Badge>
                    {isVencimentoProximo(condicional.dataLimiteDevolucao) && condicional.status === StatusCondicional.ABERTA && (
                      <Badge variant="outline" className="ml-2">
                        Vence em breve
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    Retirada em {formatDate(condicional.dataRetirada)} • Limite:{" "}
                    {formatDate(condicional.dataLimiteDevolucao)}
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => router.push(`/condicionais/${condicional.id}`)}>
                  <Eye className="h-4 w-4 mr-2" />
                  Ver Detalhes
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm font-medium">Valor Total</p>
                  <p className="text-lg font-semibold">{formatCurrency(condicional.valorTotal)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Total de Itens</p>
                  <p className="text-lg font-semibold">{condicional.itens.length}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Itens ({condicional.itens.length})</p>
                <div className="flex flex-wrap gap-2">
                  {condicional.itens.map((item: ItemResponseDTO) => (
                    <Badge 
                      key={item.id} 
                      variant={getItemStatusVariant(item.status)}
                      className="text-xs"
                    >
                      {item.descricaoProduto} ({item.quantidade}x) - {formatCurrency(item.valorTotal)}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (showForm) {
    return <CondicionalForm clienteId={clienteId} onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
  }

  const listaExibida = filteredCondicionais ?? condicionais

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Condicionais</h3>
          <p className="text-sm text-muted-foreground">{listaExibida.length} condicionais encontradas</p>
        </div>
        <div className="flex gap-2">
          <SortToggle
            currentSort={sortOrder}
            onToggle={toggleSortOrder}
            label="Data"
          />
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>Filtros</Button>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Condicional
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {showFilters && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-lg">Filtros</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={(filters.status as any) || "TODOS"} onValueChange={(value: any) => handleFilterChange("status", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos os status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos os status</SelectItem>
                    <SelectItem value="ABERTA">Aberta</SelectItem>
                    <SelectItem value="FINALIZADA">Finalizada</SelectItem>
                    <SelectItem value="VENCIDA">Vencida</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Data Limite Até</Label>
                <Input type="date" value={filters.dataLimiteAte || ""} onChange={(e) => handleFilterChange("dataLimiteAte", e.target.value)} />
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <Button variant="outline" onClick={limparFiltros}>Limpar Filtros</Button>
              <Button onClick={aplicarFiltros}>Filtrar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {renderContent()}
    </div>
  )
}
