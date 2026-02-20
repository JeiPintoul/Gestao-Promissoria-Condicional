"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Label } from "@/components/ui/label"
import { Combobox } from "@/components/ui/combobox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Trash2 } from "lucide-react"
import type { CondicionalRequestDTO, ItemRequestDTO } from "@/types/condicional"
import type { ClienteResponseDTO } from "@/types/cliente"
import { apiClient } from "@/lib/api-client"
import { getDataHojeISO, parseDataLocal } from "@/lib/format-utils"

interface CondicionalFormProps {
  clienteId?: string
  onSuccess: () => void
  onCancel: () => void
}

export function CondicionalForm({ clienteId, onSuccess, onCancel }: Readonly<CondicionalFormProps>) {
  const [formData, setFormData] = useState<CondicionalRequestDTO>({
    clienteId: clienteId || "",
    dataRetirada: getDataHojeISO(), // Data atual no formato correto
    dataLimiteDevolucao: "",
    itens: [
      {
        descricaoProduto: "",
        valorUnitario: 0,
        codigoProduto: "",
        quantidade: 1, // Quantidade padrão de 1
      },
    ],
  })
  const [clientes, setClientes] = useState<ClienteResponseDTO[]>([])
  const [isLoadingClientes, setIsLoadingClientes] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Carregar clientes se não foi fornecido um clienteId específico
  useEffect(() => {
    if (!clienteId) {
      carregarClientes()
    }
  }, [clienteId])

  const carregarClientes = async () => {
    setIsLoadingClientes(true)
    try {
      const response = await apiClient.listarClientes(undefined, undefined, undefined, true, 0, 999999)
      if (response.data) {
        setClientes(response.data.content)
      }
    } catch (error) {
      console.error("Erro ao carregar clientes:", error)
    } finally {
      setIsLoadingClientes(false)
    }
  }

  const handleInputChange = (field: keyof CondicionalRequestDTO, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleItemChange = (index: number, field: keyof ItemRequestDTO, value: string | number) => {
    setFormData((prev) => ({
      ...prev,
      itens: prev.itens.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }))
  }

  const adicionarItem = () => {
    setFormData((prev) => ({
      ...prev,
      itens: [
        ...prev.itens,
        {
          descricaoProduto: "",
          valorUnitario: 0,
          codigoProduto: "",
          quantidade: 1, // Quantidade padrão de 1
        },
      ],
    }))
  }

  const removerItem = (index: number) => {
    if (formData.itens.length > 1) {
      setFormData((prev) => ({
        ...prev,
        itens: prev.itens.filter((_, i) => i !== index),
      }))
    }
  }

  // Calcula o valor total considerando quantidade × valor unitário de cada item
  const calcularValorTotal = () => {
    return formData.itens.reduce((total, item) => {
      const quantidade = item.quantidade || 1
      const valorUnitario = item.valorUnitario || 0
      return total + (quantidade * valorUnitario)
    }, 0)
  }

  const validateForm = () => {
    if (!formData.clienteId.trim()) {
      setError("Selecione um cliente")
      return false
    }

    if (!formData.dataLimiteDevolucao) {
      setError("A data limite de devolução é obrigatória")
      return false
    }

    // Usa parseDataLocal para evitar problemas de timezone
    const dataRetirada = parseDataLocal(formData.dataRetirada)
    const dataLimite = parseDataLocal(formData.dataLimiteDevolucao)
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    if (dataRetirada > hoje) {
      setError("A data de retirada não pode ser no futuro")
      return false
    }

    if (dataLimite < hoje) {
      setError("A data limite de devolução não pode ser no passado")
      return false
    }

    if (dataLimite <= dataRetirada) {
      setError("A data limite deve ser posterior à data de retirada")
      return false
    }

    for (let i = 0; i < formData.itens.length; i++) {
      const item = formData.itens[i]
      if (!item.descricaoProduto.trim()) {
        setError(`Item ${i + 1}: Descrição do produto é obrigatória`)
        return false
      }
      if (!item.codigoProduto.trim()) {
        setError(`Item ${i + 1}: Código do produto é obrigatório`)
        return false
      }
      if (item.valorUnitario <= 0) {
        setError(`Item ${i + 1}: Valor unitário deve ser positivo`)
        return false
      }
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
      const response = await apiClient.criarCondicional(formData)
      if (response.error) {
        setError(response.error)
      } else {
        onSuccess()
      }
    } catch (error) {
      setError("Erro ao criar condicional")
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
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Nova Condicional</CardTitle>
        <CardDescription>Preencha os dados da nova condicional e adicione os itens</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Dados Básicos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!clienteId && (
              <div className="space-y-2">
                <Label htmlFor="clienteId">Cliente *</Label>
                <Combobox
                  options={clientes.map(cliente => ({
                    value: cliente.id,
                    label: `${cliente.nome} - ${cliente.cpf}`
                  }))}
                  value={formData.clienteId}
                  onChange={(value) => handleInputChange("clienteId", value)}
                  placeholder="Selecione ou pesquise um cliente..."
                  disabled={isLoading || isLoadingClientes}
                  emptyMessage="Nenhum cliente encontrado."
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="dataRetirada">Data de Retirada *</Label>
              <Input
                id="dataRetirada"
                type="date"
                value={formData.dataRetirada}
                onChange={(e) => handleInputChange("dataRetirada", e.target.value)}
                disabled={isLoading}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dataLimiteDevolucao">Data Limite de Devolução *</Label>
              <Input
                id="dataLimiteDevolucao"
                type="date"
                value={formData.dataLimiteDevolucao}
                onChange={(e) => handleInputChange("dataLimiteDevolucao", e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
          </div>

          {/* Itens */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Itens da Condicional</h3>
              <Button type="button" variant="outline" onClick={adicionarItem} disabled={isLoading}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Item
              </Button>
            </div>

            {formData.itens.map((item, index) => (
              <Card key={index}>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-base">Item {index + 1}</CardTitle>
                    {formData.itens.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removerItem(index)}
                        disabled={isLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor={`descricao-${index}`}>Descrição do Produto *</Label>
                      <Input
                        id={`descricao-${index}`}
                        type="text"
                        value={item.descricaoProduto}
                        onChange={(e) => handleItemChange(index, "descricaoProduto", e.target.value)}
                        placeholder="Ex: Smartphone Samsung Galaxy"
                        disabled={isLoading}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`codigo-${index}`}>Código do Produto *</Label>
                      <Input
                        id={`codigo-${index}`}
                        type="text"
                        value={item.codigoProduto}
                        onChange={(e) => handleItemChange(index, "codigoProduto", e.target.value)}
                        placeholder="Ex: SMSG001"
                        disabled={isLoading}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`quantidade-${index}`}>Quantidade *</Label>
                      <Input
                        id={`quantidade-${index}`}
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantidade || 1}
                        onChange={(e) => handleItemChange(index, "quantidade", Math.max(1, parseInt(e.target.value) || 1))}
                        disabled={isLoading}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`valor-${index}`}>Valor Unitário *</Label>
                      <MoneyInput
                        id={`valor-${index}`}
                        value={item.valorUnitario}
                        onChange={(value) => handleItemChange(index, "valorUnitario", value)}
                        disabled={isLoading}
                        required
                      />
                    </div>
                  </div>
                  
                  {/* Subtotal do item */}
                  <div className="mt-3 text-right text-sm text-muted-foreground">
                    Subtotal: <span className="font-medium text-foreground">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                        ((item.quantidade || 1) * (item.valorUnitario || 0)) / 100
                      )}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Resumo */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Valor Total:</span>
                  <span className="text-green-600">{formatCurrency(calcularValorTotal())}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                "Criar Condicional"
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
