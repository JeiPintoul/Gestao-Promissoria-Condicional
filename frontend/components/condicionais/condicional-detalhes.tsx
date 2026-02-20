"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AdicionarItensForm } from "./adicionar-itens-form"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, ArrowLeft, Edit, Calendar, DollarSign, User, Package, CheckCircle, Trash2 } from "lucide-react"
import { apiClient } from "@/lib/api-client"
import { formatarData, parseDataLocal } from "@/lib/format-utils"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { DeleteConfirmDialog } from "../ui/delete-confirm-dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type {
  CondicionalResponseDTO,
  ItemResponseDTO,
  FinalizarCondicionalRequestDTO,
  StatusCondicional,
  StatusItem
} from "@/types/condicional"

interface CondicionalDetalhesProps {
  condicionalId: string
}

const STATUS_LABELS: Record<StatusCondicional, string> = {
  ABERTA: "Aberta",
  FINALIZADA: "Finalizada",
  VENCIDA: "Vencida",
}

const STATUS_VARIANTS: Record<StatusCondicional, "secondary" | "default" | "destructive"> = {
  ABERTA: "secondary",
  FINALIZADA: "default",
  VENCIDA: "destructive",
}

const ITEM_STATUS_LABELS: Record<StatusItem, string> = {
  COM_CLIENTE: "Com Cliente",
  DEVOLVIDO: "Devolvido",
  VENDIDO: "Vendido",
}

const ITEM_STATUS_VARIANTS: Record<StatusItem, "secondary" | "outline" | "default"> = {
  COM_CLIENTE: "secondary",
  DEVOLVIDO: "outline",
  VENDIDO: "default",
}

// Usa parseDataLocal e formatarData centralizados do format-utils

