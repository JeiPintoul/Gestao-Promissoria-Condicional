package com.promissoria_condicional.dto.usuario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * DTO para a requisição de alteração de senha.
 */
public record AlterarSenhaRequestDTO(
        @NotBlank(message = "A senha atual não pode estar em branco.")
        String senhaAtual,

        @NotBlank(message = "A nova senha não pode estar em branco.")
        @Size(min = 6, message = "A nova senha deve ter no mínimo 6 caracteres.")
        String novaSenha,

        @NotBlank(message = "A confirmação da nova senha não pode estar em branco.")
        String confirmacaoNovaSenha
) {}
