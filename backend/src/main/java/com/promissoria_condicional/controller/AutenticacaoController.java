package com.promissoria_condicional.controller;

import com.promissoria_condicional.dto.login.LoginRequestDTO;
import com.promissoria_condicional.dto.login.LoginResponseDTO;
import com.promissoria_condicional.dto.login.UsuarioLoginDTO;
import com.promissoria_condicional.mapper.UsuarioMapper;
import com.promissoria_condicional.model.Usuario;
import com.promissoria_condicional.repository.UsuarioRepository;
import com.promissoria_condicional.security.TokenService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Controller responsável pelo endpoint de autenticação (login).
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AutenticacaoController {

    private final AuthenticationManager authenticationManager;
    private final TokenService tokenService;
    private final UsuarioRepository usuarioRepository;

    /**
     * Endpoint para autenticar um utilizador e retornar um token JWT.
     * @param dados Os dados de login (nome de utilizador e senha).
     * @return Uma resposta com o token JWT se a autenticação for bem-sucedida.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequestDTO dados) {
        var authenticationToken = new UsernamePasswordAuthenticationToken(dados.nome(), dados.senha());
        Authentication autenticacao = this.authenticationManager.authenticate(authenticationToken);

        var usuario = (Usuario) autenticacao.getPrincipal();
        var tokenJWT = tokenService.gerarToken(usuario);
        var usuarioDTO = UsuarioMapper.toResponseDTO(usuario);

        return ResponseEntity.ok(new LoginResponseDTO(tokenJWT, usuarioDTO));
    }

    /**
     * Endpoint público para listar usuários ativos.
     * Usado pela tela de login para exibir opções de usuários.
     * @return Lista de usuários ativos com informações básicas.
     */
    @GetMapping("/usuarios-ativos")
    public ResponseEntity<List<UsuarioLoginDTO>> listarUsuariosAtivos() {
        List<Usuario> usuarios = usuarioRepository.findAllByAtivoTrue();
        
        List<UsuarioLoginDTO> usuariosDTO = usuarios.stream()
                .map(u -> new UsuarioLoginDTO(u.getId(), u.getNome(), u.getCargo()))
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(usuariosDTO);
    }
}
