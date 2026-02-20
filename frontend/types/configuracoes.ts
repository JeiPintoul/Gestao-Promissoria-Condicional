/**
 * Tipos relacionados às configurações do sistema.
 * Esta é a única fonte da verdade para a estrutura de dados de configurações.
 */
import type { BigDecimal } from "./common"

/**
 * Representa as configurações globais do sistema, alinhado com a entidade do backend.
 * Este DTO é usado tanto para buscar quanto para atualizar as configurações.
 */
export interface ConfiguracoesDTO {
  id: string; // Ex: "DEFAULT"
  creditoPadrao: BigDecimal;
  parcelasPadrao: number;
  parcelamentoTravado: boolean;
  backupIntervaloHoras: number;
}
