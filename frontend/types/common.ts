/**
 * Tipos comuns utilizados em todo o sistema
 */

// Tipo para representar BigDecimal do Java
export type BigDecimal = number

// Interface para paginação (Page do Spring Boot)
export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

// Interface para respostas da API
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  requireLogout?: boolean // Indica se o usuário deve ser deslogado após a operação
}

// Utilitários comuns
export const CommonUtils = {
  formatarMoeda: (valor: number): string => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(valor)
  },

  formatarData: (data: string): string => {
    return new Date(data).toLocaleDateString("pt-BR")
  },

  formatarDataHora: (data: string): string => {
    return new Date(data).toLocaleString("pt-BR")
  },

  formatarNumero: (numero: number): string => {
    return new Intl.NumberFormat("pt-BR").format(numero)
  },

  formatarPercentual: (valor: number): string => {
    return new Intl.NumberFormat("pt-BR", {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(valor / 100)
  },
}
