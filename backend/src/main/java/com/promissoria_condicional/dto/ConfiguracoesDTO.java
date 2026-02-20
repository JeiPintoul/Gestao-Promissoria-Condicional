package com.promissoria_condicional.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;

/**
 * DTO para transferir os dados de configuração.
 * Contém validações para garantir a integridade dos dados de entrada.
 */
public record ConfiguracoesDTO(
    @NotNull(message = "O crédito padrão não pode ser nulo.")
    @Positive(message = "O crédito padrão deve ser um valor positivo.")
    BigDecimal creditoPadrao,

    @NotNull(message = "O número de parcelas padrão não pode ser nulo.")
    @Positive(message = "O número de parcelas padrão deve ser pelo menos 1.")
    Integer parcelasPadrao,

    @NotNull(message = "A opção de travamento do parcelamento não pode ser nula.")
    Boolean parcelamentoTravado,

    @PositiveOrZero(message = "O intervalo de backup deve ser 0 (desativado) ou um número positivo.")
    Integer backupIntervaloHoras
) {}
