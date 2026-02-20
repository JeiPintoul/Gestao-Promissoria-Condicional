package com.promissoria_condicional.dto.condicional;

import java.time.LocalDate;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;

/**
 * DTO para receber dados de atualização de uma condicional.
 * Permite a renegociação da data limite de devolução.
 */
public record CondicionalUpdateRequestDTO(
        @NotNull(message = "A data limite de devolução não pode ser nula.")
        @FutureOrPresent(message = "A data limite de devolução não pode ser no passado.")
        LocalDate dataLimiteDevolucao
) {}
