/**
 * Tipos relacionados aos clientes
 *
 * Define interfaces para:
 * - Dados de clientes
 * - Endereços e contatos
 * - Filtros e buscas
 * - Requests e responses da API
 */

import type { BigDecimal } from "./common"

// DTOs de Request
export interface ClienteRequestDTO {
  nome: string
  apelido: string
  telefone: string
  cpf: string
  endereco: string
  localDeTrabalho: string
  limiteDeCredito: BigDecimal
  permiteCobrancaAutomatica: boolean
}

// DTOs de Response
export interface ClienteResponseDTO {
  id: string
  nome: string
  apelido: string
  telefone: string
  cpf: string
  endereco: string
  localDeTrabalho: string
  elegivel: boolean
  permiteCobrancaAutomatica: boolean
  limiteDeCredito: BigDecimal
  createdAt: string
  updatedAt: string
}

export interface ClienteFilters {
  nome?: string;
  cpf?: string;
  telefone?: string;
  elegivel?: string;
}

// Utilitários
export const ClienteUtils = {
  formatarCpf: (cpf: string): string => {
    const apenasNumeros = cpf.replace(/\D/g, "")
    if (apenasNumeros.length === 11) {
      return apenasNumeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
    }
    return cpf
  },

  limparCpf: (cpf: string): string => {
    return cpf.replace(/\D/g, "")
  },

  formatarTelefone: (telefone: string): string => {
    const apenasNumeros = telefone.replace(/\D/g, "")
    if (apenasNumeros.length === 11) {
      return apenasNumeros.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")
    } else if (apenasNumeros.length === 10) {
      return apenasNumeros.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3")
    }
    return telefone
  },

  validarCpf: (cpf: string): boolean => {
    const apenasNumeros = cpf.replace(/\D/g, "")
    if (apenasNumeros.length !== 11 || /^(\d)\1{10}$/.test(apenasNumeros)) {
      return false
    }

    let soma = 0
    for (let i = 0; i < 9; i++) {
      soma += Number.parseInt(apenasNumeros.charAt(i)) * (10 - i)
    }

    let resto = 11 - (soma % 11)
    if (resto === 10 || resto === 11) resto = 0
    if (resto !== Number.parseInt(apenasNumeros.charAt(9))) return false

    soma = 0
    for (let i = 0; i < 10; i++) {
      soma += Number.parseInt(apenasNumeros.charAt(i)) * (11 - i)
    }

    resto = 11 - (soma % 11)
    if (resto === 10 || resto === 11) resto = 0
    if (resto !== Number.parseInt(apenasNumeros.charAt(10))) return false

    return true
  },

  formatarLimiteCredito: (limite: BigDecimal): string => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number.parseFloat(limite.toString()))
  },
}
