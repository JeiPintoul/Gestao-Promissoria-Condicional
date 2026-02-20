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
import { Loader2, DollarSign } from "lucide-react"
import type { PagamentoRequestDTO, TipoPagamento } from "@/types/pagamento"
import { apiClient } from "@/lib/api-client"
import { useAuth } from "@/contexts/auth-context"

interface PagamentoFormProps {
  parcelaId: string
  valorParcela: number
  valorPago: number
  onSuccess: () => void
  onCancel: () => void
}

const TIPOS_PAGAMENTO: { value: TipoPagamento; label: string }[] = [
  { value: "DINHEIRO", label: "Dinheiro" },
  { value: "PIX", label: "PIX" },
  { value: "CARTAO_CREDITO", label: "Cartão de Crédito" },
  { value: "CARTAO_DEBITO", label: "Cartão de Débito" },
]

export function PagamentoForm({ parcelaId, valorParcela, valorPago, onSuccess, onCancel }: PagamentoFormProps) {
  const { user } = useAuth()
  
  // Função auxiliar para arredondar valores monetários com 2 casas decimais
  const roundMoney = (value: number): number => {
    return Math.round(value * 100) / 100
  }
  
  // Estado separado para data e hora (evita conversões UTC)
  const agora = new Date()
  const [dataLocal, setDataLocal] = useState({
    data: `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`,
    hora: `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`
  })
  
  const [formData, setFormData] = useState({
    parcelaId,
    usuarioId: user?.id || "",
    valor: roundMoney(valorParcela - valorPago),
    tipo: "DINHEIRO" as TipoPagamento,
    observacoes: "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleInputChange = (field: keyof PagamentoRequestDTO, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const validateForm = () => {
    if (formData.valor <= 0) {
      setError("O valor do pagamento deve ser positivo")
      return false
    }

    const valorRestante = roundMoney(valorParcela - valorPago)
    if (formData.valor > valorRestante + 0.01) { // Tolerância de 1 centavo
      setError(`O valor não pode ser maior que o saldo devedor (${formatCurrency(valorRestante)})`)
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

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      // Combinar data e hora locais e converter para ISO
      const [ano, mes, dia] = dataLocal.data.split('-').map(Number)
      const [hora, minuto] = dataLocal.hora.split(':').map(Number)
      const dataPagamentoLocal = new Date(ano, mes - 1, dia, hora, minuto)
      
      const dataParaBackend: PagamentoRequestDTO = {
        ...formData,
        dataPagamento: dataPagamentoLocal.toISOString()
      }
      
      const response = await apiClient.registrarPagamento(dataParaBackend)
      if (response.error) {
        setError(response.error)
      } else {
        onSuccess()
      }
    } catch (error) {
      setError("Erro ao registrar pagamento")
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

  const valorRestante = roundMoney(valorParcela - valorPago)

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          <CardTitle>Registrar Pagamento</CardTitle>
        </div>
        <CardDescription>Registre um pagamento para esta parcela</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Resumo da Parcela */}
          <div className="p-4 bg-muted rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium">Valor da Parcela:</span>
              <span className="text-sm">{formatCurrency(valorParcela)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Já Pago:</span>
              <span className="text-sm text-green-600">{formatCurrency(valorPago)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-medium">Saldo Devedor:</span>
              <span className="font-medium text-red-600">{formatCurrency(valorRestante)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="valor">Valor do Pagamento *</Label>
            <MoneyInput
              id="valor"
              value={formData.valor}
              onChange={(value) => handleInputChange("valor", Math.min(value, valorRestante))}
              disabled={isLoading}
              required
            />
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

          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registrando...
                </>
              ) : (
                "Registrar Pagamento"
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
