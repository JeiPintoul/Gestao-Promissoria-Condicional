"use client"

/**
 * Formulário de Usuário (Refatorado e Consistente)
 */

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Eye, EyeOff } from "lucide-react"
import { apiClient } from "@/lib/api-client"
// CORREÇÃO: Importando os tipos e utilitários corretos de 'usuario.ts'
import {
  type UsuarioResponseDTO,
  type UsuarioRequestDTO,
  type UsuarioUpdateRequestDTO,
  type CargoUsuario,
  UsuarioUtils,
} from "@/types/usuario"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"

/**
 * Props do componente UsuarioForm
 * CORREÇÃO: Exportado e com propriedades readonly
 */
export interface UsuarioFormProps {
  /** Usuário para edição (undefined para criação) */
  readonly usuario?: UsuarioResponseDTO
  /** Callback chamado quando o usuário é salvo com sucesso */
  readonly onSuccess: () => void
  /** Callback chamado quando o usuário cancela a operação */
  readonly onCancel: () => void
}

/**
 * Estado do formulário, alinhado com os DTOs
 */
interface FormState {
  nome: string
  senha: string
  confirmarSenha: string
  cargo: CargoUsuario | ""
}

export function UsuarioForm({ usuario, onSuccess, onCancel }: UsuarioFormProps) {
  const { temPermissaoAdmin, user, logout } = useAuth()

  const [formData, setFormData] = useState<FormState>({
    nome: usuario?.nome || "",
    senha: "",
    confirmarSenha: "",
    cargo: usuario?.cargo || "",
  })

  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const isEdicao = !!usuario
  const titulo = isEdicao ? "Editar Usuário" : "Novo Usuário"
  const descricao = isEdicao ? `Alterando dados de ${usuario.nome}` : "Preencha os dados para criar um novo usuário"

  const atualizarCampo = (campo: keyof FormState, valor: string) => {
    setFormData((prev) => ({ ...prev, [campo]: valor }))
    if (erro) setErro(null)
  }

  const validarFormulario = (): string | null => {
    if (!formData.nome.trim()) return "O nome de usuário é obrigatório."
    // CORREÇÃO: Usando \w para a regex
    if (!/^\w+$/.test(formData.nome.trim())) {
      return "Nome de usuário deve conter apenas letras, números e _"
    }
    if (!formData.cargo) return "O cargo é obrigatório."

    // Validações de senha apenas se for um novo usuário ou se a senha estiver sendo alterada
    if (!isEdicao || formData.senha) {
      if (formData.senha.length < 6) return "A senha deve ter no mínimo 6 caracteres."
      if (formData.senha !== formData.confirmarSenha) return "As senhas não coincidem."
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const erroValidacao = validarFormulario()
    if (erroValidacao) {
      setErro(erroValidacao)
      return
    }

    setCarregando(true)
    setErro(null)

    try {
      if (isEdicao) {
        // Lógica de Atualização - UNIFICADA: nome, cargo e senha em uma única requisição
        const request: UsuarioUpdateRequestDTO = {
          nome: formData.nome.trim(),
          cargo: formData.cargo as CargoUsuario,
          // Campos opcionais de senha
          novaSenha: formData.senha || undefined,
          confirmacaoNovaSenha: formData.confirmarSenha || undefined,
        }
        const response = await apiClient.atualizarUsuario(usuario.id, request)
        if (response.error) throw new Error(response.error)

        // Verifica se o usuário editado é o próprio usuário logado
        // Se for, requer logout após qualquer edição
        const isEditingOwnUser = user?.id === usuario.id
        if (isEditingOwnUser || response.requireLogout) {
          console.log("⚠️ Usuário editado precisa fazer logout")
          // Chama onSuccess primeiro para fechar o dialog
          onSuccess()
          // Mostra mensagem explicativa
          toast.info("Você editou seu próprio usuário e precisará fazer login novamente.", {
            duration: 3000,
          })
          // Aguarda 2 segundos para o usuário ver a mensagem antes de deslogar
          setTimeout(() => {
            logout()
          }, 2000)
          return // Retorna aqui para não chamar onSuccess novamente
        }
      } else {
        // Lógica de Criação
        const request: UsuarioRequestDTO = {
          nome: formData.nome.trim(),
          senha: formData.senha,
          cargo: formData.cargo as CargoUsuario,
        }
        const response = await apiClient.criarUsuario(request)
        if (response.error) throw new Error(response.error)
      }
      onSuccess()
    } catch (error: any) {
      console.error("Erro ao salvar usuário:", error)
      setErro(error.message || "Ocorreu um erro desconhecido.")
    } finally {
      setCarregando(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
        <CardDescription>{descricao}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {erro && (
            <Alert variant="destructive">
              <AlertDescription>{erro}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="nome">Nome de Usuário *</Label>
            <Input
              id="nome"
              type="text"
              value={formData.nome}
              onChange={(e) => atualizarCampo("nome", e.target.value)}
              placeholder="Ex: joao.silva"
              disabled={carregando}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cargo">Cargo *</Label>
            <Select
              value={formData.cargo}
              onValueChange={(value: CargoUsuario) => atualizarCampo("cargo", value)}
              disabled={carregando || !temPermissaoAdmin()}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o cargo" />
              </SelectTrigger>
              <SelectContent>
                {/* CORREÇÃO: Usando o utilitário correto */}
                {UsuarioUtils.listarTodosCargos().map((cargo) => (
                  <SelectItem key={cargo} value={cargo}>
                    {UsuarioUtils.cargoToString(cargo)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!temPermissaoAdmin() && (
              <p className="text-sm text-muted-foreground">Apenas administradores podem alterar cargos.</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="senha">
              Senha {!isEdicao && "*"}
              {isEdicao && " (deixe em branco para manter a atual)"}
            </Label>
            <div className="relative">
              <Input
                id="senha"
                type={mostrarSenha ? "text" : "password"}
                value={formData.senha}
                onChange={(e) => atualizarCampo("senha", e.target.value)}
                placeholder={isEdicao ? "Nova senha (opcional)" : "Digite a senha"}
                disabled={carregando}
                required={!isEdicao}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setMostrarSenha(!mostrarSenha)}
              >
                {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {( !isEdicao || formData.senha ) && (
            <div className="space-y-2">
              <Label htmlFor="confirmarSenha">Confirmar Senha *</Label>
              <Input
                id="confirmarSenha"
                type="password"
                value={formData.confirmarSenha}
                onChange={(e) => atualizarCampo("confirmarSenha", e.target.value)}
                placeholder="Confirme a senha"
                disabled={carregando}
                required={!isEdicao || !!formData.senha}
              />
            </div>
          )}

          <div className="flex justify-end space-x-4 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} disabled={carregando}>
              Cancelar
            </Button>
            <Button type="submit" disabled={carregando}>
              {carregando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
