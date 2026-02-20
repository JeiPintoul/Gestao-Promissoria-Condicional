package com.promissoria_condicional.dto.promissoria;

import java.time.LocalDate;

import jakarta.validation.constraints.FutureOrPresent;

/**
 * DTO para receber dados de atualização de uma promissória.
 * Permite a alteração de campos de renegociação.
 */
public record PromissoriaUpdateRequestDTO(
        String observacoes,

        @FutureOrPresent(message = "A nova data de vencimento não pode ser no passado.")
        LocalDate dataVencimento // Validação só se aplica se o campo for fornecido
) {}
