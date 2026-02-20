"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, FileText, CreditCard, DollarSign, TrendingUp, AlertTriangle } from "lucide-react"
import { apiClient } from "@/lib/api-client"
import { CommonUtils } from "@/types/common"
import { StatusCondicional } from "@/types/condicional"

interface DashboardStats {
  totalClientes: number
  totalPromissoriasGeral: number
  totalCondicionaisGeral: number
  valorTotalAberto: number
  valorTotalPago: number
  promissoriasVencidas: number
  condicionaisVencidas: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    carregarEstatisticas()
  }, [])

  const carregarEstatisticas = async () => {
    setIsLoading(true)
    try {

      // =================================================================================
      // ETAPA 1: Buscar a CONTAGEM de TODOS os dados necessários em uma única requisição
      // =================================================================================
      const [
          // Contagens gerais
          clientesResponse,
          promissoriasGeralResponse,
          condicionaisGeralResponse,
          // Contagens para "valorTotalAberto"
          condicionaisAbertasCountResponse,
          promissoriasPendentesCountResponse,
          promissoriasAtrasadasCountResponse,
          // Contagem para "condicionaisVencidas"
          condicionaisVencidasCountResponse,
      ] = await Promise.all([
          // Gerais (para totais e 'valorTotalPago')
          apiClient.listarClientes(undefined, undefined, undefined, undefined, 1),
          apiClient.listarTodasPromissorias({}, 0, 1),
          apiClient.listarTodasCondicionais(undefined, undefined, 0, 1),
          // Específicas
          apiClient.listarTodasCondicionais(StatusCondicional.ABERTA, undefined, 0, 1),
          apiClient.listarTodasPromissorias({ status: 'PENDENTE' }, 0, 1),
          apiClient.listarTodasPromissorias({ status: 'ATRASADA' }, 0, 1),
          apiClient.listarTodasCondicionais(StatusCondicional.VENCIDA, undefined, 0, 1),
      ]);

      // Extraindo todas as contagens necessárias
      const totalClientes = clientesResponse.data?.totalElements || 0;
      const totalPromissoriasGeral = promissoriasGeralResponse.data?.totalElements || 0;
      const totalCondicionaisGeral = condicionaisGeralResponse.data?.totalElements || 0;

      const totalCondicionaisAbertas = condicionaisAbertasCountResponse.data?.totalElements || 0;
      const totalPromissoriasPendentes = promissoriasPendentesCountResponse.data?.totalElements || 0;
      const totalPromissoriasAtrasadas = promissoriasAtrasadasCountResponse.data?.totalElements || 0;
      const totalCondicionaisVencidas = condicionaisVencidasCountResponse.data?.totalElements || 0;

      // =================================================================================
      // ETAPA 2: Buscar as LISTAS COMPLETAS necessárias para os cálculos de SOMA
      // =================================================================================
      const [
          // Lista para 'valorTotalPago' (todas as promissórias)
          listaCompletaPromissoriasResponse,
          // Listas para 'valorTotalAberto'
          listaCondicionaisAbertasResponse,
          listaPromissoriasPendentesResponse,
          listaPromissoriasAtrasadasResponse,
          listaCondicionaisVencidasResponse
      ] = await Promise.all([
          // Para 'valorTotalPago'
          totalPromissoriasGeral > 0
              ? apiClient.listarTodasPromissorias({}, 0, totalPromissoriasGeral)
              : Promise.resolve(null),
          // Para 'valorTotalAberto'
          totalCondicionaisAbertas > 0
              ? apiClient.listarTodasCondicionais(StatusCondicional.ABERTA, undefined, 0, totalCondicionaisAbertas)
              : Promise.resolve(null),
          totalPromissoriasPendentes > 0
              ? apiClient.listarTodasPromissorias({ status: 'PENDENTE' }, 0, totalPromissoriasPendentes)
              : Promise.resolve(null),
          totalPromissoriasAtrasadas > 0
              ? apiClient.listarTodasPromissorias({ status: 'ATRASADA' }, 0, totalPromissoriasAtrasadas)
              : Promise.resolve(null),
          totalCondicionaisVencidas > 0
              ? apiClient.listarTodasCondicionais(StatusCondicional.VENCIDA, undefined, 0, totalCondicionaisVencidas)
              : Promise.resolve(null),
      ]);

      // =================================================================================
      // ETAPA 3: Calcular TODAS as estatísticas e substituir as simulações
      // =================================================================================

      // --- Para 'valorTotalAberto' ---
      const listaCondicionaisAbertas = listaCondicionaisAbertasResponse?.data?.content || [];
      const listaCondicionaisVencidas = listaCondicionaisVencidasResponse?.data?.content || [];
      const todasCondicionaisAbertas = [...listaCondicionaisAbertas, ...listaCondicionaisVencidas];
      const totalValorCondicionaisAbertos = todasCondicionaisAbertas.reduce((soma, item) => soma + item.valorTotal, 0);

      const listaPromissoriasPendentes = listaPromissoriasPendentesResponse?.data?.content || [];
      const listaPromissoriasAtrasadas = listaPromissoriasAtrasadasResponse?.data?.content || [];
      const todasPromissoriasAbertas = [...listaPromissoriasPendentes, ...listaPromissoriasAtrasadas];
      const totalValorPromissoriasAbertas = todasPromissoriasAbertas.reduce((soma, item) => soma + (item.valorTotal - item.valorPago), 0);
      
      const valorTotalAberto = totalValorCondicionaisAbertos + totalValorPromissoriasAbertas;

      // --- Para 'valorTotalPago' ---
      const listaCompletaPromissorias = listaCompletaPromissoriasResponse?.data?.content || [];
      const valorTotalPago = listaCompletaPromissorias.reduce((soma, item) => soma + item.valorPago, 0);

      // --- Para 'promissoriasVencidas' ---
      // Simplesmente usamos a contagem que já buscamos na Etapa 1.
      const promissoriasVencidas = totalPromissoriasAtrasadas;

      // --- Para 'condicionaisVencidas' ---
      // Simplesmente usamos a contagem que já buscamos na Etapa 1.
      const condicionaisVencidas = totalCondicionaisVencidas;

      // =================================================================================
      // FINAL: Agora você tem todas as variáveis com dados reais!
      // =================================================================================
      console.log({
          valorTotalAberto,
          valorTotalPago,
          promissoriasVencidas,
          condicionaisVencidas
      });

      setStats({
        totalClientes,
        totalPromissoriasGeral,
        totalCondicionaisGeral,
        valorTotalAberto,
        valorTotalPago,
        promissoriasVencidas,
        condicionaisVencidas,
      })
    } catch (error) {
      console.error("Erro ao carregar estatísticas:", error)
    } finally {
      setIsLoading(false)
    }
  }

  // ==================== COMPONENTE DE ESTATÍSTICAS ====================
  const StatCard = ({
    title,
    value,
    description,
    icon: Icon,
    variant = "default",
  }: {
    title: string
    value: string | number
    description: string
    icon: any
    variant?: "default" | "success" | "warning" | "destructive"
  }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )

  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
            <div className="space-y-6">
              {/* Header */}
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">Visão geral do sistema de gestão</p>
              </div>

              {/* Cards de Estatísticas */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {isLoading ? (
                  <>
                  {[...Array(4)].map((_, i) => (
                    <Card key={`skeleton-${i}`}>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <Skeleton className="h-4 w-[100px]" />
                        <Skeleton className="h-4 w-4" />
                      </CardHeader>
                      <CardContent>
                        <Skeleton className="h-8 w-[60px] mb-2" />
                        <Skeleton className="h-3 w-[120px]" />
                      </CardContent>
                    </Card>
                  ))}
                  </>
                ) : (
                  <>
                    <StatCard
                      title="Total de Clientes"
                      value={stats?.totalClientes || 0}
                      description="Clientes cadastrados"
                      icon={Users}
                    />
                    <StatCard
                      title="Promissórias Ativas"
                      value={stats?.totalPromissoriasGeral || 0}
                      description="Promissórias em aberto"
                      icon={FileText}
                    />
                    <StatCard
                      title="Condicionais Abertas"
                      value={stats?.totalCondicionaisGeral || 0}
                      description="Condicionais em andamento"
                      icon={CreditCard}
                    />
                    <StatCard
                      title="Valor Total em Aberto"
                      value={CommonUtils.formatarMoeda(stats?.valorTotalAberto || 0)}
                      description="Valor a receber"
                      icon={DollarSign}
                    />
                  </>
                )}
              </div>

              {/* Cards de Resumo */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" />
                      Resumo Financeiro
                    </CardTitle>
                    <CardDescription>Valores totais do sistema</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {isLoading ? (
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Valor em Aberto:</span>
                          <span className="font-medium">{CommonUtils.formatarMoeda(stats?.valorTotalAberto || 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Valor Pago:</span>
                          <span className="font-medium text-green-600">
                            {CommonUtils.formatarMoeda(stats?.valorTotalPago || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Taxa de Recebimento:</span>
                          <Badge variant="outline">
                            {stats?.valorTotalAberto
                              ? Math.round(
                                  ((stats.valorTotalPago || 0) / (stats.valorTotalAberto + stats.valorTotalPago)) * 100,
                                )
                              : 0}
                            %
                          </Badge>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5" />
                      Alertas e Pendências
                    </CardTitle>
                    <CardDescription>Itens que requerem atenção</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {isLoading ? (
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Promissórias Vencidas:</span>
                          <Badge variant={stats?.promissoriasVencidas ? "destructive" : "secondary"}>
                            {stats?.promissoriasVencidas || 0}
                          </Badge>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Condicionais Vencidas:</span>
                          <Badge variant={stats?.condicionaisVencidas ? "destructive" : "secondary"}>
                            {stats?.condicionaisVencidas || 0}
                          </Badge>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Status Geral:</span>
                          <Badge
                            variant={
                              (stats?.promissoriasVencidas || 0) + (stats?.condicionaisVencidas || 0) > 0
                                ? "destructive"
                                : "default"
                            }
                          >
                            {(stats?.promissoriasVencidas || 0) + (stats?.condicionaisVencidas || 0) > 0
                              ? "Atenção Necessária"
                              : "Tudo em Dia"}
                          </Badge>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Ações Rápidas</CardTitle>
                    <CardDescription>Acesso rápido às principais funcionalidades</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="grid gap-2">
                      <a
                        href="/clientes"
                        className="flex items-center gap-2 p-2 rounded-md hover:bg-muted transition-colors"
                      >
                        <Users className="h-4 w-4" />
                        <span className="text-sm">Gerenciar Clientes</span>
                      </a>
                      <a
                        href="/promissorias"
                        className="flex items-center gap-2 p-2 rounded-md hover:bg-muted transition-colors"
                      >
                        <FileText className="h-4 w-4" />
                        <span className="text-sm">Ver Promissórias</span>
                      </a>
                      <a
                        href="/condicionais"
                        className="flex items-center gap-2 p-2 rounded-md hover:bg-muted transition-colors"
                      >
                        <CreditCard className="h-4 w-4" />
                        <span className="text-sm">Ver Condicionais</span>
                      </a>
                      <a
                        href="/pagamentos"
                        className="flex items-center gap-2 p-2 rounded-md hover:bg-muted transition-colors"
                      >
                        <DollarSign className="h-4 w-4" />
                        <span className="text-sm">Registrar Pagamento</span>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
