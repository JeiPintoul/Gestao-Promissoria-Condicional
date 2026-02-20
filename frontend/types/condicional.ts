/**
 * Tipos relacionados às condicionais e itens
 * Baseados nos enums e DTOs do backend Spring Boot
 */

import type { BigDecimal } from "./common"

// Enums exatos do backend
export enum StatusCondicional {
  ABERTA = "ABERTA",
  FINALIZADA = "FINALIZADA",
  VENCIDA = "VENCIDA",
}

/**
 * Status de um item (renomeado de StatusItemCondicional para StatusItem).
 * Mantemos o nome antigo como alias para compatibilidade.
 */
export enum StatusItem {
  COM_CLIENTE = "COM_CLIENTE",
  DEVOLVIDO = "DEVOLVIDO",
  VENDIDO = "VENDIDO",
}

/** @deprecated Use StatusItem ao invés */
export const StatusItemCondicional = StatusItem

// DTOs de Request
export interface CondicionalRequestDTO {
  clienteId: string
  dataRetirada: string // LocalDate
  dataLimiteDevolucao: string // LocalDate
  itens: ItemRequestDTO[]
}

export interface CondicionalUpdateRequestDTO {
  dataLimiteDevolucao: string // LocalDate
}

export interface FinalizarCondicionalRequestDTO {
  idsItensVendidos: string[]
  numeroDeParcelas: number
  intervaloEntreParcelas?: number // Intervalo em dias entre cada parcela (opcional, padrão: 30)
  intervalosPorParcela?: number[] // Intervalos personalizados acumulativos por parcela
}

/**
 * DTO para criação de itens (usado em condicionais e promissórias).
 */
export interface ItemRequestDTO {
  descricaoProduto: string
  valorUnitario: BigDecimal
  codigoProduto: string
  quantidade?: number // Padrão: 1
}

/** @deprecated Use ItemRequestDTO ao invés */
export type ItemCondicionalRequestDTO = ItemRequestDTO

// DTOs de Response
export interface CondicionalResponseDTO {
  id: string
  clienteId: string
  nomeCliente: string
  dataRetirada: string
  dataLimiteDevolucao: string
  valorTotal: BigDecimal
  status: StatusCondicional
  itens: ItemResponseDTO[]
  createdAt: string
  updatedAt: string
  promissoriaGeradaId?: string
}

export interface BuscaCondicionalResponseDTO {
  id: string
  clienteId: string
  nomeCliente: string
  dataLimiteDevolucao: string
  valorTotal: BigDecimal
  status: StatusCondicional
}

/**
 * DTO de resposta de itens (usado em condicionais e promissórias).
 */
export interface ItemResponseDTO {
  id: string
  descricaoProduto: string
  valorUnitario: BigDecimal
  codigoProduto: string
  quantidade: number
  valorTotal: BigDecimal
  status: StatusItem
}

/** @deprecated Use ItemResponseDTO ao invés */
export type ItemCondicionalResponseDTO = ItemResponseDTO

// Filtros para busca
export interface CondicionalFilters {
  status?: StatusCondicional | "TODOS"
  dataLimiteAte?: string
}

// Utilitários
export const CondicionalUtils = {
  statusToString: (status: StatusCondicional): string => {
    switch (status) {
      case StatusCondicional.ABERTA:
        return "Aberta"
      case StatusCondicional.FINALIZADA:
        return "Finalizada"
      case StatusCondicional.VENCIDA:
        return "Vencida"
      default:
        return status
    }
  },

  statusItemToString: (status: StatusItem): string => {
    switch (status) {
      case StatusItem.COM_CLIENTE:
        return "Com Cliente"
      case StatusItem.DEVOLVIDO:
        return "Devolvido"
      case StatusItem.VENDIDO:
        return "Vendido"
      default:
        return status
    }
  },

  getStatusVariant: (status: StatusCondicional) => {
    switch (status) {
      case StatusCondicional.ABERTA:
        return "secondary" as const
      case StatusCondicional.FINALIZADA:
        return "default" as const
      case StatusCondicional.VENCIDA:
        return "destructive" as const
      default:
        return "secondary" as const
    }
  },

  formatarData: (data: string): string => {
    return new Date(data).toLocaleDateString("pt-BR")
  },

  formatarValor: (valor: BigDecimal): string => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number.parseFloat(valor.toString()))
  },

  calcularDiasRestantes: (dataLimite: string): number => {
    const hoje = new Date()
    const limite = new Date(dataLimite)
    const diffTime = limite.getTime() - hoje.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  },

  estaVencida: (dataLimite: string): boolean => {
    return CondicionalUtils.calcularDiasRestantes(dataLimite) < 0
  },

  podeAdicionar: (status: StatusCondicional): boolean => {
    return status === StatusCondicional.ABERTA
  },

  podeFinalizar: (status: StatusCondicional): boolean => {
    return status === StatusCondicional.ABERTA
  },
}
