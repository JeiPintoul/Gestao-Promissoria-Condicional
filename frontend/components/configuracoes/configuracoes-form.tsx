"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Database } from "lucide-react"
import type { ConfiguracoesDTO } from "@/types/configuracoes"
import { apiClient } from "@/lib/api-client"
import { toast } from "sonner"

export function ConfiguracoesForm() {
  const [config, setConfig] = useState<Partial<ConfiguracoesDTO>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // CORREÇÃO: Derivamos o estado do interruptor diretamente do valor numérico.
  // Isso elimina a necessidade de um useState separado e evita dessincronização.
  const backupHabilitado = (config.backupIntervaloHoras ?? 0) > 0

  useEffect(() => {
    const carregarConfiguracoes = async () => {
      setIsLoading(true)
      try {
        const response = await apiClient.obterConfiguracoes()
        if (response.data) {
          setConfig(response.data)
        } else {
          toast.error("Falha ao carregar as configurações do sistema.", { description: response.error })
        }
      } catch (err) {
        toast.error("Ocorreu um erro de rede ao buscar as configurações.")
      } finally {
        setIsLoading(false)
      }
    }
    carregarConfiguracoes()
  }, [])

  const handleInputChange = (field: keyof ConfiguracoesDTO, value: number | boolean) => {
    setConfig((prev) => ({ ...prev, [field]: value }))
  }

  // CORREÇÃO: A função do interruptor agora apenas atualiza o valor numérico.
  // O estado visual do switch será atualizado automaticamente na próxima renderização.
  const handleBackupSwitch = (habilitado: boolean) => {
    // Se habilitar, define um valor padrão (4 horas). Se desabilitar, define como 0.
    setConfig((prev) => ({ ...prev, backupIntervaloHoras: habilitado ? 4 : 0 }))
  }

  const handleFrequenciaChange = (frequencia: string) => {
    const intervalo = parseInt(frequencia, 10)
    if (!isNaN(intervalo) && intervalo > 0) {
      setConfig((prev) => ({ ...prev, backupIntervaloHoras: intervalo }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    
    // Adicionamos logs para depuração
    console.log("Estado atual do config:", config)
    console.log("Valor do backupIntervaloHoras:", config.backupIntervaloHoras)
    
    const response = await apiClient.atualizarConfiguracoes(config as ConfiguracoesDTO)

    if (response.error) {
      toast.error("Erro ao salvar", { description: response.error })
    } else {
      toast.success("Configurações salvas com sucesso!")
    }
    setIsSaving(false)
  }

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Configurações Gerais do Sistema
        </CardTitle>
        <CardDescription>Regras de negócio e comportamento global do sistema.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="creditoPadrao">Crédito Padrão (R$)</Label>
              <Input
                id="creditoPadrao"
                type="number"
                step="0.01"
                min="0.01"
                value={config.creditoPadrao?.toString() || ""}
                onChange={(e) => handleInputChange("creditoPadrao", parseFloat(e.target.value) || 0)}
                disabled={isSaving}
              />
              <p className="text-sm text-muted-foreground">Limite de crédito para novos clientes.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="parcelasPadrao">Nº de Parcelas Padrão</Label>
              <Input
                id="parcelasPadrao"
                type="number"
                min="1"
                value={config.parcelasPadrao || ""}
                onChange={(e) => handleInputChange("parcelasPadrao", parseInt(e.target.value) || 1)}
                disabled={isSaving}
              />
              <p className="text-sm text-muted-foreground">Nº padrão de parcelas para promissórias.</p>
            </div>
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="parcelamentoTravado"
                checked={config.parcelamentoTravado}
                onCheckedChange={(checked) => handleInputChange("parcelamentoTravado", checked)}
                disabled={isSaving}
              />
              <Label htmlFor="parcelamentoTravado">Travar Nº de Parcelas</Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Se ativo, o número de parcelas usará sempre o valor padrão e não poderá ser alterado ao criar promissórias.
            </p>
          </div>
          
          <div className="space-y-4 rounded-lg border p-4">
            <div className="flex items-center space-x-2">
                <Switch
                    id="backupHabilitado"
                    checked={backupHabilitado} // Usa o valor derivado
                    onCheckedChange={handleBackupSwitch}
                    disabled={isSaving}
                />
                <Label htmlFor="backupHabilitado">Habilitar Backup Automático</Label>
            </div>
            {backupHabilitado && ( // Usa o valor derivado
                <div className="space-y-2 pl-8 pt-2">
                    <Label htmlFor="frequencia-backup">Frequência do Backup</Label>
                    <Select
                        value={(config.backupIntervaloHoras || 4).toString()}
                        onValueChange={handleFrequenciaChange}
                        disabled={isSaving}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="2">A cada 2 horas</SelectItem>
                            <SelectItem value="4">A cada 4 horas</SelectItem>
                            <SelectItem value="6">A cada 6 horas</SelectItem>
                            <SelectItem value="8">A cada 8 horas</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            )}
             <p className="text-sm text-muted-foreground">
              Define o intervalo de horas para a realização do backup automático.
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar Configurações
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
