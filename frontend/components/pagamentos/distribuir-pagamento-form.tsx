"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Zap } from "lucide-react"
import type { DistribuirPagamentoRequestDTO, TipoPagamento } from "@/types/pagamento"
import { apiClient } from "@/lib/api-client"
import { useAuth } from "@/contexts/auth-context"
import { ClienteSelect } from "@/components/ui/cliente-select"
import type { ClienteResponseDTO } from "@/types/cliente"

interface DistribuirPagamentoFormProps {
  clienteId?: string
  nomeCliente?: string
  onSuccess: () => void
  onCancel: () => void
}

const TIPOS_PAGAMENTO: { value: TipoPagamento; label: string }[] = [
  { value: "DINHEIRO", label: "Dinheiro" },
  { value: "PIX", label: "PIX" },
  { value: "CARTAO_CREDITO", label: "Cartão de Crédito" },
  { value: "CARTAO_DEBITO", label: "Cartão de Débito" },
]

export function DistribuirPagamentoForm({ clienteId, nomeCliente, onSuccess, onCancel }: Readonly<DistribuirPagamentoFormProps>) {
  const { user } = useAuth()
  
  // Estado separado para data e hora (evita conversões UTC)
  const agora = new Date()
  const [dataLocal, setDataLocal] = useState({
    data: `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`,
    hora: `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`
  })
  
  const [selectedCliente, setSelectedCliente] = useState<ClienteResponseDTO | null>(
    clienteId ? null : null // Será carregado pelo ClienteSelect se houver um clienteId
  )
  const [formData, setFormData] = useState({
    clienteId: clienteId || "",
    usuarioId: user?.id || "",
    valor: 0,
    tipo: "DINHEIRO" as TipoPagamento,
    observacoes: "",
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleInputChange = (field: keyof DistribuirPagamentoRequestDTO, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const validateForm = () => {
    if (!formData.clienteId) {
      setError("Selecione um cliente")
      return false
    }

    if (formData.valor <= 0) {
      setError("O valor do pagamento deve ser positivo")
      return false
    }

    // Combinar data e hora locais para validar
    const [ano, mes, dia] = dataLocal.data.split('-').map(Number)
    const [hora, minuto] = dataLocal.hora.split(':').map(Number)
    const dataPagamento = new Date(ano, mes - 1, dia, hora, minuto)
    const agoraValidacao = new Date()
    
    if (dataPagamento > agoraValidacao) {
      setError("A data do pagamento não pode ser no futuro")
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      // Combinar data e hora locais e converter para ISO
      const [ano, mes, dia] = dataLocal.data.split('-').map(Number)
      const [hora, minuto] = dataLocal.hora.split(':').map(Number)
      const dataPagamentoLocal = new Date(ano, mes - 1, dia, hora, minuto)
      
      const dataParaBackend: DistribuirPagamentoRequestDTO = {
        ...formData,
        dataPagamento: dataPagamentoLocal.toISOString()
      }
      
      const response = await apiClient.distribuirPagamentoPorCliente(dataParaBackend)
      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        const quantidadePagamentos = response.data.length
        setSuccess(`Pagamento distribuído com sucesso! ${quantidadePagamentos} parcela(s) foram pagas.`)
        setTimeout(() => {
          onSuccess()
        }, 2000)
      }
    } catch (err) {
      console.error("Erro ao distribuir pagamento:", err)
      setError("Erro ao distribuir pagamento. Tente novamente.")
    } finally {
      setIsLoading(false)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value)
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          <CardTitle>Distribuir Pagamento</CardTitle>
        </div>
        <CardDescription>
          {nomeCliente ? 
            `Distribua automaticamente o pagamento entre as parcelas em aberto de ${nomeCliente}` :
            "Selecione um cliente e distribua o pagamento entre suas parcelas em aberto"
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {!clienteId && (
            <div className="space-y-2">
              <Label>Cliente *</Label>
              <ClienteSelect 
                onSelect={(cliente) => {
                  setSelectedCliente(cliente)
                  setFormData(prev => ({ ...prev, clienteId: cliente.id }))
                }}
                disabled={isLoading}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="valor">Valor Total do Pagamento *</Label>
            <MoneyInput
              id="valor"
              value={formData.valor}
              onChange={(value) => handleInputChange("valor", value)}
              disabled={isLoading}
              required
            />
            <p className="text-sm text-muted-foreground">Valor formatado: {formatCurrency(formData.valor)}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tipo">Tipo de Pagamento *</Label>
            <Select
              value={formData.tipo}
              onValueChange={(value: TipoPagamento) => handleInputChange("tipo", value)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_PAGAMENTO.map((tipo) => (
                  <SelectItem key={tipo.value} value={tipo.value}>
                    {tipo.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dataPagamento">Data do Pagamento *</Label>
              <Input
                id="dataPagamento"
                type="date"
                value={dataLocal.data}
                onChange={(e) => setDataLocal(prev => ({ ...prev, data: e.target.value }))}
                disabled={isLoading}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="horaPagamento">Hora do Pagamento *</Label>
              <Input
                id="horaPagamento"
                type="time"
                step="60"
                value={dataLocal.hora}
                onChange={(e) => setDataLocal(prev => ({ ...prev, hora: e.target.value }))}
                disabled={isLoading}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => handleInputChange("observacoes", e.target.value)}
              placeholder="Observações sobre o pagamento"
              disabled={isLoading}
            />
          </div>

          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Como funciona:</strong> O sistema distribuirá automaticamente o valor entre as parcelas em aberto,
              priorizando as mais antigas e vencidas.
            </p>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1" disabled={isLoading || !!success}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Distribuindo...
                </>
              ) : (
                "Distribuir Pagamento"
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
