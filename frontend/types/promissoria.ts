/**
 * Tipos relacionados às promissórias
 * Baseados nos enums e DTOs do backend Spring Boot
 */

import type { BigDecimal } from "./common"
import type { ItemRequestDTO, ItemResponseDTO } from "./condicional"

// Enum exato do backend
export enum StatusPromissoria {
  PENDENTE = "PENDENTE",
  PAGA = "PAGA",
  ATRASADA = "ATRASADA",
  PAGA_COM_ATRASO = "PAGA_COM_ATRASO",
}

// DTOs de Request
export interface PromissoriaRequestDTO {
  clienteId: string
  valorTotal?: BigDecimal // Opcional se itens forem fornecidos (será calculado automaticamente)
  dataEmissao: string // LocalDate
  numeroDeParcelas: number
  intervaloEntreParcelas?: number // Intervalo em dias entre cada parcela (opcional, padrão: 30)
  intervalosPorParcela?: number[] // Intervalos entre parcelas consecutivas (acumulativo). Cada valor é o intervalo entre a parcela anterior e a atual
  observacoes: string
  itens?: ItemRequestDTO[] // Lista de itens associados à promissória (opcional)
}

export interface PromissoriaUpdateRequestDTO {
  observacoes: string
  dataVencimento: string // LocalDate
}

// DTOs de Response
export interface PromissoriaResponseDTO {
  id: string
  clienteId: string
  sequencial?: number
  nomeCliente: string
  valorTotal: BigDecimal
  valorPago: BigDecimal
  dataEmissao: string
  dataVencimento: string
  status: StatusPromissoria
  observacoes: string
  parcelas: ParcelaResponseDTO[]
  itens?: ItemResponseDTO[] // Lista de itens associados à promissória (opcional para promissórias antigas)
  createdAt: string
  updatedAt: string
}

export interface BuscaPromissoriaResponseDTO {
  id: string
  clienteId: string
  sequencial?: number
  nomeCliente: string
  valorTotal: BigDecimal
  valorPago: BigDecimal
  dataVencimento: string
  status: StatusPromissoria
}

export interface ParcelaResponseDTO {
  id: string
  numeroDaParcela: number
  valor: BigDecimal
  valorPago: BigDecimal
  dataVencimento: string
  dataUltimoPagamento?: string | null
  status: StatusPromissoria
}

// Filtros para busca
export interface PromissoriaFilters {
  status?: StatusPromissoria | "TODOS"
  dataEmissaoDe?: string
  dataEmissaoAte?: string
  dataVencimentoAte?: string
  valorMinimo?: number
  valorMaximo?: number
}

// Utilitários
export const PromissoriaUtils = {
  statusToString: (status: StatusPromissoria): string => {
    switch (status) {
      case StatusPromissoria.PENDENTE:
        return "Pendente"
      case StatusPromissoria.PAGA:
        return "Paga"
      case StatusPromissoria.ATRASADA:
        return "Atrasada"
      case StatusPromissoria.PAGA_COM_ATRASO:
        return "Paga com Atraso"
      default:
        return status
    }
  },

  getStatusVariant: (status: StatusPromissoria) => {
    switch (status) {
      case StatusPromissoria.PENDENTE:
        return "secondary" as const
      case StatusPromissoria.PAGA:
        return "default" as const
      case StatusPromissoria.ATRASADA:
        return "destructive" as const
      case StatusPromissoria.PAGA_COM_ATRASO:
        return "outline" as const
      default:
        return "secondary" as const
    }
  },

  formatarValor: (valor: BigDecimal): string => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number.parseFloat(valor.toString()))
  },

  formatarData: (data: string): string => {
    return new Date(data).toLocaleDateString("pt-BR")
  },

  calcularPercentualPago: (valorTotal: BigDecimal, valorPago: BigDecimal): number => {
    const total = Number.parseFloat(valorTotal.toString())
    const pago = Number.parseFloat(valorPago.toString())
    return total > 0 ? (pago / total) * 100 : 0
  },
}
