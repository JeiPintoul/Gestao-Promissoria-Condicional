/**
 * Cliente HTTP para comunicação com a API Spring Boot
 * Baseado na documentação oficial da API
 */

import type { ClienteRequestDTO, ClienteResponseDTO } from "@/types/cliente"

import type {
  PromissoriaRequestDTO,
  PromissoriaResponseDTO,
  PromissoriaUpdateRequestDTO,
  BuscaPromissoriaResponseDTO,
} from "@/types/promissoria"

import {
  type CondicionalRequestDTO,
  type CondicionalResponseDTO,
  type CondicionalUpdateRequestDTO,
  type BuscaCondicionalResponseDTO,
  type ItemCondicionalRequestDTO,
  type FinalizarCondicionalRequestDTO,
  StatusCondicional
} from "@/types/condicional"

import type {
  PagamentoRequestDTO,
  PagamentoResponseDTO,
  DistribuirPagamentoRequestDTO,
  EstornoRequestDTO,
} from "@/types/pagamento"

import type { ConfiguracoesDTO } from "@/types/configuracoes"
import type { UsuarioRequestDTO, UsuarioResponseDTO, UsuarioUpdateRequestDTO,
  LoginRequestDTO, LoginResponseDTO, AlterarSenhaRequestDTO, AlterarSenhaAdminRequestDTO
} from "@/types/usuario"

import type { Page, ApiResponse } from "@/types/common"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