export function CondicionalDetalhes({ condicionalId }: Readonly<CondicionalDetalhesProps>) {
  const [condicional, setCondicional] = useState<CondicionalResponseDTO | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showFinalizacao, setShowFinalizacao] = useState(false)
  const [showAdicionarItem, setShowAdicionarItem] = useState(false)
  const [itensVendidos, setItensVendidos] = useState<string[]>([])
  const [numeroParcelas, setNumeroParcelas] = useState(1)
  const [intervaloEntreParcelas, setIntervaloEntreParcelas] = useState(30)
  const [usarIntervalosPersonalizados, setUsarIntervalosPersonalizados] = useState(false)
  const [intervalosPorParcela, setIntervalosPorParcela] = useState<number[]>([30])
  const [isFinalizando, setIsFinalizando] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const router = useRouter()

  const carregarDados = async () => {
    setIsLoading(true)
    setError("")

    try {
      const [condicionalResponse, configuracoesResponse] = await Promise.all([
        apiClient.buscarCondicionalPorId(condicionalId),
        apiClient.obterConfiguracoes()
      ])

      if (condicionalResponse.error) {
        setError(condicionalResponse.error)
      } else if (condicionalResponse.data) {
        setCondicional(condicionalResponse.data)
      }

      if (configuracoesResponse.data) {
        setNumeroParcelas(configuracoesResponse.data.parcelasPadrao)
        // Implementação futura do parcelamento travado
        // setParcelamentoTravado(configuracoesResponse.data.parcelamentoTravado)
      }
    } catch (error: unknown) {
      console.error('Erro ao carregar dados:', error);
      setError("Erro ao carregar dados")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarDados()
  }, [condicionalId])

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value)
  }

  // formatDate agora usa a função centralizada
  const formatDate = formatarData

  const handleItemVendidoChange = (itemId: string, novoStatus: boolean) => {
    setItensVendidos((prev) => 
      novoStatus 
        ? [...prev, itemId]
        : prev.filter((id) => id !== itemId)
    )
  }

  const calcularValorVendido = () => {
    if (!condicional) return 0
    return condicional.itens
      .filter((item: ItemResponseDTO) => itensVendidos.includes(item.id))
      .reduce((total: number, item: ItemResponseDTO) => total + Number(item.valorTotal), 0)
  }

  const handleFinalizar = async () => {
    if (!condicional) return

    setIsFinalizando(true)
    setError("")

    try {
      const dados: FinalizarCondicionalRequestDTO = {
        idsItensVendidos: itensVendidos,
        numeroDeParcelas: numeroParcelas,
        intervaloEntreParcelas: intervaloEntreParcelas,
        ...(usarIntervalosPersonalizados && { intervalosPorParcela }),
      }

      const response = await apiClient.finalizarEConverter(condicional.id, dados)

      if (response.error) {
        setError(response.error)
      } else {
        // Recarregar dados da condicional
        await carregarDados()
        setShowFinalizacao(false)
        setItensVendidos([])
        setNumeroParcelas(1)
        setIntervaloEntreParcelas(30)

        if (response.data) {
          // Se uma promissória foi gerada, mostrar opção de visualizar
          const confirmar = confirm(
            "Condicional finalizada com sucesso! Uma promissória foi gerada. Deseja visualizá-la?",
          )
          if (confirmar) {
            router.push(`/promissorias/${response.data.id}`)
          }
        }
      }
    } catch (error: unknown) {
      console.error('Erro ao finalizar condicional:', error);
      setError("Erro ao finalizar condicional")
    } finally {
      setIsFinalizando(false)
    }
  }

  const isVencida = (dataLimite: string) => {
    const limite = parseDataLocal(dataLimite)
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0) // zera horas para comparar só a data
    // Compara os timestamps para garantir a precisão
    return limite.getTime() < hoje.getTime()
  }

  const calcularItensExclusao = () => {
    if (!condicional) return []
    
    const items: string[] = []
    
    // Condicional
    items.push(`Condicional ${condicional.id.slice(-8)}`)
    
    // Items da condicional
    if (condicional.itens && condicional.itens.length > 0) {
      items.push(`${condicional.itens.length} ${condicional.itens.length === 1 ? 'item' : 'itens'} da condicional`)
    }
    
    // Promissória gerada
    if (condicional.promissoriaGeradaId) {
      items.push(`Promissória gerada (${condicional.promissoriaGeradaId.slice(-8)})`)
      items.push(`Todas as parcelas da promissória gerada`)
      items.push(`Todos os pagamentos vinculados às parcelas`)
    }
    
    return items
  }

  const handleDeleteConfirm = async () => {
    if (!condicional) return
    
    setIsDeleting(true)
    try {
      const response = await apiClient.deletarCondicional(condicional.id)
      if (response.success) {
        toast.success('Condicional excluída com sucesso')
        router.push('/condicionais')
      } else {
        toast.error(response.error || 'Erro ao excluir condicional')
      }
    } catch (error) {
      console.error('Erro ao excluir condicional:', error)
      toast.error('Erro ao excluir condicional')
    } finally {
      setIsDeleting(false)
      setShowDeleteDialog(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  if (!condicional) {
    return (
      <Alert>
        <AlertDescription>Condicional não encontrada</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push("/condicionais")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Condicional #{condicional.id.slice(-8)}</h1>
            <p className="text-muted-foreground">
              <Badge variant={STATUS_VARIANTS[condicional.status]}>{STATUS_LABELS[condicional.status]}</Badge>
              {isVencida(condicional.dataLimiteDevolucao) && condicional.status === "ABERTA" && (
                <Badge variant="destructive" className="ml-2">
                  Vencida
                </Badge>
              )}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {(condicional.status === "ABERTA" || condicional.status === "VENCIDA") && (
            <>
              <Button variant="outline" onClick={() => setShowAdicionarItem(true)}>
                <Package className="h-4 w-4 mr-2" />
                Adicionar Item
              </Button>
              <Button variant="outline" onClick={() => setShowFinalizacao(!showFinalizacao)}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Finalizar
              </Button>
              <Button onClick={() => router.push(`/condicionais/${condicional.id}/editar`)}>
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </Button>
            </>
          )}
          <Button 
            variant="destructive" 
            onClick={() => setShowDeleteDialog(true)}
            disabled={isDeleting}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir
          </Button>
          <Button onClick={async () => {
            try {
              const payload: any = {}
              // client data
              if (condicional.clienteId) {
                const cli = await apiClient.buscarClientePorId(condicional.clienteId)
                if (cli.success && cli.data) {
                  const c: any = cli.data
                  payload.emitenteCliente = c.nome || ''
                  payload.cpfCnpjCliente = c.cpf || c.cnpj || ''
                  payload.enderecoCliente = c.endereco || ''
                  if (c.telefone) payload.telefoneCliente = c.telefone
                  if (c.telefone2) payload.telefoneCliente2 = c.telefone2
                }
              }
              // condicional totals and items
              payload.totalCondicional = String(condicional.valorTotal ?? '')
              payload.items = (condicional.itens || []).map((it: any) => ({
                qtd: String(it.quantidade ?? it.qtd ?? 1),
                descricao: it.descricaoProduto || it.descricao || '',
                precoUnit: String(it.valorUnitario ?? it.precoUnit ?? it.valorUnit ?? 0),
                total: String(it.valorTotal ?? ((it.valorUnitario ?? it.precoUnit ?? 0) * (it.quantidade ?? it.qtd ?? 1)))
              }))
              // if condicional already has a promissoria, fetch and include its values
              if (condicional.promissoriaGeradaId) {
                const pResp = await apiClient.buscarPromissoriaPorId(condicional.promissoriaGeradaId)
                if (pResp.success && pResp.data) {
                  const p: any = pResp.data
                  payload.numeroPromissoria = p.sequencial ?? p.id
                  payload.valorPromissoria = String(p.valorTotal ?? p.valorTotal)
                  payload.valorExtensoPromissoria = p.descricao || p.observacoes || ''
                  if (p.parcelas && p.parcelas.length > 0) {
                    for (let i = 0; i < Math.min(3, p.parcelas.length); i++) {
                      const parc = p.parcelas[i]
                      if (!parc) continue
                      const d = parc.dataVencimento ? new Date(parc.dataVencimento) : null
                      const idx = i + 1
                      if (d) {
                        payload[`v${idx}_dia`] = String(d.getDate())
                        payload[`v${idx}_mes`] = String(d.getMonth() + 1)
                        payload[`v${idx}_ano`] = String(d.getFullYear())
                      }
                      payload[`v${idx}_valor`] = String(parc.valor ?? parc.valorParcela ?? parc.valor)
                    }
                  }
                }
              }

              // Instead of sending to backend, save payload for Relatorios form review
              sessionStorage.setItem('report_prefill', JSON.stringify(payload))
              router.push('/relatorios')
            } catch (err) {
              console.error('Erro imprimir condicional', err)
              alert('Erro ao preparar relatório: ' + (err instanceof Error ? err.message : ''))
            }
          }}>
            Imprimir
          </Button>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(condicional.valorTotal)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Itens</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{condicional.itens.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Data Limite</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold">{formatDate(condicional.dataLimiteDevolucao)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Informações Gerais */}
      <Card>
        <CardHeader>
          <CardTitle>Informações Gerais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Cliente:</span>
              </div>
              <Button
                variant="link"
                className="p-0 h-auto"
                onClick={() => router.push(`/clientes/${condicional.clienteId}`)}
              >
                {condicional.nomeCliente}
              </Button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Data de Retirada:</span>
              </div>
              <p>{formatDate(condicional.dataRetirada)}</p>
            </div>
          </div>

          {condicional.promissoriaGeradaId && (
            <div className="space-y-2">
              <span className="font-medium">Promissória Gerada:</span>
              <Button
                variant="link"
                className="p-0 h-auto"
                onClick={() => router.push(`/promissorias/${condicional.promissoriaGeradaId}`)}
              >
                Ver promissória #{condicional.promissoriaGeradaId.slice(-8)}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Finalização */}
      {showFinalizacao && (condicional.status === "ABERTA" || condicional.status === "VENCIDA") && (
        <Card>
          <CardHeader>
            <CardTitle>Finalizar Condicional</CardTitle>
            <CardDescription>Selecione os itens que foram vendidos e defina o número de parcelas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Itens Vendidos</Label>
              <div className="space-y-2">
                {condicional.itens.map((item) => (
                  <div key={item.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`item-${item.id}`}
                      checked={itensVendidos.includes(item.id)}
                      onCheckedChange={(checked) => handleItemVendidoChange(item.id, checked as boolean)}
                    />
                    <Label htmlFor={`item-${item.id}`} className="flex-1">
                      {item.descricaoProduto} ({item.quantidade}x) - {formatCurrency(item.valorTotal)}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="numeroParcelas">Número de Parcelas</Label>
              <Input
                id="numeroParcelas"
                type="number"
                min="1"
                value={numeroParcelas}
                onChange={(e) => {
                  const novoNumero = Number.parseInt(e.target.value) || 1
                  setNumeroParcelas(novoNumero)
                  if (usarIntervalosPersonalizados) {
                    const novosIntervalos = Array.from({ length: novoNumero }, (_, i) => {
                      if (i < intervalosPorParcela.length) {
                        return intervalosPorParcela[i]
                      }
                      const ultimoIntervalo = intervalosPorParcela[intervalosPorParcela.length - 1] || 30
                      return ultimoIntervalo + 30
                    })
                    setIntervalosPorParcela(novosIntervalos)
                  }
                }}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="intervaloEntreParcelas">Intervalo entre Parcelas</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const novoEstado = !usarIntervalosPersonalizados
                    setUsarIntervalosPersonalizados(novoEstado)
                    if (novoEstado) {
                      const intervalos = Array.from({ length: numeroParcelas }, (_, i) => (i + 1) * intervaloEntreParcelas)
                      setIntervalosPorParcela(intervalos)
                    }
                  }}
                >
                  {usarIntervalosPersonalizados ? "Usar Intervalo Único" : "Personalizar Intervalos"}
                </Button>
              </div>
              {!usarIntervalosPersonalizados ? (
                <>
                  <Input
                    id="intervaloEntreParcelas"
                    type="number"
                    min="1"
                    value={intervaloEntreParcelas}
                    onChange={(e) => setIntervaloEntreParcelas(Number.parseInt(e.target.value) || 30)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Número de dias entre cada parcela. Padrão: 30 dias.
                  </p>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Defina quantos dias após a emissão cada parcela vence (valores acumulativos).
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {Array.from({ length: numeroParcelas }, (_, i) => (
                      <div key={i} className="space-y-1">
                        <Label htmlFor={`intervalo-${i}`} className="text-xs">
                          Parcela {i + 1}
                        </Label>
                        <Input
                          id={`intervalo-${i}`}
                          type="number"
                          min={i === 0 ? 1 : intervalosPorParcela[i - 1] + 1}
                          value={intervalosPorParcela[i] || 30}
                          onChange={(e) => {
                            const valor = Number.parseInt(e.target.value) || 1
                            const novosIntervalos = [...intervalosPorParcela]
                            novosIntervalos[i] = valor
                            setIntervalosPorParcela(novosIntervalos)
                          }}
                          className="h-8"
                        />
                        <p className="text-xs text-muted-foreground">
                          {new Date(Date.now() + intervalosPorParcela[i] * 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-medium">Valor Total dos Itens Vendidos:</span>
                <span className="text-lg font-bold text-green-600">{formatCurrency(calcularValorVendido())}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={async () => {
                // Allow finalizing even with no items selected (UX confirmation)
                if (itensVendidos.length === 0) {
                  const ok = confirm('Nenhum item selecionado. Deseja finalizar a condicional mesmo assim?');
                  if (!ok) return;
                }
                await handleFinalizar()
              }} disabled={isFinalizando}>
                {isFinalizando ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Finalizando...
                  </>
                ) : (
                  "Finalizar Condicional"
                )}
              </Button>
              <Button variant="outline" onClick={() => setShowFinalizacao(false)} disabled={isFinalizando}>
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Itens */}
      <Card>
        <CardHeader>
          <CardTitle>Itens ({condicional.itens.length})</CardTitle>
          <CardDescription>Lista de itens da condicional</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Qtd</TableHead>
                  <TableHead>Valor Unit.</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {condicional.itens.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.descricaoProduto}</TableCell>
                    <TableCell>{item.codigoProduto}</TableCell>
                    <TableCell>{item.quantidade}</TableCell>
                    <TableCell>{formatCurrency(item.valorUnitario)}</TableCell>
                    <TableCell>{formatCurrency(item.valorTotal)}</TableCell>
                    <TableCell>
                      <Badge variant={ITEM_STATUS_VARIANTS[item.status]}>{ITEM_STATUS_LABELS[item.status]}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modal para adicionar itens */}
      {showAdicionarItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">Adicionar Item</h3>
              <Button
                variant="outline"
                onClick={() => setShowAdicionarItem(false)}
              >
                Fechar
              </Button>
            </div>
            <div className="p-4">
              <AdicionarItensForm
                condicionalId={condicional.id}
                onSuccess={() => {
                  setShowAdicionarItem(false)
                  carregarDados()
                }}
              />
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={handleDeleteConfirm}
        title="Excluir Condicional?"
        description="Esta ação irá excluir permanentemente esta condicional e todos os dados relacionados:"
        itemsToDelete={calcularItensExclusao()}
        isLoading={isDeleting}
      />
    </div>
  )
}
