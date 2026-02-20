import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { apiClient } from "@/lib/api-client"
import { ClienteResponseDTO } from "@/types/cliente"
import { CargoUsuario } from "@/types/usuario"
import { Ban, CheckCircle2 } from "lucide-react"
import { useState } from "react"

interface ClienteElegibilidadeToggleProps {
  cliente: ClienteResponseDTO
  onToggle: (cliente: ClienteResponseDTO) => void
}

export function ClienteElegibilidadeToggle({ cliente, onToggle }: Readonly<ClienteElegibilidadeToggleProps>) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  // Verifica se o usuário tem permissão para manipular elegibilidade
  const podeManipularElegibilidade = user?.cargo === CargoUsuario.GERENTE || 
                                   user?.cargo === CargoUsuario.PROPRIETARIO

  if (!podeManipularElegibilidade) {
    return null // Não renderiza nada se o usuário não tiver permissão
  }

  async function handleToggleElegibilidade() {
    try {
      setIsLoading(true)
      const response = await apiClient.alterarElegibilidadeCliente(cliente.id, {
        elegivel: !cliente.elegivel
      })

      if (!response.success || !response.data) {
        throw new Error(response.error || "Erro ao alterar elegibilidade do cliente")
      }

      toast({
        title: "Sucesso!",
        description: `Cliente ${cliente.elegivel ? "bloqueado" : "desbloqueado"} com sucesso.`
      })

      onToggle(response.data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro!",
        description: error instanceof Error ? error.message : "Erro ao alterar elegibilidade do cliente"
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button
      variant={cliente.elegivel ? "destructive" : "default"}
      size="sm"
      disabled={isLoading}
      onClick={handleToggleElegibilidade}
    >
      {cliente.elegivel ? (
        <>
          <Ban className="mr-2 h-4 w-4" />
          Bloquear Cliente
        </>
      ) : (
        <>
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Desbloquear Cliente
        </>
      )}
    </Button>
  )
}
