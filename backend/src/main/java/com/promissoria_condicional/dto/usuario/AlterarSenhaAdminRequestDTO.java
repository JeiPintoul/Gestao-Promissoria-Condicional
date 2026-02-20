package com.promissoria_condicional.dto.usuario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * DTO para que um administrador altere a senha de outro usuário.
 * Diferente do AlterarSenhaRequestDTO, este não requer a senha atual.
 */
public record AlterarSenhaAdminRequestDTO(
        @NotBlank(message = "A nova senha não pode estar em branco.")
        @Size(min = 6, message = "A nova senha deve ter no mínimo 6 caracteres.")
        String novaSenha,

        @NotBlank(message = "A confirmação da nova senha não pode estar em branco.")
        String confirmacaoNovaSenha
) {}
