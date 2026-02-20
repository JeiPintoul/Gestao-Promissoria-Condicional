package com.promissoria_condicional.dto.login;

import com.promissoria_condicional.model.enums.CargoUsuario;

/**
 * DTO simplificado para exibir usuários na tela de login.
 * Contém apenas informações básicas necessárias para seleção.
 */
public record UsuarioLoginDTO(
        String id,
        String nome,
        CargoUsuario cargo
) {}
