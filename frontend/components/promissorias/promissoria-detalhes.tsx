"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, ArrowLeft, Edit, Calendar, DollarSign, FileText, User, Eye, Trash2 } from "lucide-react"
import type { PromissoriaResponseDTO, StatusPromissoria, ParcelaResponseDTO } from "@/types/promissoria"
import { apiClient } from "@/lib/api-client"
import { formatarData } from "@/lib/format-utils"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

// Importar os novos componentes no início do arquivo
import { PagamentoForm } from "../pagamentos/pagamento-form"
import { HistoricoPagamentos } from "../pagamentos/historico-pagamentos"
import { DistribuirPagamentoForm } from "../pagamentos/distribuir-pagamento-form"
import { DeleteConfirmDialog } from "../ui/delete-confirm-dialog"

interface PromissoriaDetalhesProps {
  promissoriaId: string
}

import { PromissoriaUtils } from "@/types/promissoria"

export function PromissoriaDetalhes({ promissoriaId }: Readonly<PromissoriaDetalhesProps>) {
  const [promissoria, setPromissoria] = useState<PromissoriaResponseDTO | null>(null)
  const [cliente, setCliente] = useState<{ nome: string } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingCliente, setIsLoadingCliente] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const renderClienteContent = () => {
    if (isLoadingCliente) {
      return (
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Carregando dados do cliente...</span>
        </div>
      )
    }

    if (cliente && promissoria) {
      return (
        <>
          <div className="text-lg font-medium">{cliente.nome}</div>
          <Button
            variant="link"
            className="p-0 h-auto"
            onClick={() => router.push(`/clientes/${promissoria.clienteId}`)}
          >
            Ver detalhes completos do cliente
          </Button>
        </>
      )
    }

    return <div className="text-sm text-muted-foreground">Cliente não encontrado</div>
  }

  // Adicionar estados para controlar os modais de pagamento
  const [showPagamentoForm, setShowPagamentoForm] = useState(false)
  const [showDistribuirForm, setShowDistribuirForm] = useState(false)
  const [showHistorico, setShowHistorico] = useState(false)
  const [parcelaSelecionada, setParcelaSelecionada] = useState<ParcelaResponseDTO | null>(null)
  
  // Estados para exclusão
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const carregarPromissoria = async () => {
    setIsLoading(true)
    setError("")

    try {
      const response = await apiClient.buscarPromissoriaPorId(promissoriaId)

      if (response.error) {
        setError(response.error)
        return
      }
      
      if (response.data) {
        setPromissoria(response.data)
        
        if (response.data.clienteId) {
          setIsLoadingCliente(true)
          try {
            const clienteResponse = await apiClient.buscarClientePorId(response.data.clienteId)
            if (clienteResponse.data) {
              setCliente(clienteResponse.data)
            }
          } catch (clienteErr) {
            console.error("Erro ao carregar dados do cliente:", clienteErr)
          } finally {
            setIsLoadingCliente(false)
          }
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Erro ao carregar dados da promissória"
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    carregarPromissoria()
  }, [promissoriaId])

  const formatCurrency = (value: number | bigint | string | null | undefined) => {
    if (value === null || value === undefined) return "R$ 0,00"
    const numericValue = typeof value === 'string' ? Number(value) : value
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number(numericValue))
  }

  // Usa a função formatarData centralizada do format-utils

  const calcularProgresso = () => {
    if (!promissoria) return 0
    const valorPago = Number(promissoria.valorPago)
    const valorTotal = Number(promissoria.valorTotal)
    return valorTotal > 0 ? (valorPago / valorTotal) * 100 : 0
  }

  // Adicionar função para lidar com sucesso do pagamento
  const handlePagamentoSuccess = () => {
    setShowPagamentoForm(false)
    setShowDistribuirForm(false)
    setShowHistorico(false)
    setParcelaSelecionada(null)
    carregarPromissoria() // Recarregar dados
  }

  // Função para calcular itens que serão excluídos
  const calcularItensExclusao = () => {
    if (!promissoria) return []
    
    const itens: string[] = []
    itens.push(`Promissória #${promissoria.sequencial ?? promissoria.id.slice(-8)}`)
    
    if (promissoria.parcelas && promissoria.parcelas.length > 0) {
      itens.push(`${promissoria.parcelas.length} parcela(s)`)
    }
    
    // Conta quantos pagamentos existem
    let totalPagamentos = 0
    if (promissoria.parcelas) {
      promissoria.parcelas.forEach(parcela => {
        if (parcela.valorPago && Number(parcela.valorPago) > 0) {
          totalPagamentos++
        }
      })
    }
    if (totalPagamentos > 0) {
      itens.push(`${totalPagamentos} pagamento(s) registrado(s)`)
    }
    
    if (promissoria.itens && promissoria.itens.length > 0) {
      itens.push(`${promissoria.itens.length} item(ns) vinculado(s)`)
    }
    
    // Verifica se foi gerada de condicional (baseado nas observações)
    const desc = (promissoria.observacoes || '').toString()
    if (desc.match(/condicional/i)) {
      itens.push('A condicional de origem será resetada')
    }
    
    return itens
  }

  // Função para confirmar e executar exclusão
  const handleDeleteConfirm = async () => {
    if (!promissoria) return
    
    setIsDeleting(true)
    try {
      const response = await apiClient.deletarPromissoria(promissoria.id)
      
      if (response.success) {
        toast.success('Promissória excluída com sucesso!')
        router.push('/promissorias')
      } else {
        toast.error(response.error || 'Erro ao excluir promissória')
      }
    } catch (error) {
      toast.error('Erro ao excluir promissória')
      console.error('Erro:', error)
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

  if (!promissoria) {
    return (
      <Alert>
        <AlertDescription>Promissória não encontrada</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push("/promissorias")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Promissória #{promissoria.sequencial ?? promissoria.id.slice(-8)}</h1>
            <div className="text-muted-foreground">
              <Badge variant={PromissoriaUtils.getStatusVariant(promissoria.status)}>{PromissoriaUtils.statusToString(promissoria.status)}</Badge>
            </div>
          </div>
        </div>
        {/* Na seção de botões do header, adicionar o botão de distribuir pagamento */}
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowDistribuirForm(true)}>
            <DollarSign className="h-4 w-4 mr-2" />
            Distribuir Pagamento
          </Button>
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
              const payload: any = {};
              // promissoria basic fields
              payload.numeroPromissoria = promissoria.sequencial ?? promissoria.id;
              payload.valorPromissoria = String(promissoria.valorTotal ?? promissoria.valorTotal);
              // Do not prefill valorExtensoPromissoria from observações (it may contain IDs);
              // Let RelatoriosForm compute the extenso from the numeric value.
              // parcelas -> v1/v2/v3
              if (promissoria.parcelas && promissoria.parcelas.length > 0) {
                for (let i = 0; i < Math.min(3, promissoria.parcelas.length); i++) {
                  const p = promissoria.parcelas[i];
                  if (!p) continue;
                  const d = p.dataVencimento ? new Date(p.dataVencimento) : null;
                  const idx = i + 1;
                  if (d) {
                    payload[`v${idx}_dia`] = String(d.getDate());
                    payload[`v${idx}_mes`] = String(d.getMonth() + 1);
                    payload[`v${idx}_ano`] = String(d.getFullYear());
                  }
                  payload[`v${idx}_valor`] = String(p.valor);
                }
              }
              // fetch client details
              if (promissoria.clienteId) {
                const cliResp = await apiClient.buscarClientePorId(promissoria.clienteId)
                if (cliResp.success && cliResp.data) {
                  const c = cliResp.data as any
                  payload.emitenteCliente = c.nome || c.nomeFantasia || ''
                  payload.cpfCnpjCliente = c.cpf || c.cnpj || c.cpfCnpj || ''
                  payload.enderecoCliente = c.endereco || ''
                  if (c.telefone) payload.telefoneCliente = c.telefone
                  if (c.telefone2) payload.telefoneCliente2 = c.telefone2
                }
              }
              
              // Verifica se a promissória possui itens diretamente vinculados (nova estrutura).
              // Caso contrário, tenta buscar da condicional original (legado).
              if (promissoria.itens && promissoria.itens.length > 0) {
                // Usa os itens diretamente da promissória
                payload.totalCondicional = String(promissoria.valorTotal ?? '')
                payload.items = promissoria.itens.map((it: any) => ({
                  qtd: String(it.quantidade ?? 1),
                  descricao: it.descricaoProduto || '',
                  precoUnit: String(it.valorUnitario ?? 0),
                  total: String(it.valorTotal ?? ((it.valorUnitario ?? 0) * (it.quantidade ?? 1)))
                }))
              } else {
                // Fallback: tenta extrair da condicional original (para promissórias antigas)
                const desc = (promissoria.observacoes || '').toString();
                const idMatch = desc.match(/condicional\s*(?:id)?[:#\-\s]*([0-9a-fA-F\-]{6,36})/i)
                if (idMatch && idMatch[1]) {
                  const candidate = idMatch[1].replace(/[^0-9a-fA-F\-]/g, '')
                  try {
                    const condResp = await apiClient.buscarCondicionalPorId(candidate)
                    if (condResp.success && condResp.data) {
                      const cond: any = condResp.data
                      payload.totalCondicional = String(cond.valorTotal ?? '')
                      payload.items = (cond.itens || []).map((it: any) => ({
                        qtd: String(it.quantidade ?? it.qtd ?? 1),
                        descricao: it.descricaoProduto || it.descricao || '',
                        precoUnit: String(it.valorUnitario ?? it.precoUnit ?? it.valorUnit ?? 0),
                        total: String(it.valorTotal ?? ((it.valorUnitario ?? it.precoUnit ?? 0) * (it.quantidade ?? it.qtd ?? 1)))
                      }))
                    }
                  } catch (err) {
                    console.debug('Condicional fetch failed for candidate', candidate, err)
                  }
                }
              }

              // Instead of POSTing, save payload to sessionStorage and navigate to Relatorios form
              sessionStorage.setItem('report_prefill', JSON.stringify(payload))
              router.push('/relatorios')
            } catch (err) {
              console.error('Erro preparar promissoria para impressão', err)
              alert('Erro ao preparar relatório: ' + (err instanceof Error ? err.message : ''))
            }
          }}>
            <Eye className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
          <Button onClick={() => router.push(`/promissorias/${promissoria.id}/editar`)}>
            <Edit className="h-4 w-4 mr-2" />
            Editar
          </Button>
        </div>
      </div>

      {/* Resumo Financeiro */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(promissoria.valorTotal)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Pago</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(promissoria.valorPago)}</div>
            <p className="text-xs text-muted-foreground">{calcularProgresso().toFixed(1)}% do total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Devedor</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(promissoria.valorTotal - promissoria.valorPago)}
            </div>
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
              <div className="ml-6 space-y-1">
                <div className="flex flex-col gap-2">
                  {renderClienteContent()}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Data de Emissão:</span>
              </div>
              <p>{formatarData(promissoria.dataEmissao)}</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Data de Vencimento:</span>
            </div>
            <p>{formatarData(promissoria.dataVencimento)}</p>
          </div>

          {promissoria.observacoes && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Observações:</span>
              </div>
              <p className="text-sm bg-muted p-3 rounded-md">{promissoria.observacoes}</p>
            </div>
          )}

          {/* Itens associados à promissória */}
          {promissoria.itens && promissoria.itens.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Itens Vendidos ({promissoria.itens.length}):</span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead>Código</TableHead>
                      <TableHead className="text-right">Qtd</TableHead>
                      <TableHead className="text-right">Valor Unit.</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {promissoria.itens.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.descricaoProduto}</TableCell>
                        <TableCell>{item.codigoProduto}</TableCell>
                        <TableCell className="text-right">{item.quantidade}</TableCell>
                        <TableCell className="text-right">{formatCurrency(Number(item.valorUnitario))}</TableCell>
                        <TableCell className="text-right">{formatCurrency(Number(item.valorTotal))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Parcelas */}
      <Card>
        <CardHeader>
          <CardTitle>Parcelas ({promissoria.parcelas.length})</CardTitle>
          <CardDescription>Detalhamento das parcelas da promissória</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parcela</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>ValorPago</TableHead>
                  <TableHead>ValorRestante</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead>Data Pagamento</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promissoria.parcelas.map((parcela) => (
                  <TableRow key={parcela.id}>
                    <TableCell className="font-medium">#{parcela.numeroDaParcela}</TableCell>
                    <TableCell>{formatCurrency(Number(parcela.valor))}</TableCell>
                    <TableCell>{formatCurrency(Number(parcela.valorPago) || 0)}</TableCell>
                    <TableCell>{formatCurrency(Number(parcela.valor) - (Number(parcela.valorPago) || 0))}</TableCell>
                    <TableCell>{formatarData(parcela.dataVencimento)}</TableCell>
                    <TableCell>
                      {parcela.dataUltimoPagamento ? formatarData(parcela.dataUltimoPagamento) : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={PromissoriaUtils.getStatusVariant(parcela.status)}>{PromissoriaUtils.statusToString(parcela.status)}</Badge>
                    </TableCell>
                    {/* Na coluna de ações da tabela de parcelas, substituir o conteúdo por: */}
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setParcelaSelecionada(parcela)
                            setShowHistorico(true)
                          }}
                          title="Ver histórico"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {(parcela.status === "PENDENTE" || parcela.status === "ATRASADA") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setParcelaSelecionada(parcela)
                              setShowPagamentoForm(true)
                            }}
                            title="Registrar pagamento"
                          >
                            <DollarSign className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modais de Pagamento */}
      {showPagamentoForm && parcelaSelecionada && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <PagamentoForm
            parcelaId={parcelaSelecionada.id}
            valorParcela={parcelaSelecionada.valor}
            valorPago={parcelaSelecionada.valorPago || 0}
            onSuccess={handlePagamentoSuccess}
            onCancel={() => {
              setShowPagamentoForm(false)
              setParcelaSelecionada(null)
            }}
          />
        </div>
      )}

      {showDistribuirForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <DistribuirPagamentoForm
            clienteId={promissoria.clienteId}
            nomeCliente="Cliente" // Você pode buscar o nome do cliente se necessário
            onSuccess={handlePagamentoSuccess}
            onCancel={() => setShowDistribuirForm(false)}
          />
        </div>
      )}

      {showHistorico && parcelaSelecionada && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-popover text-popover-foreground rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto border shadow-lg">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">Histórico - Parcela #{parcelaSelecionada.numeroDaParcela}</h3>
              <Button
                variant="outline"
                onClick={() => {
                  setShowHistorico(false)
                  setParcelaSelecionada(null)
                }}
              >
                Fechar
              </Button>
            </div>
            <div className="p-4">
              <HistoricoPagamentos parcelaId={parcelaSelecionada.id} onEstornoSuccess={handlePagamentoSuccess} />
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={handleDeleteConfirm}
        title="Excluir Promissória?"
        description="Esta ação irá excluir permanentemente esta promissória e todos os dados relacionados:"
        itemsToDelete={calcularItensExclusao()}
        isLoading={isDeleting}
      />
    </div>
  )
}
