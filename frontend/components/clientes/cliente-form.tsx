/**
 * Componente de Formulário de Cliente
 * Permite criar e editar clientes
 */

"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Save, X } from "lucide-react"
import type { ClienteResponseDTO, ClienteRequestDTO } from "@/types/cliente"
import { apiClient } from "@/lib/api-client"
import { 
  formatarCPF, 
  formatarTelefone, 
  removerFormatacao,
  validarCPF,
  validarTelefone
} from "@/lib/format-utils"

interface ClienteFormProps {
  cliente?: ClienteResponseDTO
  onSuccess: () => void
  onCancel: () => void
}

export function ClienteForm({ cliente, onSuccess, onCancel }: Readonly<ClienteFormProps>) {
  // Estados do formulário
  const [formData, setFormData] = useState<ClienteRequestDTO>({
    nome: "",
    apelido: "",
    cpf: "",
    telefone: "",
    endereco: "",
    localDeTrabalho: "",
    limiteDeCredito: 0,
    permiteCobrancaAutomatica: false
  })

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [validationErrors, setValidationErrors] = useState<Partial<Record<keyof ClienteRequestDTO, string>>>({})

  // Carrega limite de crédito padrão das configurações
  useEffect(() => {
    async function carregarConfiguracoes() {
      if (!cliente) { // Só carrega na criação
        try {
          const response = await apiClient.obterConfiguracoes()
          if (response.success && response.data) {
            setFormData(prev => ({
              ...prev,
              limiteDeCredito: response.data?.creditoPadrao ?? 0
            }))
          }
        } catch (error) {
          console.error("Erro ao carregar configurações:", error)
        }
      }
    }
    carregarConfiguracoes()
  }, [cliente])

  // Preenche formulário se estiver editando
  useEffect(() => {
    if (cliente) {
      setFormData({
        nome: cliente.nome,
        apelido: cliente.apelido || "",
        cpf: cliente.cpf,
        telefone: cliente.telefone,
        endereco: cliente.endereco || "",
        localDeTrabalho: cliente.localDeTrabalho || "",
        limiteDeCredito: cliente.limiteDeCredito,
        permiteCobrancaAutomatica: cliente.permiteCobrancaAutomatica
      })
    }
  }, [cliente])

  /**
   * Atualiza campo do formulário com formatação
   */
  const handleInputChange = (field: keyof ClienteRequestDTO, value: string | number | boolean) => {
    setValidationErrors((prev) => ({ ...prev, [field]: "" }))

    if (field === "cpf") {
      const formattedCPF = formatarCPF(value as string)
      setFormData((prev) => ({ ...prev, cpf: formattedCPF }))
      
      // Só valida quando tiver 11 dígitos
      const numeros = formattedCPF.replace(/\D/g, "")
      if (numeros.length === 11 && !validarCPF(formattedCPF)) {
        setValidationErrors((prev) => ({ ...prev, cpf: "CPF inválido" }))
      }
      return
    }

    if (field === "telefone") {
      const formattedPhone = formatarTelefone(value as string)
      setFormData((prev) => ({ ...prev, telefone: formattedPhone }))
      
      if (!validarTelefone(formattedPhone)) {
        setValidationErrors((prev) => ({ ...prev, telefone: "Telefone inválido" }))
      }
      return
    }

    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  /**
   * Valida o formulário antes de enviar
   */
  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof ClienteRequestDTO, string>> = {}
    
    if (!formData.nome.trim()) {
      errors.nome = "Nome é obrigatório"
    }

    // Valida CPF apenas na criação de cliente
    if (!cliente && (!formData.cpf || !validarCPF(formData.cpf))) {
      errors.cpf = "CPF inválido"
    }

    if (!formData.telefone || !validarTelefone(formData.telefone)) {
      errors.telefone = "Telefone inválido"
    }

    if (!formData.endereco.trim()) {
      errors.endereco = "Endereço é obrigatório"
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  /**
   * Submete o formulário
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    setError("")

    try {
      // Remove formatação apenas do telefone, mantém CPF formatado
      const dataToSend = {
        ...formData,
        cpf: formData.cpf, // Mantém a formatação do CPF
        telefone: removerFormatacao(formData.telefone)
      }

      const response = cliente
        ? await apiClient.atualizarCliente(cliente.id, dataToSend)
        : await apiClient.criarCliente(dataToSend)

      if (response.error) {
        setError(response.error)
      } else {
        onSuccess()
      }
    } catch (err) {
      console.error("Erro ao salvar cliente:", err)
      setError("Erro ao salvar cliente")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{cliente ? "Editar Cliente" : "Novo Cliente"}</CardTitle>
        <CardDescription>
          {cliente ? "Atualize as informações do cliente" : "Preencha os dados do novo cliente"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Informações Básicas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome *</Label>
              <Input
                id="nome"
                value={formData.nome}
                onChange={(e) => handleInputChange("nome", e.target.value)}
                required
                disabled={isLoading}
              />
              {validationErrors.nome && (
                <p className="text-sm text-destructive">{validationErrors.nome}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="apelido">Apelido</Label>
              <Input
                id="apelido"
                value={formData.apelido}
                onChange={(e) => handleInputChange("apelido", e.target.value)}
                disabled={isLoading}
              />
            </div>

            {/* Campo CPF só aparece na criação de cliente */}
            {!cliente && (
              <div className="space-y-2">
                <Label htmlFor="cpf">CPF *</Label>
                <Input
                  id="cpf"
                  value={formData.cpf}
                  onChange={(e) => handleInputChange("cpf", e.target.value)}
                  required
                  disabled={isLoading}
                  maxLength={14}
                  placeholder="000.000.000-00"
                />
                {validationErrors.cpf && (
                  <p className="text-sm text-destructive">{validationErrors.cpf}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone *</Label>
              <Input
                id="telefone"
                value={formData.telefone}
                onChange={(e) => handleInputChange("telefone", e.target.value)}
                required
                disabled={isLoading}
                maxLength={15}
                placeholder="(00) 00000-0000"
              />
              {validationErrors.telefone && (
                <p className="text-sm text-destructive">{validationErrors.telefone}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="limiteDeCredito">Limite de Crédito</Label>
              <MoneyInput
                id="limiteDeCredito"
                value={formData.limiteDeCredito}
                onChange={(value) => handleInputChange("limiteDeCredito", value)}
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Endereço */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Endereço</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="endereco">Endereço *</Label>
                <Input
                  id="endereco"
                  value={formData.endereco}
                  onChange={(e) => handleInputChange("endereco", e.target.value)}
                  disabled={isLoading}
                  required
                />
                {validationErrors.endereco && (
                  <p className="text-sm text-destructive">{validationErrors.endereco}</p>
                )}
                <div className="md:col-span-2 space-y-2">
                <Label htmlFor="localDeTrabalho">Local de Trabalho</Label>
                <Input
                  id="localDeTrabalho"
                  value={formData.localDeTrabalho}
                  onChange={(e) => handleInputChange("localDeTrabalho", e.target.value)}
                  disabled={isLoading}
                />
                </div>
              </div>
            </div>
          </div>

          {/* Configurações */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Configurações</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="permiteCobrancaAutomatica"
                  checked={formData.permiteCobrancaAutomatica}
                  onCheckedChange={(checked) => handleInputChange("permiteCobrancaAutomatica", checked)}
                  disabled={isLoading}
                />
                <Label htmlFor="permiteCobrancaAutomatica">Permite cobrança automática</Label>
              </div>
            </div>
          </div>

          {/* Botões */}
          <div className="flex gap-4">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Salvar
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              <X className="mr-2 h-4 w-4" />
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
