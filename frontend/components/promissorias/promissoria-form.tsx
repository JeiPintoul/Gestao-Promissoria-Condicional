"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Combobox } from "@/components/ui/combobox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Plus, Trash2 } from "lucide-react"
import type { PromissoriaRequestDTO } from "@/types/promissoria"
import type { ItemRequestDTO } from "@/types/condicional"
import type { ClienteResponseDTO } from "@/types/cliente"
import type { ConfiguracoesDTO } from "@/types/configuracoes"
import { apiClient } from "@/lib/api-client"
import { getDataHojeISO, parseDataLocal } from "@/lib/format-utils"

interface PromissoriaFormProps {
  readonly clienteId?: string
  readonly onSuccess: () => void
  readonly onCancel: () => void
}

// Item padrão vazio para adicionar novos itens
const criarItemVazio = (): ItemRequestDTO => ({
  descricaoProduto: "",
  valorUnitario: 0,
  codigoProduto: "",
  quantidade: 1,
})

export function PromissoriaForm({ clienteId, onSuccess, onCancel }: PromissoriaFormProps) {
  const [formData, setFormData] = useState<PromissoriaRequestDTO>({
    clienteId: clienteId || "",
    valorTotal: 0,
    dataEmissao: getDataHojeISO(), // Data atual no formato correto
    numeroDeParcelas: 1,
    intervaloEntreParcelas: 30, // Padrão: 30 dias
    observacoes: "",
    itens: [], // Inicia sem itens
  })
  const [clientes, setClientes] = useState<ClienteResponseDTO[]>([])
  const [isLoadingClientes, setIsLoadingClientes] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [configuracoes, setConfiguracoes] = useState<ConfiguracoesDTO | null>(null)
  const [usarItens, setUsarItens] = useState(false) // Controla se está usando itens ou valor manual
  const [usarIntervalosPersonalizados, setUsarIntervalosPersonalizados] = useState(false) // Controla se está usando intervalos personalizados

  // Carregar configurações e clientes inicialmente
  useEffect(() => {
    const carregarDados = async () => {
      try {
        const configResponse = await apiClient.obterConfiguracoes()
        if (configResponse.success && configResponse.data) {
          setConfiguracoes(configResponse.data)
          setFormData(prev => ({
            ...prev,
            numeroDeParcelas: configResponse.data?.parcelasPadrao || 1
          }))
        }

        if (!clienteId) {
          await carregarClientes()
        } else {
          const clienteResponse = await apiClient.buscarClientePorId(clienteId)
          if (clienteResponse.success && clienteResponse.data) {
            await verificarElegibilidadeCliente(clienteResponse.data.id)
          }
        }
      } catch (err) {
        console.error("Erro ao carregar dados iniciais:", err)
      }
    }
    
    carregarDados()
  }, [clienteId])

  const verificarElegibilidadeCliente = async (clienteIdParam: string) => {
    try {
      // Verificar elegibilidade e limite de crédito
      const [clienteResponse, promissoriasResponse] = await Promise.all([
        apiClient.buscarClientePorId(clienteIdParam),
        apiClient.listarPromissoriasPorCliente(clienteIdParam) // Endpoint correto: /api/promissorias/cliente/{clienteId}
      ])

      if (clienteResponse.success && clienteResponse.data) {
        const cliente = clienteResponse.data
        if (!cliente.elegivel) {
          setError("Cliente não está elegível para novas promissórias")
          return false
        }

        // Calcular apenas o valor em aberto de promissórias não quitadas
        const promissorias = promissoriasResponse.data || []
        const valorEmAberto = promissorias.reduce((acc, p) => {
          // Considera apenas promissórias que ainda não estão quitadas
          if (p.status !== "PAGA" && p.status !== "PAGA_COM_ATRASO") {
            return acc + (p.valorTotal - p.valorPago)
          }
          return acc
        }, 0)

        // Calcula o valor total (manual ou a partir dos itens)
        const valorAtualForm = usarItens ? calcularValorTotalItens() : (formData.valorTotal || 0)
        if (valorEmAberto + valorAtualForm > cliente.limiteDeCredito) {
          setError(`O valor excede o limite de crédito disponível. Limite disponível: ${formatCurrency(cliente.limiteDeCredito - valorEmAberto)}`)
          return false
        }

        return true
      }
      return false
    } catch (err) {
      console.error("Erro ao verificar elegibilidade do cliente:", err)
      return false
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value)
  }

  const carregarClientes = async () => {
    setIsLoadingClientes(true)
    try {
      const response = await apiClient.listarClientes()
      if (response.data) {
        setClientes(response.data.content.filter(c => c.elegivel))
      }
    } catch (error) {
      console.error("Erro ao carregar clientes:", error)
    } finally {
      setIsLoadingClientes(false)
    }
  }

  const handleInputChange = async (field: keyof PromissoriaRequestDTO, value: string | number) => {
    if (field === "numeroDeParcelas" && configuracoes?.parcelamentoTravado) {
      return // Não permite alterar o número de parcelas se estiver travado
    }

    setFormData((prev) => ({ ...prev, [field]: value }))

    // Se mudou o número de parcelas e está usando intervalos personalizados, ajusta o array
    if (field === "numeroDeParcelas" && usarIntervalosPersonalizados) {
      const novoNumeroParcelas = Number(value)
      ajustarIntervalosPersonalizados(novoNumeroParcelas)
    }

    // Quando o cliente é selecionado ou o valor total é alterado, verifica o limite
    if (field === "clienteId" || field === "valorTotal") {
      setError("") // Limpa erros anteriores
      const clienteId = field === "clienteId" ? value as string : formData.clienteId
      if (clienteId) {
        await verificarElegibilidadeCliente(clienteId)
      }
    }
  }

  // Manipulação de itens
  const handleItemChange = (index: number, field: keyof ItemRequestDTO, value: string | number) => {
    setFormData((prev) => ({
      ...prev,
      itens: prev.itens?.map((item, i) => (i === index ? { ...item, [field]: value } : item)) || [],
    }))
  }

  const adicionarItem = () => {
    setFormData((prev) => ({
      ...prev,
      itens: [...(prev.itens || []), criarItemVazio()],
    }))
  }

  const removerItem = (index: number) => {
    if ((formData.itens?.length || 0) > 1) {
      setFormData((prev) => ({
        ...prev,
        itens: prev.itens?.filter((_, i) => i !== index) || [],
      }))
    }
  }

  // Calcula o valor total a partir dos itens
  const calcularValorTotalItens = () => {
    return (formData.itens || []).reduce((total, item) => {
      const quantidade = item.quantidade || 1
      const valorUnitario = item.valorUnitario || 0
      return total + (quantidade * valorUnitario)
    }, 0)
  }

  // Toggle entre usar itens ou valor manual
  const toggleModoItens = () => {
    if (!usarItens) {
      // Ativando modo itens - adiciona um item vazio
      setFormData(prev => ({
        ...prev,
        itens: [criarItemVazio()],
        valorTotal: 0, // Limpa o valor manual
      }))
    } else {
      // Desativando modo itens - limpa a lista de itens
      setFormData(prev => ({
        ...prev,
        itens: [],
        valorTotal: 0, // Reset o valor
      }))
    }
    setUsarItens(!usarItens)
  }

  // Toggle entre intervalos fixos e personalizados
  const toggleIntervalosPersonalizados = () => {
    if (!usarIntervalosPersonalizados) {
      // Ativando intervalos personalizados - inicializa o array
      const intervalos = Array(formData.numeroDeParcelas).fill(0).map((_, i) => {
        // Sugestão inteligente: multiplica o intervalo padrão pelo número da parcela
        return (formData.intervaloEntreParcelas || 30) * (i + 1)
      })
      setFormData(prev => ({
        ...prev,
        intervalosPorParcela: intervalos,
      }))
    } else {
      // Desativando - limpa os intervalos personalizados
      setFormData(prev => ({
        ...prev,
        intervalosPorParcela: undefined,
      }))
    }
    setUsarIntervalosPersonalizados(!usarIntervalosPersonalizados)
  }

  // Ajusta o array de intervalos quando o número de parcelas muda
  const ajustarIntervalosPersonalizados = (novoNumeroParcelas: number) => {
    const intervalosPrevios = formData.intervalosPorParcela || []
    const intervaloBase = formData.intervaloEntreParcelas || 30

    // Cria novo array com o tamanho correto
    const novosIntervalos = Array(novoNumeroParcelas).fill(0).map((_, i) => {
      // Se já existe um valor, mantém; senão, usa o intervalo padrão
      return intervalosPrevios[i] || intervaloBase
    })

    setFormData(prev => ({
      ...prev,
      intervalosPorParcela: novosIntervalos,
    }))
  }

  // Atualiza um intervalo específico
  const handleIntervaloChange = (index: number, value: number) => {
    setFormData(prev => ({
      ...prev,
      intervalosPorParcela: prev.intervalosPorParcela?.map((intervalo, i) => 
        i === index ? Math.max(1, value) : intervalo
      ) || [],
    }))
  }

  const validateForm = async () => {
    if (!formData.clienteId.trim()) {
      setError("Selecione um cliente")
      return false
    }

    // Validação de intervalos personalizados
    if (usarIntervalosPersonalizados && formData.intervalosPorParcela) {
      if (formData.intervalosPorParcela.length !== formData.numeroDeParcelas) {
        setError("O número de intervalos deve corresponder ao número de parcelas")
        return false
      }
      
      // Verifica se algum intervalo é inválido
      for (let i = 0; i < formData.intervalosPorParcela.length; i++) {
        if (formData.intervalosPorParcela[i] < 1) {
          setError(`Intervalo da parcela ${i + 1} deve ser pelo menos 1 dia`)
          return false
        }
      }
    }

    // Validação de itens quando usando modo itens
    if (usarItens) {
      const itens = formData.itens || []
      if (itens.length === 0) {
        setError("Adicione pelo menos um item")
        return false
      }

      for (let i = 0; i < itens.length; i++) {
        const item = itens[i]
        if (!item.descricaoProduto.trim()) {
          setError(`Item ${i + 1}: Descrição do produto é obrigatória`)
          return false
        }
        if (!item.codigoProduto.trim()) {
          setError(`Item ${i + 1}: Código do produto é obrigatório`)
          return false
        }
        if (item.valorUnitario <= 0) {
          setError(`Item ${i + 1}: Valor unitário deve ser positivo`)
          return false
        }
      }

      const valorTotalItens = calcularValorTotalItens()
      if (valorTotalItens <= 0) {
        setError("O valor total dos itens deve ser positivo")
        return false
      }
    } else {
      // Validação do valor manual
      if ((formData.valorTotal || 0) <= 0) {
        setError("O valor total deve ser positivo")
        return false
      }
    }

    if (formData.numeroDeParcelas <= 0) {
      setError("O número de parcelas deve ser pelo menos 1")
      return false
    }

    // Usa parseDataLocal para evitar problemas de timezone
    const dataEmissao = parseDataLocal(formData.dataEmissao)
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    if (dataEmissao > hoje) {
      setError("A data de emissão não pode ser no futuro")
      return false
    }

    // Verificar elegibilidade e limite de crédito
    if (!(await verificarElegibilidadeCliente(formData.clienteId))) {
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    setIsLoading(true)
    
    try {
      if (!(await validateForm())) {
        setIsLoading(false)
        return
      }

      // Prepara os dados para envio
      const dadosParaEnviar: PromissoriaRequestDTO = {
        ...formData,
        // Se estiver usando itens, o valor total será calculado pelo backend
        valorTotal: usarItens ? undefined : formData.valorTotal,
        // Envia os itens apenas se estiver usando modo itens
        itens: usarItens ? formData.itens : undefined,
        // Envia intervalos personalizados ou intervalo fixo
        intervalosPorParcela: usarIntervalosPersonalizados ? formData.intervalosPorParcela : undefined,
        // Se não estiver usando intervalos personalizados, garante que o intervalo fixo seja enviado
        intervaloEntreParcelas: usarIntervalosPersonalizados ? undefined : formData.intervaloEntreParcelas,
      }

      const response = await apiClient.criarPromissoria(dadosParaEnviar)
      if (response.error) {
        setError(response.error)
      } else {
        onSuccess()
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Erro ao criar promissória"
      setError(errorMessage)
      console.error("Erro ao criar promissória:", err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Nova Promissória</CardTitle>
        <CardDescription>Preencha os dados da nova promissória</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {!clienteId && (
            <div className="space-y-2">
              <Label htmlFor="clienteId">Cliente *</Label>
              <Combobox
                options={clientes.map(cliente => ({
                  value: cliente.id,
                  label: `${cliente.nome} - ${cliente.cpf}`
                }))}
                value={formData.clienteId}
                onChange={(value) => handleInputChange("clienteId", value)}
                placeholder="Selecione ou pesquise um cliente..."
                disabled={isLoading || isLoadingClientes}
                emptyMessage="Nenhum cliente encontrado."
              />
            </div>
          )}

          {/* Toggle entre valor manual e itens */}
          <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/30">
            <span className="text-sm font-medium">Modo de entrada:</span>
            <Button
              type="button"
              variant={!usarItens ? "default" : "outline"}
              size="sm"
              onClick={() => usarItens && toggleModoItens()}
              disabled={isLoading}
            >
              Valor Manual
            </Button>
            <Button
              type="button"
              variant={usarItens ? "default" : "outline"}
              size="sm"
              onClick={() => !usarItens && toggleModoItens()}
              disabled={isLoading}
            >
              Adicionar Itens
            </Button>
          </div>

          {/* Seção de Valor Manual */}
          {!usarItens && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="valorTotal">Valor Total *</Label>
                <MoneyInput
                  id="valorTotal"
                  value={formData.valorTotal || 0}
                  onChange={(value) => handleInputChange("valorTotal", value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="numeroDeParcelas">
                  Número de Parcelas * 
                  {configuracoes?.parcelamentoTravado && (
                    <span className="text-xs text-muted-foreground ml-2">(Fixo)</span>
                  )}
                </Label>
                <Input
                  id="numeroDeParcelas"
                  type="number"
                  min="1"
                  value={formData.numeroDeParcelas}
                  onChange={(e) => handleInputChange("numeroDeParcelas", Number.parseInt(e.target.value) || 1)}
                  disabled={isLoading || configuracoes?.parcelamentoTravado}
                  required
                />
              </div>
            </div>
          )}

          {/* Seção de Itens */}
          {usarItens && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Itens da Promissória</h3>
                <Button type="button" variant="outline" onClick={adicionarItem} disabled={isLoading}>
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Item
                </Button>
              </div>

              {(formData.itens || []).map((item, index) => (
                <Card key={index}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-base">Item {index + 1}</CardTitle>
                      {(formData.itens?.length || 0) > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removerItem(index)}
                          disabled={isLoading}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor={`descricao-${index}`}>Descrição do Produto *</Label>
                        <Input
                          id={`descricao-${index}`}
                          type="text"
                          value={item.descricaoProduto}
                          onChange={(e) => handleItemChange(index, "descricaoProduto", e.target.value)}
                          placeholder="Ex: Smartphone Samsung Galaxy"
                          disabled={isLoading}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`codigo-${index}`}>Código do Produto *</Label>
                        <Input
                          id={`codigo-${index}`}
                          type="text"
                          value={item.codigoProduto}
                          onChange={(e) => handleItemChange(index, "codigoProduto", e.target.value)}
                          placeholder="Ex: SMSG001"
                          disabled={isLoading}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`quantidade-${index}`}>Quantidade *</Label>
                        <Input
                          id={`quantidade-${index}`}
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantidade || 1}
                          onChange={(e) => handleItemChange(index, "quantidade", Math.max(1, parseInt(e.target.value) || 1))}
                          disabled={isLoading}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`valor-${index}`}>Valor Unitário *</Label>
                        <MoneyInput
                          id={`valor-${index}`}
                          value={item.valorUnitario}
                          onChange={(value) => handleItemChange(index, "valorUnitario", value)}
                          disabled={isLoading}
                          required
                        />
                      </div>
                    </div>
                    
                    {/* Subtotal do item */}
                    <div className="mt-3 text-right text-sm text-muted-foreground">
                      Subtotal: <span className="font-medium text-foreground">
                        {formatCurrency((item.quantidade || 1) * (item.valorUnitario || 0))}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {/* Resumo de Itens e Parcelas */}
              <Card>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center text-lg font-semibold mb-4">
                    <span>Valor Total:</span>
                    <span className="text-green-600">{formatCurrency(calcularValorTotalItens())}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                    <div className="space-y-2">
                      <Label htmlFor="numeroDeParcelas">
                        Número de Parcelas * 
                        {configuracoes?.parcelamentoTravado && (
                          <span className="text-xs text-muted-foreground ml-2">(Fixo)</span>
                        )}
                      </Label>
                      <Input
                        id="numeroDeParcelas"
                        type="number"
                        min="1"
                        value={formData.numeroDeParcelas}
                        onChange={(e) => handleInputChange("numeroDeParcelas", Number.parseInt(e.target.value) || 1)}
                        disabled={isLoading || configuracoes?.parcelamentoTravado}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Valor por Parcela (aprox.)</Label>
                      <div className="h-10 flex items-center text-muted-foreground">
                        {formData.numeroDeParcelas > 0 
                          ? formatCurrency(calcularValorTotalItens() / formData.numeroDeParcelas)
                          : '-'}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dataEmissao">Data de Emissão *</Label>
              <Input
                id="dataEmissao"
                type="date"
                value={formData.dataEmissao}
                onChange={(e) => handleInputChange("dataEmissao", e.target.value)}
                disabled={isLoading}
                required
              />
            </div>
          </div>

          {/* Seção de Intervalos entre Parcelas */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-base">Vencimento das Parcelas</CardTitle>
                  <CardDescription>Configure quando cada parcela vence</CardDescription>
                </div>
                <Button
                  type="button"
                  variant={usarIntervalosPersonalizados ? "default" : "outline"}
                  size="sm"
                  onClick={toggleIntervalosPersonalizados}
                  disabled={isLoading}
                >
                  {usarIntervalosPersonalizados ? "Usando Personalizado" : "Usar Personalizado"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!usarIntervalosPersonalizados ? (
                // Modo intervalo fixo
                <div className="space-y-2">
                  <Label htmlFor="intervaloEntreParcelas">Intervalo entre Parcelas (dias)</Label>
                  <Input
                    id="intervaloEntreParcelas"
                    type="number"
                    min="1"
                    value={formData.intervaloEntreParcelas || 30}
                    onChange={(e) => handleInputChange("intervaloEntreParcelas", Number.parseInt(e.target.value) || 30)}
                    disabled={isLoading}
                  />
                  <p className="text-xs text-muted-foreground">
                    Cada parcela vence a cada {formData.intervaloEntreParcelas || 30} dias. 
                    Exemplo: {formData.intervaloEntreParcelas || 30}, {(formData.intervaloEntreParcelas || 30) * 2}, {(formData.intervaloEntreParcelas || 30) * 3} dias após a emissão.
                  </p>
                </div>
              ) : (
                // Modo intervalos personalizados
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Configure o intervalo em dias entre cada parcela consecutiva. Os intervalos são acumulativos.
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {(formData.intervalosPorParcela || []).map((intervalo, index) => {
                      // Calcula dias acumulados até esta parcela
                      const diasAcumulados = (formData.intervalosPorParcela || []).slice(0, index + 1).reduce((acc, val) => acc + val, 0)
                      return (
                        <div key={index} className="space-y-1">
                          <Label htmlFor={`intervalo-${index}`} className="text-xs">
                            {index === 0 ? 'Parcela 1' : `Entre ${index} e ${index + 1}`}
                          </Label>
                          <div className="relative">
                            <Input
                              id={`intervalo-${index}`}
                              type="number"
                              min="1"
                              value={intervalo}
                              onChange={(e) => handleIntervaloChange(index, Number.parseInt(e.target.value) || 1)}
                              disabled={isLoading}
                              className="pr-12"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                              dias
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground">
                            Vence em +{diasAcumulados}d
                          </p>
                        </div>
                      )
                    })}
                  </div>
                  <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-md">
                    <strong>Exemplo:</strong> Com data de emissão em {new Date(formData.dataEmissao).toLocaleDateString('pt-BR')},
                    {formData.intervalosPorParcela && formData.intervalosPorParcela.length > 0 ? (
                      <>
                        {(() => {
                          let diasAcumulados = 0
                          const datas = formData.intervalosPorParcela.map((intervalo, idx) => {
                            diasAcumulados += intervalo
                            const dataVencimento = new Date(new Date(formData.dataEmissao).getTime() + diasAcumulados * 24 * 60 * 60 * 1000)
                            return { parcela: idx + 1, data: dataVencimento.toLocaleDateString('pt-BR'), dias: diasAcumulados }
                          })
                          return (
                            <>
                              {' '}a parcela 1 vence em {datas[0].data} (+{datas[0].dias}d)
                              {datas.length > 1 && `, a parcela 2 em ${datas[1].data} (+${datas[1].dias}d)`}
                              {datas.length > 2 && `, a parcela 3 em ${datas[2].data} (+${datas[2].dias}d)`}
                              {datas.length > 3 && ', etc.'}
                            </>
                          )
                        })()}
                      </>
                    ) : null}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => handleInputChange("observacoes", e.target.value)}
              placeholder="Observações adicionais sobre a promissória"
              disabled={isLoading}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                "Criar Promissória"
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
