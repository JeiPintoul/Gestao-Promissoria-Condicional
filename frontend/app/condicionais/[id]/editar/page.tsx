"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, ArrowLeft } from "lucide-react"
import type { CondicionalResponseDTO } from "@/types/condicional"
import { apiClient } from "@/lib/api-client"
import { useRouter, useParams } from "next/navigation"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

export default function EditarCondicionalPage() {
  const params = useParams()
  const condicionalId = params?.id as string
  const [condicional, setCondicional] = useState<CondicionalResponseDTO | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [dataLimiteDevolucao, setDataLimiteDevolucao] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const carregarCondicional = async () => {
      try {
        const response = await apiClient.buscarCondicionalPorId(condicionalId)
        if (response.error) {
          setError(response.error)
        } else if (response.data) {
          setCondicional(response.data)
          setDataLimiteDevolucao(response.data.dataLimiteDevolucao.slice(0, 10)) // pega só a data
        }
      } catch (err) {
        console.error("Erro ao carregar condicional:", err)
        setError("Erro ao carregar condicional")
      } finally {
        setIsLoading(false)
      }
    }

    carregarCondicional()
  }, [condicionalId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setError("")

    try {
      const response = await apiClient.atualizarCondicional(condicionalId, {
        dataLimiteDevolucao
      })

      if (response.error) {
        setError(response.error)
      } else {
        // Navega para a página de detalhes da condicional
        router.push(`/condicionais/${condicionalId}`)
      }
    } catch (err) {
      console.error("Erro ao atualizar condicional:", err)
      setError("Erro ao atualizar condicional")
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!condicional) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Condicional não encontrada</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={() => router.push(`/condicionais/${condicionalId}`)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Editar Condicional</h1>
          <p className="text-muted-foreground">
            Cliente: {condicional.nomeCliente}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dados da Condicional</CardTitle>
          <CardDescription>Atualize os dados da condicional</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="dataLimiteDevolucao">Data Limite de Devolução *</Label>
              <Input
                id="dataLimiteDevolucao"
                type="date"
                value={dataLimiteDevolucao}
                onChange={(e) => setDataLimiteDevolucao(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar Alterações"
                )}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push(`/condicionais/${condicionalId}`)} disabled={isSaving}>
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
