"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"
import { apiClient } from "@/lib/api-client"
import type { UsuarioResponseDTO } from "@/types/usuario"

export function LoginForm() {
  const [nome, setNome] = useState("")
  const [senha, setSenha] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingUsers, setIsLoadingUsers] = useState(true)
  const [error, setError] = useState("")
  const [usuarios, setUsuarios] = useState<UsuarioResponseDTO[]>([])

  const { login } = useAuth()
  const router = useRouter()

  // Carrega lista de usuários ativos ao montar o componente
  useEffect(() => {
    const carregarUsuarios = async () => {
      try {
        // Chama o endpoint PÚBLICO de usuários ativos (não requer autenticação)
        const response = await apiClient.listarUsuariosAtivos()
        
        if (response.success && response.data) {
          setUsuarios(response.data)
        } else {
          console.error("Erro ao carregar usuários:", response.error)
        }
      } catch (error) {
        console.error("Erro ao carregar usuários:", error)
      } finally {
        setIsLoadingUsers(false)
      }
    }

    carregarUsuarios()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("🔐 LoginForm: Iniciando processo de login...")

    if (!nome.trim() || !senha.trim()) {
      setError("Nome de usuário e senha são obrigatórios")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      console.log("🔐 LoginForm: Chamando função de login...")
      const success = await login({ nome: nome.trim(), senha })

      if (success) {
        console.log("✅ LoginForm: Login bem-sucedido, redirecionando...")
        toast.success("Login realizado com sucesso!")
        router.replace("/dashboard")
      } else {
        console.error("❌ LoginForm: Falha no login")
        setError("Nome de usuário ou senha incorretos")
      }
    } catch (error) {
      console.error("💥 LoginForm: Erro durante o login:", error)
      setError("Erro interno do sistema")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold text-center">Sistema de Gestão</CardTitle>
        <CardDescription className="text-center">Entre com suas credenciais para acessar o sistema</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="nome">Usuário</Label>
            {isLoadingUsers ? (
              <div className="flex items-center justify-center py-2">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                <span className="text-sm text-muted-foreground">Carregando usuários...</span>
              </div>
            ) : usuarios.length === 0 ? (
              <Alert>
                <AlertDescription>Nenhum usuário ativo encontrado no sistema.</AlertDescription>
              </Alert>
            ) : (
              <Select value={nome} onValueChange={setNome} disabled={isLoading}>
                <SelectTrigger id="nome">
                  <SelectValue placeholder="Selecione um usuário" />
                </SelectTrigger>
                <SelectContent>
                  {usuarios.map((usuario) => (
                    <SelectItem key={usuario.id} value={usuario.nome}>
                      {usuario.nome} ({usuario.cargo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="senha">Senha</Label>
            <div className="relative">
              <Input
                id="senha"
                type={showPassword ? "text" : "password"}
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                disabled={isLoading}
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isLoading ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
