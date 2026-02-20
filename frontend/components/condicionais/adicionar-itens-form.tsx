"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Label } from "@/components/ui/label"
import { Loader2 } from "lucide-react"
import { apiClient } from "@/lib/api-client"
import type { ItemRequestDTO } from "@/types/condicional"
import { useRouter } from "next/navigation"

interface AdicionarItensFormProps {
  condicionalId: string
  onSuccess?: () => void
}

export function AdicionarItensForm({ condicionalId, onSuccess }: Readonly<AdicionarItensFormProps>) {
  const [descricao, setDescricao] = useState("")
  const [valor, setValor] = useState(0)
  const [codigo, setCodigo] = useState("")
  const [quantidade, setQuantidade] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      if (valor <= 0) {
        throw new Error("Valor inválido")
      }
      if (quantidade < 1) {
        throw new Error("Quantidade deve ser pelo menos 1")
      }

      const item: ItemRequestDTO = {
        descricaoProduto: descricao,
        valorUnitario: valor,
        codigoProduto: codigo,
        quantidade: quantidade,
      }

      const response = await apiClient.adicionarItens(condicionalId, [item])

      if (response.error) {
        setError(response.error)
      } else {
        setDescricao("")
        setValor(0)
        setCodigo("")
        setQuantidade(1)
        onSuccess?.()
      }
    } catch (error: unknown) {
      console.error("Erro ao adicionar item:", error)
      setError(error instanceof Error ? error.message : "Erro ao adicionar item")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Adicionar Item</CardTitle>
        <CardDescription>Adicione um novo item à condicional</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <div className="text-sm font-medium text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="descricao">Descrição do Produto</Label>
            <Input
              id="descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="valor">Valor Unitário</Label>
              <MoneyInput
                id="valor"
                value={valor}
                onChange={setValor}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantidade">Quantidade</Label>
              <Input
                id="quantidade"
                type="number"
                min="1"
                value={quantidade}
                onChange={(e) => setQuantidade(Number.parseInt(e.target.value) || 1)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="codigo">Código do Produto</Label>
            <Input
              id="codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              required
            />
          </div>

          {valor > 0 && quantidade > 0 && (
            <div className="text-sm text-muted-foreground">
              Valor total: {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor * quantidade)}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between">
          <Button
            variant="outline"
            type="button"
            onClick={() => onSuccess ? onSuccess() : router.push(`/condicionais/${condicionalId}`)}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adicionando...
              </>
            ) : (
              "Adicionar Item"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
