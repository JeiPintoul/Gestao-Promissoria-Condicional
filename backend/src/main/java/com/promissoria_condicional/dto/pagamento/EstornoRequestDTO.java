package com.promissoria_condicional.dto.pagamento;

import jakarta.validation.constraints.NotBlank;

/**
 * DTO para receber o ID do usuário que está realizando o estorno.
 */
public record EstornoRequestDTO(
        @NotBlank(message = "O ID do utilizador não pode ser nulo.") String usuarioId
) {}