class ApiClient {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem("auth_token")
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    try {
      console.log(`🌐 API Request: ${options.method || "GET"} ${API_BASE_URL}${endpoint}`)

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          ...this.getAuthHeaders(),
          ...options.headers,
        },
      })

      console.log(`📡 API Response Status: ${response.status} ${response.statusText}`)

      if (!response.ok) {
        // --- LÓGICA DE ERRO AJUSTADA ---

        // Erro 401: Token inválido ou expirado. Ação: deslogar.
        if (response.status === 401 && !endpoint.includes("/api/auth/login")) {
          console.warn("Token inválido ou expirado. Realizando logout automático.")
          this.clearToken()
          window.location.href = '/login'
          return {
            success: false,
            error: "Sessão expirada. Por favor, faça login novamente.",
          }
        }

        // Erro 403: Token válido, mas sem permissão para ESTA ação. Ação: apenas mostrar o erro.
        if (response.status === 403) {
            console.warn("Acesso negado (403 Forbidden). O usuário não tem permissão.")
            return {
                success: false,
                error: "Você não tem permissão para acessar este recurso.",
            }
        }
        
        // Para todos os outros erros (400, 404, 500, etc.)
        const errorText = await response.text()
        console.error(`❌ API Error: ${errorText}`)
        return {
          success: false,
          error: `Erro ${response.status}: ${errorText || response.statusText}`,
        }
      }

      if (response.status === 204) {
        // Verifica se existe header X-Require-Logout mesmo em 204
        const requireLogout = response.headers.get("X-Require-Logout") === "true"
        return { success: true, requireLogout }
      }

      // Some endpoints may return 200 with an empty body. Safely handle empty responses.
      const text = await response.text()
      if (!text) {
        // empty body
        return { success: true }
      }

      try {
        const data = JSON.parse(text)
        console.log(`✅ API Response Data:`, data)
        
        // Verifica se existe header X-Require-Logout
        const requireLogout = response.headers.get("X-Require-Logout") === "true"
        
        return { 
          success: true, 
          data,
          requireLogout 
        }
      } catch (err) {
        console.warn("API returned non-JSON response; returning success with raw text")
        return { success: true }
      }
    } catch (error) {
      console.error(`💥 API Request Failed:`, error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      }
    }
  }

  setToken(token: string) {
    localStorage.setItem("auth_token", token)
  }

  clearToken() {
    localStorage.removeItem("auth_token")
  }

  // ==================== AUTENTICAÇÃO ====================
  async login(dados: LoginRequestDTO): Promise<ApiResponse<LoginResponseDTO>> {
    console.log(`🔐 Tentando login com:`, { nome: dados.nome, senha: "***" })
    return this.request<LoginResponseDTO>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async alterarSenha(dados: AlterarSenhaRequestDTO): Promise<ApiResponse<void>> {
    return this.request<void>("/api/usuarios/alterar-senha", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async alterarSenhaAdmin(id: string, dados: AlterarSenhaAdminRequestDTO): Promise<ApiResponse<void>> {
    return this.request<void>(`/api/usuarios/${id}/alterar-senha-admin`, {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  // ==================== USUÁRIOS ====================
  async listarUsuarios(ativo?: boolean, page = 0, size = 20): Promise<ApiResponse<Page<UsuarioResponseDTO>>> {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
    })
    if (ativo !== undefined) {
      params.append("ativo", ativo.toString())
    }
    return this.request<Page<UsuarioResponseDTO>>(`/api/usuarios/gerenciamento?${params}`)
  }

  async listarUsuariosAtivos(): Promise<ApiResponse<UsuarioResponseDTO[]>> {
    return this.request<UsuarioResponseDTO[]>('/api/auth/usuarios-ativos')
  }

  async criarUsuario(dados: UsuarioRequestDTO): Promise<ApiResponse<UsuarioResponseDTO>> {
    return this.request<UsuarioResponseDTO>("/api/usuarios", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async buscarUsuarioPorId(id: string): Promise<ApiResponse<UsuarioResponseDTO>> {
    return this.request<UsuarioResponseDTO>(`/api/usuarios/${id}`)
  }

  async atualizarUsuario(id: string, dados: UsuarioUpdateRequestDTO): Promise<ApiResponse<UsuarioResponseDTO>> {
    return this.request<UsuarioResponseDTO>(`/api/usuarios/${id}`, {
      method: "PUT",
      body: JSON.stringify(dados),
    })
  }

  async desativarUsuario(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/api/usuarios/${id}`, {
      method: "DELETE",
    })
  }

  async reativarUsuario(id: string): Promise<ApiResponse<UsuarioResponseDTO>> {
    return this.request<UsuarioResponseDTO>(`/api/usuarios/${id}/reativar`, {
      method: "POST",
    })
  }

  // ==================== CLIENTES ====================
  async listarClientes(
    nome?: string,
    cpf?: string,
    telefone?: string,
    elegivel?: boolean,
    page = 0,
    size = 20,
  ): Promise<ApiResponse<Page<ClienteResponseDTO>>> {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
    })
    if (nome) params.append("nome", nome)
    if (cpf) params.append("cpf", cpf)
    if (telefone) params.append("telefone", telefone)
    if (elegivel !== undefined) params.append("elegivel", elegivel.toString())

    return this.request<Page<ClienteResponseDTO>>(`/api/clientes?${params}`)
  }

  async criarCliente(dados: ClienteRequestDTO): Promise<ApiResponse<ClienteResponseDTO>> {
    return this.request<ClienteResponseDTO>("/api/clientes", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async buscarClientePorId(id: string): Promise<ApiResponse<ClienteResponseDTO>> {
    return this.request<ClienteResponseDTO>(`/api/clientes/${id}`)
  }

  async atualizarCliente(id: string, dados: ClienteRequestDTO): Promise<ApiResponse<ClienteResponseDTO>> {
    return this.request<ClienteResponseDTO>(`/api/clientes/${id}`, {
      method: "PUT",
      body: JSON.stringify(dados),
    })
  }

  async deletarCliente(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/api/clientes/${id}`, {
      method: "DELETE",
    })
  }

  async alterarElegibilidadeCliente(id: string, dados: { elegivel: boolean }): Promise<ApiResponse<ClienteResponseDTO>> {
    return this.request<ClienteResponseDTO>(`/api/clientes/${id}/alterar-elegibilidade`, {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  // ==================== PROMISSÓRIAS ====================
  async listarTodasPromissorias(
    filtros: any = {},
    page = 0,
    size = 20,
    sort?: string,
  ): Promise<ApiResponse<Page<BuscaPromissoriaResponseDTO>>> {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
    })

    if (sort) {
      params.append("sort", sort)
    }

    Object.entries(filtros).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString())
      }
    })

    return this.request<Page<BuscaPromissoriaResponseDTO>>(`/api/promissorias?${params}`)
  }

  async listarPromissoriasPorCliente(clienteId: string): Promise<ApiResponse<PromissoriaResponseDTO[]>> {
    return this.request<PromissoriaResponseDTO[]>(`/api/promissorias/cliente/${clienteId}`)
  }

  async criarPromissoria(dados: PromissoriaRequestDTO): Promise<ApiResponse<PromissoriaResponseDTO>> {
    return this.request<PromissoriaResponseDTO>("/api/promissorias", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async buscarPromissoriaPorId(id: string): Promise<ApiResponse<PromissoriaResponseDTO>> {
    return this.request<PromissoriaResponseDTO>(`/api/promissorias/${id}`)
  }

  async atualizarPromissoria(
    id: string,
    dados: PromissoriaUpdateRequestDTO,
  ): Promise<ApiResponse<PromissoriaResponseDTO>> {
    return this.request<PromissoriaResponseDTO>(`/api/promissorias/${id}`, {
      method: "PUT",
      body: JSON.stringify(dados),
    })
  }

  async deletarPromissoria(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/api/promissorias/${id}`, {
      method: "DELETE",
    })
  }

  // ==================== CONDICIONAIS ====================
  
  /**
   * Cria uma nova condicional
   */
  async criarCondicional(dados: CondicionalRequestDTO): Promise<ApiResponse<CondicionalResponseDTO>> {
    return this.request<CondicionalResponseDTO>("/api/condicionais", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  /**
   * Adiciona novos itens a uma condicional existente
   */
  async adicionarItens(id: string, itens: ItemCondicionalRequestDTO[]): Promise<ApiResponse<CondicionalResponseDTO>> {
    return this.request<CondicionalResponseDTO>(`/api/condicionais/${id}/itens`, {
      method: "POST",
      body: JSON.stringify(itens),
    })
  }

  /**
   * Finaliza uma condicional e opcionalmente gera uma promissória
   */
  async finalizarEConverter(
    id: string,
    dados: FinalizarCondicionalRequestDTO,
  ): Promise<ApiResponse<PromissoriaResponseDTO>> {
    return this.request<PromissoriaResponseDTO>(`/api/condicionais/${id}/finalizar`, {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  /**
   * Lista todas as condicionais com filtros e paginação
   */
  async listarTodasCondicionais(
    status?: StatusCondicional,
    dataLimiteAte?: string,
    page = 0,
    size = 20,
    sort?: string,
  ): Promise<ApiResponse<Page<BuscaCondicionalResponseDTO>>> {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
    })

    if (status) params.append("status", status.toString())
    if (dataLimiteAte) params.append("dataLimiteAte", dataLimiteAte)
    if (sort) params.append("sort", sort)

    return this.request<Page<BuscaCondicionalResponseDTO>>(`/api/condicionais?${params}`)
  }

  /**
   * Lista todas as condicionais de um cliente específico
   */
  async listarCondicionaisPorCliente(clienteId: string): Promise<ApiResponse<CondicionalResponseDTO[]>> {
    return this.request<CondicionalResponseDTO[]>(`/api/condicionais/cliente/${clienteId}`)
  }

  /**
   * Busca uma condicional pelo ID
   */
  async buscarCondicionalPorId(id: string): Promise<ApiResponse<CondicionalResponseDTO>> {
    return this.request<CondicionalResponseDTO>(`/api/condicionais/${id}`)
  }

  /**
   * Atualiza os dados de uma condicional existente
   */
  async atualizarCondicional(
    id: string,
    dados: CondicionalUpdateRequestDTO,
  ): Promise<ApiResponse<CondicionalResponseDTO>> {
    return this.request<CondicionalResponseDTO>(`/api/condicionais/${id}`, {
      method: "PUT",
      body: JSON.stringify(dados),
    })
  }

  /**
   * Deleta uma condicional
   */
  async deletarCondicional(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/api/condicionais/${id}`, {
      method: "DELETE",
    })
  }

  // ==================== PAGAMENTOS ====================
  async registrarPagamento(dados: PagamentoRequestDTO): Promise<ApiResponse<PagamentoResponseDTO>> {
    return this.request<PagamentoResponseDTO>("/api/pagamentos", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async distribuirPagamentoPorCliente(
    dados: DistribuirPagamentoRequestDTO,
  ): Promise<ApiResponse<PagamentoResponseDTO[]>> {
    return this.request<PagamentoResponseDTO[]>("/api/pagamentos/distribuir-por-cliente", {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async estornarPagamento(id: string, dados: EstornoRequestDTO): Promise<ApiResponse<PagamentoResponseDTO>> {
    return this.request<PagamentoResponseDTO>(`/api/pagamentos/${id}/estornar`, {
      method: "POST",
      body: JSON.stringify(dados),
    })
  }

  async listarPagamentosPorCliente(
    clienteId: string,
    page = 0,
    size = 20,
  ): Promise<ApiResponse<Page<PagamentoResponseDTO>>> {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
    })
    return this.request<Page<PagamentoResponseDTO>>(`/api/pagamentos/cliente/${clienteId}?${params}`)
  }

  /**
   * Lista o histórico de pagamentos de uma parcela
   */
  async listarPagamentosPorParcela(parcelaId: string): Promise<ApiResponse<PagamentoResponseDTO[]>> {
    return this.request<PagamentoResponseDTO[]>(`/api/pagamentos/parcela/${parcelaId}`)
  }

  /**
   * Lista todos os pagamentos
   */
  async listarPagamentos(params?: URLSearchParams): Promise<ApiResponse<Page<PagamentoResponseDTO>>> {
    const url = params ? `/api/pagamentos?${params}` : '/api/pagamentos'
    return this.request<Page<PagamentoResponseDTO>>(url)
  }

  // ==================== CONFIGURAÇÕES ====================
  async obterConfiguracoes(): Promise<ApiResponse<ConfiguracoesDTO>> {
    return this.request<ConfiguracoesDTO>("/api/configuracoes")
  }

  async atualizarConfiguracoes(dados: ConfiguracoesDTO): Promise<ApiResponse<ConfiguracoesDTO>> {
    return this.request<ConfiguracoesDTO>("/api/configuracoes", {
      method: "PUT",
      body: JSON.stringify(dados),
    })
  }

  /**
   * Gera um PDF a partir dos dados preenchidos no formulário de relatórios.
   * Retorna o `Blob` do PDF quando sucesso.
   */
  async gerarPdfRelatorio(dados: any): Promise<ApiResponse<Blob>> {
    try {
      const token = localStorage.getItem("auth_token")
      const res = await fetch(`${API_BASE_URL}/api/reports/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(dados),
      })

      if (!res.ok) {
        const txt = await res.text()
        return { success: false, error: txt || res.statusText }
      }

      const blob = await res.blob()
      return { success: true, data: blob }
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Erro desconhecido' }
    }
  }
}

export const apiClient = new ApiClient()
