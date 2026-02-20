"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Undo2, History } from "lucide-react"
import type { Pagamento } from "@/types/pagamento"
import { apiClient } from "@/lib/api-client"
import { formatarDataHora } from "@/lib/format-utils"
import { useAuth } from "@/contexts/auth-context"

interface HistoricoPagamentosProps {
  parcelaId: string
  onEstornoSuccess?: () => void
}

const TIPO_LABELS = {
  DINHEIRO: "Dinheiro",
  PIX: "PIX",
  CARTAO_CREDITO: "Cartão de Crédito",
  CARTAO_DEBITO: "Cartão de Débito",
  ESTORNO: "Estorno",
}

const TIPO_VARIANTS = {
  DINHEIRO: "default" as const,
  PIX: "secondary" as const,
  CARTAO_CREDITO: "outline" as const,
  CARTAO_DEBITO: "outline" as const,
  ESTORNO: "destructive" as const,
}

export function HistoricoPagamentos({ parcelaId, onEstornoSuccess }: HistoricoPagamentosProps) {
  const { user } = useAuth()
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [estornandoId, setEstornandoId] = useState<string | null>(null)

  const carregarPagamentos = async () => {
    setIsLoading(true)
    setError("")

    try {
      const response = await apiClient.listarPagamentosPorParcela(parcelaId)

      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setPagamentos(response.data)
      }
    } catch (error) {
      setError("Erro ao carregar histórico de pagamentos")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarPagamentos()
  }, [parcelaId])

  const handleEstorno = async (pagamentoId: string) => {
    if (!confirm("Tem certeza que deseja estornar este pagamento?")) return

    setEstornandoId(pagamentoId)

    try {
      const response = await apiClient.estornarPagamento(pagamentoId, {
        usuarioId: user?.id || "",
      })

      if (response.error) {
        setError(response.error)
      } else {
        await carregarPagamentos()
        onEstornoSuccess?.()
      }
    } catch (error) {
      setError("Erro ao estornar pagamento")
    } finally {
      setEstornandoId(null)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value)
  }

  // Usa formatarDataHora centralizada do format-utils
  const formatDateTime = formatarDataHora

  const calcularTotalPago = () => {
    return pagamentos.filter((p) => p.tipo !== "ESTORNO").reduce((total, pagamento) => total + pagamento.valor, 0)
  }

  const calcularTotalEstornado = () => {
    return pagamentos.filter((p) => p.tipo === "ESTORNO").reduce((total, pagamento) => total + pagamento.valor, 0)
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="h-5 w-5" />
          <CardTitle>Histórico de Pagamentos</CardTitle>
        </div>
        <CardDescription>{pagamentos.length} transações encontradas</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {pagamentos.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum pagamento registrado para esta parcela</p>
          </div>
        ) : (
          <>
            {/* Resumo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm font-medium text-green-800">Total Pago</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(calcularTotalPago())}</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <p className="text-sm font-medium text-red-800">Total Estornado</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(calcularTotalEstornado())}</p>
              </div>
            </div>

            {/* Tabela de Transações */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Observações</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagamentos.map((pagamento) => (
                    <TableRow key={pagamento.id}>
                      <TableCell>{formatDateTime(pagamento.dataPagamento)}</TableCell>
                      <TableCell>
                        <Badge variant={TIPO_VARIANTS[pagamento.tipo]}>{TIPO_LABELS[pagamento.tipo]}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className={pagamento.tipo === "ESTORNO" ? "text-red-600" : "text-green-600"}>
                          {pagamento.tipo === "ESTORNO" ? "-" : "+"}
                          {formatCurrency(pagamento.valor)}
                        </span>
                      </TableCell>
                      <TableCell>{pagamento.nomeUsuario}</TableCell>
                      <TableCell>
                        {pagamento.observacoes && (
                          <span className="text-sm text-muted-foreground">{pagamento.observacoes}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {pagamento.tipo !== "ESTORNO" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEstorno(pagamento.id)}
                            disabled={estornandoId === pagamento.id}
                          >
                            {estornandoId === pagamento.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Undo2 className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
