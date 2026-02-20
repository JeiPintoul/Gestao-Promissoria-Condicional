"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, ArrowLeft, Edit, MapPin, Phone, CreditCard, Calendar } from "lucide-react"
import { ClienteElegibilidadeToggle } from "./cliente-elegibilidade-toggle"
import type { ClienteResponseDTO } from "@/types/cliente"
import { apiClient } from "@/lib/api-client"
import { formatarDataHora } from "@/lib/format-utils"
import { useRouter } from "next/navigation"
import { ClientePromissorias } from "./cliente-promissorias"
import { ClienteCondicionais } from "./cliente-condicionais"
import { ClientePagamentos } from "./cliente-pagamentos"

interface ClienteDetalhesProps {
  readonly clienteId: string
}

export function ClienteDetalhes({ clienteId }: ClienteDetalhesProps) {
  const [cliente, setCliente] = useState<ClienteResponseDTO | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [promissoriasAbertas, setPromissoriasAbertas] = useState<Array<{ valorTotal: number }>>([])
  const router = useRouter()

  const carregarDados = async (clienteId: string) => {
    setIsLoading(true)
    setError("")

    try {
      const clienteResponse = await apiClient.buscarClientePorId(clienteId)
      if (clienteResponse.error) {
        setError(clienteResponse.error)
        return
      }
      if (!clienteResponse.data) {
        setError("Cliente não encontrado")
        return
      }
      setCliente(clienteResponse.data)

      const promissoriasResponse = await apiClient.listarPromissoriasPorCliente(clienteId)
      if (promissoriasResponse.data) {
        // Filtra apenas promissórias pendentes ou atrasadas
        const promissoriasAbertas = promissoriasResponse.data.filter(
          p => p.status === "PENDENTE" || p.status === "ATRASADA"
        )
        setPromissoriasAbertas(promissoriasAbertas)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Erro ao carregar dados do cliente"
      setError(errorMessage)
      console.error("Erro ao carregar dados:", err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (clienteId) {
      carregarDados(clienteId)
    }
  }, [clienteId])

  const getValorEmAberto = () => {
    return promissoriasAbertas.reduce((acc, p) => {
      // Considera apenas o valor que ainda não foi pago 
      return acc + (p.valorTotal - (p as any).valorPago)
    }, 0)
  }

  const getLimiteDisponivel = () => {
    if (!cliente) return 0
    return cliente.limiteDeCredito - getValorEmAberto()
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value)
  }

  // Usa formatarDataHora do format-utils para formatação de data/hora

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push("/clientes")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{cliente.nome}</h1>
            {cliente.apelido && <p className="text-muted-foreground">({cliente.apelido})</p>}
          </div>
        </div>
        <Button onClick={() => router.push(`/clientes/${cliente.id}/editar`)}>
          <Edit className="h-4 w-4 mr-2" />
          Editar
        </Button>
      </div>

      <Tabs defaultValue="dados" className="w-full">
        <TabsList>
          <TabsTrigger value="dados">Dados</TabsTrigger>
          <TabsTrigger value="promissorias">Promissórias</TabsTrigger>
          <TabsTrigger value="condicionais">Condicionais</TabsTrigger>
          <TabsTrigger value="pagamentos">Pagamentos</TabsTrigger>
        </TabsList>

        <TabsContent value="dados" className="space-y-6">
          {/* Informações Básicas */}
          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Telefone:</span>
                  </div>
                  <p>{cliente.telefone}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">CPF:</span>
                  </div>
                  <p>{cliente.cpf}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Endereço:</span>
                </div>
                <p>{cliente.endereco}</p>
              </div>

              {cliente.localDeTrabalho && (
                <div className="space-y-2">
                  <span className="font-medium">Local de Trabalho:</span>
                  <p>{cliente.localDeTrabalho}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status e Configurações */}
          <Card>
            <CardHeader>
              <CardTitle>Status e Configurações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="font-medium">Status:</span>
                  <div className="flex items-center gap-4">
                    <Badge variant={cliente.elegivel ? "default" : "secondary"}>
                      {cliente.elegivel ? "Elegível" : "Não Elegível"}
                    </Badge>
                    <ClienteElegibilidadeToggle 
                      cliente={cliente} 
                      onToggle={(clienteAtualizado) => setCliente(clienteAtualizado)} 
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="font-medium">Limite de Crédito:</span>
                  <div className="space-y-1">
                    <p className="text-lg font-semibold text-green-600">{formatCurrency(cliente.limiteDeCredito)}</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm ${getLimiteDisponivel() <= 0 ? 'text-red-600 font-semibold' : 'text-muted-foreground'}`}>
                        Disponível: {formatCurrency(getLimiteDisponivel())}
                      </span>
                      {promissoriasAbertas.length > 0 && (
                        <Badge variant="secondary">
                          {promissoriasAbertas.length} promissória{promissoriasAbertas.length > 1 ? 's' : ''} em aberto: {formatCurrency(getValorEmAberto())}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-medium">Cobrança Automática:</span>
                <div>
                  <Badge variant={cliente.permiteCobrancaAutomatica ? "default" : "outline"}>
                    {cliente.permiteCobrancaAutomatica ? "Permitida" : "Não Permitida"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Informações do Sistema */}
          <Card>
            <CardHeader>
              <CardTitle>Informações do Sistema</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Criado em:</span>
                  </div>
                  <p>{formatarDataHora(cliente.createdAt)}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Última atualização:</span>
                  </div>
                  <p>{formatarDataHora(cliente.updatedAt)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="promissorias">
          <ClientePromissorias clienteId={clienteId} />
        </TabsContent>

        <TabsContent value="condicionais">
          <ClienteCondicionais clienteId={clienteId} />
        </TabsContent>

        <TabsContent value="pagamentos">
          <ClientePagamentos clienteId={clienteId} nomeCliente={cliente.nome} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
