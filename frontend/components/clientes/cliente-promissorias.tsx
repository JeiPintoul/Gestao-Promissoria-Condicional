"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Eye, FileText } from "lucide-react"
import type { PromissoriaResponseDTO } from "@/types/promissoria"
import { PromissoriaUtils } from "@/types/promissoria"
import { apiClient } from "@/lib/api-client"
import { formatarData, parseDataLocal } from "@/lib/format-utils"
import { PromissoriaForm } from "../promissorias/promissoria-form"
import { useRouter } from "next/navigation"
import { SortToggle } from "../ui/sort-toggle"

interface ClientePromissoriasProps {
  clienteId: string
}

export function ClientePromissorias({ clienteId }: Readonly<ClientePromissoriasProps>) {
  const [promissorias, setPromissorias] = useState<PromissoriaResponseDTO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<Partial<import("@/types/promissoria").PromissoriaFilters>>({})
  const [filteredPromissorias, setFilteredPromissorias] = useState<PromissoriaResponseDTO[] | null>(null)
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const router = useRouter()

  const carregarPromissorias = async () => {
    setIsLoading(true)
    setError("")

    try {
      const response = await apiClient.listarPromissoriasPorCliente(clienteId)

      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setPromissorias(response.data)
      }
    } catch (error) {
      setError("Erro ao carregar promissórias do cliente")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarPromissorias()
  }, [clienteId])

  const handleFormSuccess = () => {
    setShowForm(false)
    carregarPromissorias()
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

  const handleFilterChange = (field: string, value: any) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const aplicarFiltros = () => {
    if (!promissorias) return
    const resultado = promissorias.filter((p) => {
      // status
      if (filters.status && filters.status !== "TODOS" && p.status !== filters.status) return false
      // dataEmissaoDe - Usa parseDataLocal para evitar problemas de timezone
      if (filters.dataEmissaoDe && parseDataLocal(p.dataEmissao) < parseDataLocal(filters.dataEmissaoDe)) return false
      // dataEmissaoAte
      if (filters.dataEmissaoAte && parseDataLocal(p.dataEmissao) > parseDataLocal(filters.dataEmissaoAte)) return false
      // dataVencimentoAte
      if (filters.dataVencimentoAte && parseDataLocal(p.dataVencimento) > parseDataLocal(filters.dataVencimentoAte)) return false
      // valorMinimo
      if ((filters as any).valorMinimo !== undefined && (filters as any).valorMinimo !== null && (filters as any).valorMinimo !== "" ) {
        if (Number(p.valorTotal) < Number((filters as any).valorMinimo)) return false
      }
      // valorMaximo
      if ((filters as any).valorMaximo !== undefined && (filters as any).valorMaximo !== null && (filters as any).valorMaximo !== "" ) {
        if (Number(p.valorTotal) > Number((filters as any).valorMaximo)) return false
      }
      return true
    })
    setFilteredPromissorias(resultado)
  }

  const limparFiltros = () => {
    setFilters({})
    setFilteredPromissorias(null)
  }

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
  }

  const sortPromissorias = (lista: PromissoriaResponseDTO[]) => {
    return [...lista].sort((a, b) => {
      const dateA = new Date(a.dataEmissao).getTime()
      const dateB = new Date(b.dataEmissao).getTime()
      return sortOrder === "asc" ? dateA - dateB : dateB - dateA
    })
  }

  if (showForm) {
    return <PromissoriaForm clienteId={clienteId} onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
  }

  const listaExibida = sortPromissorias(filteredPromissorias ?? promissorias)

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Promissórias</h3>
          <p className="text-sm text-muted-foreground">{listaExibida.length} promissórias encontradas</p>
        </div>
        <div className="flex gap-2">
          <SortToggle
            currentSort={sortOrder}
            onToggle={toggleSortOrder}
            label="Data"
          />
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            Filtrar
          </Button>
          <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Promissória
        </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : promissorias.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma promissória encontrada</p>
            <Button className="mt-4" onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar primeira promissória
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* filtros locais */}
          {showFilters && (
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-lg">Filtros</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={(filters.status as any) || "TODOS"}
                      onValueChange={(value: any) => handleFilterChange("status", value)}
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
                    <Input type="date" value={filters.dataEmissaoDe || ""} onChange={(e) => handleFilterChange("dataEmissaoDe", e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label>Data de Emissão (Até)</Label>
                    <Input type="date" value={filters.dataEmissaoAte || ""} onChange={(e) => handleFilterChange("dataEmissaoAte", e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label>Vencimento Até</Label>
                    <Input type="date" value={filters.dataVencimentoAte || ""} onChange={(e) => handleFilterChange("dataVencimentoAte", e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label>Valor Mínimo</Label>
                    <MoneyInput value={filters.valorMinimo || 0} onChange={(value) => handleFilterChange("valorMinimo", value.toString())} />
                  </div>

                  <div className="space-y-2">
                    <Label>Valor Máximo</Label>
                    <MoneyInput value={filters.valorMaximo || 0} onChange={(value) => handleFilterChange("valorMaximo", value.toString())} />
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <Button variant="outline" onClick={limparFiltros}>
                    Limpar Filtros
                  </Button>
                  <Button onClick={aplicarFiltros}>
                    Filtrar
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {listaExibida.map((promissoria) => (
            <Card key={promissoria.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">
                      Promissória #{promissoria.sequencial ?? promissoria.id.slice(-8)}
                      <Badge variant={PromissoriaUtils.getStatusVariant(promissoria.status)} className="ml-2">
                        {PromissoriaUtils.statusToString(promissoria.status)}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      Emitida em {formatDate(promissoria.dataEmissao)} • Vence em{" "}
                      {formatDate(promissoria.dataVencimento)}
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => router.push(`/promissorias/${promissoria.id}`)}>
                    <Eye className="h-4 w-4 mr-2" />
                    Ver Detalhes
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm font-medium">Valor Total</p>
                    <p className="text-lg font-semibold">{formatCurrency(promissoria.valorTotal)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Valor Pago</p>
                    <p className="text-lg font-semibold text-green-600">{formatCurrency(promissoria.valorPago)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Saldo Devedor</p>
                    <p className="text-lg font-semibold text-red-600">
                      {formatCurrency(promissoria.valorTotal - promissoria.valorPago)}
                    </p>
                  </div>
                </div>

                {promissoria.observacoes && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-1">Observações</p>
                    <p className="text-sm text-muted-foreground bg-muted p-2 rounded">{promissoria.observacoes}</p>
                  </div>
                )}

                <div className="mt-4">
                  <p className="text-sm font-medium mb-2">Parcelas ({promissoria.parcelas.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {promissoria.parcelas.map((parcela) => (
                      <Badge key={parcela.id} variant={PromissoriaUtils.getStatusVariant(parcela.status)} className="text-xs">
                        #{parcela.numeroDaParcela} - {PromissoriaUtils.formatarValor(parcela.valor)}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
