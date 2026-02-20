/**
 * Componente de Formulário para Alteração de Senha
 * Permite que o usuário autenticado altere sua própria senha
 */

"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Save, Eye, EyeOff } from "lucide-react"
// CORREÇÃO: Importando o DTO e os utilitários do arquivo unificado
import { type AlterarSenhaRequestDTO, UsuarioUtils } from "@/types/usuario"
import { apiClient } from "@/lib/api-client"
import { toast } from "sonner"

interface AlterarSenhaFormProps {
  onSuccess: () => void
  onCancel: () => void
}

export function AlterarSenhaForm({ onSuccess, onCancel }: Readonly<AlterarSenhaFormProps>) {
  // Estados do formulário
  const [formData, setFormData] = useState<AlterarSenhaRequestDTO>({
    senhaAtual: "",
    novaSenha: "",
    confirmacaoNovaSenha: "",
  })

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Estados para mostrar/ocultar senhas
  const [showSenhaAtual, setShowSenhaAtual] = useState(false)
  const [showNovaSenha, setShowNovaSenha] = useState(false)
  const [showConfirmacao, setShowConfirmacao] = useState(false)

  /**
   * Atualiza um campo do formulário de forma genérica
   */
  const handleInputChange = (field: keyof AlterarSenhaRequestDTO, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Limpa a mensagem de erro ao começar a digitar
    if (error) setError(null)
  }

  /**
   * Valida o formulário usando a lógica centralizada de UsuarioUtils
   * @returns Uma string com a mensagem de erro, ou null se for válido
   */
  const validateForm = (): string | null => {
    if (!formData.senhaAtual) {
      return "A senha atual é obrigatória."
    }

    // Utiliza a função de validação de UsuarioUtils
    const erroNovaSenha = UsuarioUtils.obterErroSenha(formData.novaSenha)
    if (erroNovaSenha) {
      return erroNovaSenha
    }

    // Utiliza a função de confirmação de UsuarioUtils
    if (!UsuarioUtils.validarConfirmacaoSenha(formData.novaSenha, formData.confirmacaoNovaSenha)) {
      return "A confirmação da nova senha não confere."
    }

    if (formData.senhaAtual === formData.novaSenha) {
      return "A nova senha deve ser diferente da senha atual."
    }

    return null // Formulário válido
  }

  /**
   * Submete o formulário para a API
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await apiClient.alterarSenha(formData)

      if (response.error) {
        throw new Error(response.error)
      } else {
        toast.success("Senha alterada com sucesso!")
        // Chama o callback de sucesso após um breve delay para o usuário ver o toast
        setTimeout(() => {
          onSuccess()
        }, 1000)
      }
    } catch (err: any) {
      console.error("Erro ao alterar senha:", err)
      setError(err.message || "Não foi possível alterar a senha. Tente novamente.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Alterar Senha</CardTitle>
        <CardDescription>Digite sua senha atual e a nova senha desejada.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Senha Atual */}
          <div className="space-y-2">
            <Label htmlFor="senhaAtual">Senha Atual *</Label>
            <div className="relative">
              <Input
                id="senhaAtual"
                type={showSenhaAtual ? "text" : "password"}
                value={formData.senhaAtual}
                onChange={(e) => handleInputChange("senhaAtual", e.target.value)}
                required
                disabled={isLoading}
                placeholder="Digite sua senha atual"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setShowSenhaAtual(!showSenhaAtual)}
                disabled={isLoading}
              >
                {showSenhaAtual ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Nova Senha */}
          <div className="space-y-2">
            <Label htmlFor="novaSenha">Nova Senha *</Label>
            <div className="relative">
              <Input
                id="novaSenha"
                type={showNovaSenha ? "text" : "password"}
                value={formData.novaSenha}
                onChange={(e) => handleInputChange("novaSenha", e.target.value)}
                required
                disabled={isLoading}
                placeholder="Digite a nova senha"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setShowNovaSenha(!showNovaSenha)}
                disabled={isLoading}
              >
                {showNovaSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Mínimo de {UsuarioUtils.TAMANHO_MINIMO_SENHA} caracteres.
            </p>
          </div>

          {/* Confirmação da Nova Senha */}
          <div className="space-y-2">
            <Label htmlFor="confirmacaoNovaSenha">Confirmar Nova Senha *</Label>
            <div className="relative">
              <Input
                id="confirmacaoNovaSenha"
                type={showConfirmacao ? "text" : "password"}
                value={formData.confirmacaoNovaSenha}
                onChange={(e) => handleInputChange("confirmacaoNovaSenha", e.target.value)}
                required
                disabled={isLoading}
                placeholder="Confirme a nova senha"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setShowConfirmacao(!showConfirmacao)}
                disabled={isLoading}
              >
                {showConfirmacao ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Botões */}
          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Alterar Senha
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
