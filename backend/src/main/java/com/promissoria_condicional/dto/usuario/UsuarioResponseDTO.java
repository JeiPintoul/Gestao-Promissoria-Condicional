package com.promissoria_condicional.dto.usuario;

import com.promissoria_condicional.model.enums.CargoUsuario;

/**
 * DTO para enviar os dados de um usuário de volta para o frontend.
 * Garante que informações sensíveis como a senha nunca sejam expostas.
 */
public record UsuarioResponseDTO(
    String id,
    String nome,
    CargoUsuario cargo,
    boolean ativo
) {}
