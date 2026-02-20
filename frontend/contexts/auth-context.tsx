"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { apiClient } from "@/lib/api-client"
import { type LoginRequestDTO, type UsuarioResponseDTO, UsuarioUtils } from "@/types/usuario"
import { toast } from "sonner"

interface AuthContextType {
  user: UsuarioResponseDTO | null
  isLoading: boolean
  login: (dados: LoginRequestDTO) => Promise<boolean>
  logout: () => void
  temPermissaoAdmin: () => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<UsuarioResponseDTO | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    console.log("🔄 AuthProvider: Inicializando...")
    const token = localStorage.getItem("auth_token")
    const userData = localStorage.getItem("user_data")

    if (token && userData) {
      try {
        const parsedUser = JSON.parse(userData)
        console.log("👤 Usuário recuperado do localStorage:", parsedUser)
        setUser(parsedUser)
        apiClient.setToken(token)
      } catch (error) {
        console.error("❌ Erro ao recuperar dados do usuário:", error)
        localStorage.removeItem("auth_token")
        localStorage.removeItem("user_data")
      }
    }

    setIsLoading(false)
  }, [])

  const login = useCallback (async (dados: LoginRequestDTO): Promise<boolean> => {
    try {
      console.log("🔐 AuthContext: Iniciando processo de login...")
      setIsLoading(true)

      const response = await apiClient.login(dados)
      console.log("📥 AuthContext: Resposta do login:", response)

      if (response.success && response.data) {
        const { token, usuario } = response.data

        if (!token || !usuario) {
          console.error("❌ AuthContext: Token ou usuário ausente na resposta")
          toast.error("Erro na resposta do servidor")
          return false
        }

        console.log("💾 AuthContext: Salvando dados no localStorage...")
        apiClient.setToken(token)
        localStorage.setItem("user_data", JSON.stringify(usuario))

        setUser(usuario)
        console.log("✅ AuthContext: Login bem-sucedido!")
        toast.success("Login realizado com sucesso!")

        return true
      } else {
        console.error("❌ AuthContext: Falha no login:", response.error)
        toast.error(response.error || "Erro ao fazer login")
        return false
      }
    } catch (error) {
      console.error("💥 AuthContext: Erro durante o login:", error)
      toast.error("Erro interno do sistema")
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback (() => {
    console.log("🚪 AuthContext: Fazendo logout...")
    apiClient.clearToken()
    localStorage.removeItem("user_data")
    setUser(null)
    toast.success("Logout realizado com sucesso!")
    router.push("/login")
  }, [router])

  const temPermissaoAdmin = useCallback ((): boolean => {
    return user ? UsuarioUtils.temPermissaoAdmin(user.cargo) : false
  }, [user])

  const value = useMemo (() => ({
    user,
    isLoading,
    login,
    logout,
    temPermissaoAdmin,
  }), [user, isLoading, login, logout, temPermissaoAdmin])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider")
  }
  return context
}
