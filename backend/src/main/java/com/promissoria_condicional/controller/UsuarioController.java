package com.promissoria_condicional.controller;

import com.promissoria_condicional.dto.usuario.AlterarSenhaAdminRequestDTO;
import com.promissoria_condicional.dto.usuario.AlterarSenhaRequestDTO;
import com.promissoria_condicional.dto.usuario.UsuarioRequestDTO;
import com.promissoria_condicional.dto.usuario.UsuarioResponseDTO;
import com.promissoria_condicional.dto.usuario.UsuarioUpdateRequestDTO;
import com.promissoria_condicional.service.UsuarioService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

/**
 * Define os endpoints da API REST para operações relacionadas a Usuários.
 */
@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    /**
     * Endpoint para criar um novo usuário.
     * @param usuarioDTO Os dados do novo usuário, vindos do corpo da requisição.
     * @return Uma resposta HTTP 201 (Created) com a localização e os dados do novo usuário.
     */
    @PostMapping
    public ResponseEntity<UsuarioResponseDTO> criarUsuario(@Valid @RequestBody UsuarioRequestDTO usuarioDTO) {
        UsuarioResponseDTO novoUsuario = usuarioService.criarUsuario(usuarioDTO);
        return ResponseEntity.created(URI.create("/api/usuarios/" + novoUsuario.id())).body(novoUsuario);
    }

    /**
     * Endpoint para o utilizador autenticado alterar a sua própria senha.
     * @param authentication O objeto de autenticação, injetado pelo Spring Security.
     * @param dto Os dados para a alteração da senha.
     * @return Uma resposta HTTP 204 (No Content) indicando sucesso.
     */
    @PostMapping("/alterar-senha")
    public ResponseEntity<Void> alterarSenha(Authentication authentication, @Valid @RequestBody AlterarSenhaRequestDTO dto) {
        // Obtém o nome do utilizador autenticado de forma segura.
        String nomeUtilizador = authentication.getName();
        usuarioService.alterarSenha(nomeUtilizador, dto);
        return ResponseEntity.noContent().build();
    }

    /**
     * Endpoint para listar usuários para gerenciamento, com paginação e filtro.
     * Ex: /api/usuarios/gerenciamento?ativo=true&page=0&size=10&sort=nome,asc
     * @param ativo Filtro booleano opcional.
     * @param pageable Objeto com as informações de paginação e ordenação.
     * @return Uma página de usuários.
     */
    @GetMapping("/gerenciamento")
    public ResponseEntity<Page<UsuarioResponseDTO>> listarUsuariosParaGerenciamento(
            @RequestParam(required = false) Boolean ativo,
            @PageableDefault(sort = "nome", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<UsuarioResponseDTO> usuarios = usuarioService.listarUsuarios(ativo, pageable);
        return ResponseEntity.ok(usuarios);
    }

    /**
     * Endpoint para atualizar um usuário existente.
     * Adiciona header customizado indicando se o usuário deve ser deslogado.
     * @param id O ID do usuário a ser atualizado.
     * @param dto Os novos dados para o usuário.
     * @return Uma resposta HTTP 200 (OK) com os dados atualizados e header X-Require-Logout.
     */
    @PutMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> atualizarUsuario(@PathVariable String id, @Valid @RequestBody UsuarioUpdateRequestDTO dto) {
        UsuarioResponseDTO usuarioAtualizado = usuarioService.atualizarUsuario(id, dto);
        return ResponseEntity.ok()
                .header("X-Require-Logout", "true")
                .body(usuarioAtualizado);
    }

    /**
     * Endpoint para desativar (soft delete) um usuário.
     * @param id O ID do usuário a ser desativado.
     * @return Uma resposta HTTP 204 (No Content) indicando sucesso.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desativarUsuario(@PathVariable String id) {
        usuarioService.desativarUsuario(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Endpoint para reativar um usuário.
     * @param id O ID do usuário a ser reativado.
     * @return Uma resposta HTTP 200 (OK) com os dados do usuário reativado.
     */
    @PostMapping("/{id}/reativar")
    public ResponseEntity<UsuarioResponseDTO> reativarUsuario(@PathVariable String id) {
        UsuarioResponseDTO usuarioReativado = usuarioService.reativarUsuario(id);
        return ResponseEntity.ok(usuarioReativado);
    }

    /**
     * Endpoint para um administrador alterar a senha de outro usuário.
     * Diferente de /alterar-senha, este não requer a senha atual.
     * @param id O ID do usuário cuja senha será alterada.
     * @param dto Os dados para a alteração da senha.
     * @return Uma resposta HTTP 204 (No Content) indicando sucesso com header X-Require-Logout.
     */
    @PostMapping("/{id}/alterar-senha-admin")
    public ResponseEntity<Void> alterarSenhaAdmin(@PathVariable String id, @Valid @RequestBody AlterarSenhaAdminRequestDTO dto) {
        usuarioService.alterarSenhaAdmin(id, dto);
        return ResponseEntity.noContent()
                .header("X-Require-Logout", "true")
                .build();
    }

}
