/**
 * =================================================================
 * ARQUIVO ÚNICO DE TIPOS DE USUÁRIO E AUTENTICAÇÃO
 * =================================================================
 * Define todos os tipos, DTOs e utilitários relacionados a
 * usuários e autenticação, servindo como a única fonte da verdade.
 */

// 1. Enum principal, alinhado com o backend
export enum CargoUsuario {
  PROPRIETARIO = "PROPRIETARIO",
  GERENTE = "GERENTE",
  FUNCIONARIO = "FUNCIONARIO",
}

// 2. DTOs (Data Transfer Objects) para a API

// -- REQUEST DTOs --
export interface LoginRequestDTO {
  nome: string;
  senha: string;
}

export interface UsuarioRequestDTO {
  nome: string;
  senha: string;
  cargo: CargoUsuario;
}

export interface UsuarioUpdateRequestDTO {
  nome: string;
  cargo: CargoUsuario;
  novaSenha?: string;
  confirmacaoNovaSenha?: string;
}

export interface AlterarSenhaRequestDTO {
  senhaAtual: string;
  novaSenha: string;
  confirmacaoNovaSenha: string;
}
/**
 * DTO para administrador alterar senha de outro usuário
 */
export interface AlterarSenhaAdminRequestDTO {
  novaSenha: string
  confirmacaoNovaSenha: string
}
// -- RESPONSE DTOs --
export interface UsuarioResponseDTO {
  id: string;
  nome: string;
  cargo: CargoUsuario;
  ativo: boolean;
}

export interface LoginResponseDTO {
  token: string;
  usuario: UsuarioResponseDTO;
}

// 3. Tipos para Gerenciamento e Paginação
export type StatusUsuario = "ATIVO" | "INATIVO";

export interface ListarUsuariosParams {
  page?: number;
  size?: number;
  sort?: string;
  ativo?: boolean;
}

// 4. Utilitários Centralizados

/**
 * Utilitários para trabalhar com Cargos, Senhas e Status de Usuários
 */
export const UsuarioUtils = {
  // --- Constantes de Validação de Senha ---
  TAMANHO_MINIMO_SENHA: 6,
  TAMANHO_MAXIMO_SENHA: 50,

  // --- Funções de Cargo ---

  /**
   * Converte um CargoUsuario para uma string legível.
   */
  cargoToString: (cargo: CargoUsuario): string => {
    switch (cargo) {
      case CargoUsuario.PROPRIETARIO:
        return "Proprietário";
      case CargoUsuario.GERENTE:
        return "Gerente";
      case CargoUsuario.FUNCIONARIO:
        return "Funcionário";
      default:
        return "Desconhecido";
    }
  },

  /**
   * Verifica se o cargo tem permissões administrativas, alinhado com o backend.
   */
  temPermissaoAdmin: (cargo: CargoUsuario): boolean => {
    return cargo === CargoUsuario.PROPRIETARIO || cargo === CargoUsuario.GERENTE;
  },

  /**
   * Retorna a lista de todos os cargos disponíveis.
   */
  listarTodosCargos: (): CargoUsuario[] => {
    return [CargoUsuario.PROPRIETARIO, CargoUsuario.GERENTE, CargoUsuario.FUNCIONARIO];
  },

  // --- Funções de Validação de Senha ---

  /**
   * Retorna uma mensagem de erro se a senha for inválida, ou null se for válida.
   */
  obterErroSenha: (senha: string): string | null => {
    if (senha.length < UsuarioUtils.TAMANHO_MINIMO_SENHA) {
      return `A senha deve ter pelo menos ${UsuarioUtils.TAMANHO_MINIMO_SENHA} caracteres.`;
    }
    if (senha.length > UsuarioUtils.TAMANHO_MAXIMO_SENHA) {
      return `A senha deve ter no máximo ${UsuarioUtils.TAMANHO_MAXIMO_SENHA} caracteres.`;
    }
    return null;
  },

  /**
   * Valida se as senhas coincidem.
   */
  validarConfirmacaoSenha: (senha: string, confirmacao: string): boolean => {
    return senha === confirmacao;
  },
};

export const StatusUtils = {
  /**
   * Converte um StatusUsuario para uma string legível.
   */
  toString: (status: StatusUsuario): string => {
    switch (status) {
      case "ATIVO":
        return "Ativo";
      case "INATIVO":
        return "Inativo";
      default:
        return status;
    }
  },

  /**
   * Retorna a lista de todos os status disponíveis.
   */
  listarTodosStatus: (): StatusUsuario[] => {
    return ["ATIVO", "INATIVO"];
  },
};
