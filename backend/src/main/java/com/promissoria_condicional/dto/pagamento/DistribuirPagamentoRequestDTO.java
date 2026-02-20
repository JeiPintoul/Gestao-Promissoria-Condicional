package com.promissoria_condicional.dto.pagamento;

import com.promissoria_condicional.model.enums.TipoPagamento;
import java.math.BigDecimal;
import java.time.Instant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * DTO para a requisição de distribuição de pagamento inteligente por cliente.
 */
public record DistribuirPagamentoRequestDTO(
        @NotBlank(message = "O ID do cliente não pode ser nulo.") String clienteId,
        @NotBlank(message = "O ID do utilizador não pode ser nulo.") String usuarioId,
        @NotNull(message = "O valor não pode ser nulo.") @Positive(message = "O valor deve ser positivo.") BigDecimal valor,
        @NotNull(message = "O tipo de pagamento não pode ser nulo.") TipoPagamento tipo,
        @NotNull(message = "A data do pagamento não pode ser nula.") Instant dataPagamento,
        String observacoes
) {}
