package com.promissoria_condicional.dto.pagamento;

import com.promissoria_condicional.model.enums.TipoPagamento;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * DTO para receber os dados de um novo pagamento.
 */
public record PagamentoRequestDTO(
        @NotBlank(message = "O ID da parcela não pode ser nulo.")
        String parcelaId,

        @NotBlank(message = "O ID do utilizador não pode ser nulo.")
        String usuarioId,

        @NotNull(message = "O valor não pode ser nulo.")
        @Positive(message = "O valor do pagamento deve ser positivo.")
        BigDecimal valor,

        @NotNull(message = "O tipo de pagamento não pode ser nulo.")
        TipoPagamento tipo,

        @NotNull(message = "A data do pagamento não pode ser nula.")
        @PastOrPresent(message = "A data do pagamento não pode ser no futuro.")
        Instant dataPagamento,

        String observacoes
) {}
