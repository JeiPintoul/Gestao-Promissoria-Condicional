"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2 } from "lucide-react"
import { apiClient } from "@/lib/api-client"
import type { PromissoriaResponseDTO, PromissoriaUpdateRequestDTO } from "@/types/promissoria"

interface PromissoriaEditFormProps {
  promissoriaId: string
}

export function PromissoriaEditForm({ promissoriaId }: Readonly<PromissoriaEditFormProps>) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [promissoria, setPromissoria] = useState<PromissoriaResponseDTO | null>(null)
  const [form, setForm] = useState<PromissoriaUpdateRequestDTO>({ observacoes: "", dataVencimento: "" })

  useEffect(() => {
    async function load() {
      setIsLoading(true)
      try {
        const resp = await apiClient.buscarPromissoriaPorId(promissoriaId)
        if (resp.error) {
          setError(resp.error)
          return
        }
        if (resp.data) {
          setPromissoria(resp.data)
          setForm({
            observacoes: resp.data.observacoes || "",
            dataVencimento: resp.data.dataVencimento || "",
          })
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar promissória")
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [promissoriaId])

  const validate = (): boolean => {
    setError("")
    if (!form.dataVencimento) return true // campo opcional
    
    // Apenas valida se a data é válida (não impede datas no passado)
    // O backend irá recalcular o status automaticamente
    const venc = new Date(form.dataVencimento)
    if (isNaN(venc.getTime())) {
      setError("Data de vencimento inválida")
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      const payload: any = { observacoes: form.observacoes }
      if (form.dataVencimento) payload.dataVencimento = form.dataVencimento
      const response = await apiClient.atualizarPromissoria(promissoriaId, payload)
      if (response.error) {
        setError(response.error)
      } else {
        router.push(`/promissorias/${promissoriaId}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar")
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin"/></div>

  if (error) return (
    <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
  )

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Editar Promissória</CardTitle>
        <CardDescription>Altere observações ou a data de vencimento</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="dataVencimento">Data de Vencimento</Label>
            <Input
              id="dataVencimento"
              type="date"
              value={form.dataVencimento || ""}
              onChange={(e) => setForm(prev => ({ ...prev, dataVencimento: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea id="observacoes" value={form.observacoes || ""} onChange={(e) => setForm(prev => ({ ...prev, observacoes: e.target.value }))} />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                  Salvando...
                </>
              ) : (
                "Salvar"
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.push(`/promissorias/${promissoriaId}`)} disabled={saving}>Cancelar</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
