package com.promissoria_condicional.dto.usuario;

import com.promissoria_condicional.model.enums.CargoUsuario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * DTO para receber dados de atualização de um usuário.
 * Contém apenas os campos que podem ser modificados.
 * IMPORTANTE: Os campos de senha são opcionais. Se fornecidos, a senha será alterada.
 */
public record UsuarioUpdateRequestDTO(
        @NotBlank(message = "O nome não pode estar em branco.")
        @Size(min = 3, max = 50, message = "O nome de utilizador deve ter entre 3 e 50 caracteres.")
        String nome,

        @NotNull(message = "O cargo não pode ser nulo.")
        CargoUsuario cargo,

        // Campos opcionais para alteração de senha
        @Size(min = 6, message = "A senha deve ter no mínimo 6 caracteres.")
        String novaSenha,

        String confirmacaoNovaSenha
) {}
