import type { BigDecimal, Page } from "./common"

/**
 * Tipos de pagamento disponíveis
 */
export const TipoPagamento = {
  DINHEIRO: "DINHEIRO",
  PIX: "PIX",
  CARTAO_DEBITO: "CARTAO_DEBITO",
  CARTAO_CREDITO: "CARTAO_CREDITO",
  ESTORNO: "ESTORNO",
} as const

export type TipoPagamento = typeof TipoPagamento[keyof typeof TipoPagamento]

/**
 * Status dos pagamentos
 */
export const StatusPagamento = {
  CONFIRMADO: "CONFIRMADO",
  PENDENTE: "PENDENTE",
  CANCELADO: "CANCELADO",
} as const

export type StatusPagamento = typeof StatusPagamento[keyof typeof StatusPagamento]

/**
 * Request para registrar um novo pagamento
 */
export interface PagamentoRequestDTO {
  parcelaId: string
  usuarioId: string
  valor: BigDecimal
  tipo: TipoPagamento
  dataPagamento: string // Instant
  observacoes: string
}

/**
 * Request para estornar um pagamento
 */
export interface EstornoRequestDTO {
  usuarioId: string
}

/**
 * Request para distribuir pagamento por cliente
 */
export interface DistribuirPagamentoRequestDTO {
  clienteId: string
  usuarioId: string
  valor: BigDecimal
  tipo: TipoPagamento
  dataPagamento: string // Instant
  observacoes: string
}

/**
 * Response de pagamento
 */
export interface PagamentoResponseDTO {
  id: string
  parcelaId: string
  nomeCliente: string
  clienteId: string
  promissoriaId: string
  nomeUsuario: string
  valor: BigDecimal
  tipo: TipoPagamento
  dataPagamento: string // Instant
  observacoes: string
  estornado: boolean
  pagamentoOriginalId?: string
  createdAt: string
}

/**
 * Parâmetros para busca de pagamentos
 */
export interface BuscarPagamentosParams {
  nomeCliente?: string
  tipo?: TipoPagamento | "TODOS"
  status?: StatusPagamento
  dataPagamentoDe?: string
  dataPagamentoAte?: string
  valorMinimo?: number
  valorMaximo?: number
  page?: number
  size?: number
  sort?: string
}

/**
 * Response paginada de pagamentos
 */
export type PaginaPagamentos = Page<PagamentoResponseDTO>

export type Pagamento = PagamentoResponseDTO

/**
 * Utilitários para pagamentos
 */
export const PagamentoUtils = {
  /**
   * Converte tipo de pagamento para string legível
   */
  tipoToString: (tipo: TipoPagamento): string => {
    switch (tipo) {
      case TipoPagamento.DINHEIRO:
        return "Dinheiro"
      case TipoPagamento.PIX:
        return "PIX"
      case TipoPagamento.CARTAO_CREDITO:
        return "Cartão de Crédito"
      case TipoPagamento.CARTAO_DEBITO:
        return "Cartão de Débito"
      case TipoPagamento.ESTORNO:
        return "Estorno"
      default:
        return tipo
    }
  },

  /**
   * Lista todos os tipos de pagamento (exceto estorno)
   */
  listarTipos: (): TipoPagamento[] => {
    return [
      TipoPagamento.DINHEIRO,
      TipoPagamento.PIX,
      TipoPagamento.CARTAO_CREDITO,
      TipoPagamento.CARTAO_DEBITO,
    ]
  },

  /**
   * Formata valor para exibição
   */
  formatarValor: (valor: BigDecimal | undefined | null): string => {
    if (!valor) return "R$ 0,00"
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number(valor))
  },

  /**
   * Formata data para exibição
   */
  formatarData: (data: string): string => {
    return new Date(data).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  },

  /**
   * Formata data e hora para exibição
   */
  formatarDataHora: (data: string): string => {
    return new Date(data).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  },

  /**
   * Calcula total de uma lista de pagamentos
   */
  calcularTotal: (pagamentos: PagamentoResponseDTO[]): number => {
    return pagamentos
      .filter((p) => !p.estornado)
      .reduce((total, p) => total + Number(p.valor), 0)
  },
}
