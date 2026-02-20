package com.promissoria_condicional.dto.cliente;

import jakarta.validation.constraints.NotNull;

public record ClienteAlterarElegibilidadeDTO(
    @NotNull(message = "O status de elegibilidade não pode ser nulo.")
    Boolean elegivel
) {
    
}
