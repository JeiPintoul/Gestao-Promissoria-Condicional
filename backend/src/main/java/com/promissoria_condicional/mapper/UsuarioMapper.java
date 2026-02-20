package com.promissoria_condicional.mapper;

import com.promissoria_condicional.dto.usuario.UsuarioResponseDTO;
import com.promissoria_condicional.model.Usuario;
import org.springframework.stereotype.Component;

/**
 * Componente responsável por mapear (converter) a Entidade Usuario para seu DTO de resposta.
 */
@Component
public class UsuarioMapper {

    public static UsuarioResponseDTO toResponseDTO(Usuario usuario) {
        return new UsuarioResponseDTO(
                usuario.getId(),
                usuario.getNome(),
                usuario.getCargo(),
                usuario.isAtivo()
        );
    }
}
