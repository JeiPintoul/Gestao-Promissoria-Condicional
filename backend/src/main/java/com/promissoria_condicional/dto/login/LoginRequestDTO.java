package com.promissoria_condicional.dto.login;

import jakarta.validation.constraints.NotBlank;

public record LoginRequestDTO(
        @NotBlank(message = "O nome de utilizador não pode estar em branco.") String nome,
        @NotBlank(message = "A senha não pode estar em branco.") String senha
) {}
