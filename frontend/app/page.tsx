"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Loader2 } from "lucide-react"

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        console.log("🏠 HomePage: Usuário autenticado, redirecionando para dashboard")
        router.replace("/dashboard")
      } else {
        console.log("🏠 HomePage: Usuário não autenticado, redirecionando para login")
        router.replace("/login")
      }
    }
  }, [user, isLoading, router])

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="text-sm text-muted-foreground">Redirecionando...</p>
      </div>
    </div>
  )
}
