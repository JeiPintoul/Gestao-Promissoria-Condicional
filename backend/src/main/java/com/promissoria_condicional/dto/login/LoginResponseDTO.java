package com.promissoria_condicional.dto.login;

import com.promissoria_condicional.dto.usuario.UsuarioResponseDTO;

public record LoginResponseDTO(String token, UsuarioResponseDTO usuario) {

}
