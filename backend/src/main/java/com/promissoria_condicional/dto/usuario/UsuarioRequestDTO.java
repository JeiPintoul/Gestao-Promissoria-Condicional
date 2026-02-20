package com.promissoria_condicional.dto.usuario;

import com.promissoria_condicional.model.enums.CargoUsuario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * DTO para receber os dados de criação de um novo usuário.
 * Contém apenas as informações que o frontend deve enviar.
 */
public record UsuarioRequestDTO(
        @NotBlank(message = "O nome não pode estar em branco.")
        @Size(min = 3, max = 50, message = "O nome de utilizador deve ter entre 3 e 50 caracteres.")
        String nome,

        @NotBlank(message = "A senha não pode estar em branco.")
        @Size(min = 6, message = "A senha deve ter no mínimo 6 caracteres.")
        String senha,

        @NotNull(message = "O cargo não pode ser nulo.")
        CargoUsuario cargo
) {}
