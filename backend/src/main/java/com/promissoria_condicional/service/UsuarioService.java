package com.promissoria_condicional.service;

import com.promissoria_condicional.dto.usuario.AlterarSenhaAdminRequestDTO;
import com.promissoria_condicional.dto.usuario.AlterarSenhaRequestDTO;
import com.promissoria_condicional.dto.usuario.UsuarioRequestDTO;
import com.promissoria_condicional.dto.usuario.UsuarioResponseDTO;
import com.promissoria_condicional.dto.usuario.UsuarioUpdateRequestDTO;
import com.promissoria_condicional.exception.ResourceNotFoundException;
import com.promissoria_condicional.mapper.UsuarioMapper;
import com.promissoria_condicional.model.Usuario;
import com.promissoria_condicional.model.enums.CargoUsuario;
import com.promissoria_condicional.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.UUID;

/**
 * Contém a lógica de negócio para operações relacionadas a Usuários.
 */
@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Cria um novo usuário no sistema, com senha criptografada.
     * @param dto Os dados para o novo usuário.
     * @return Um DTO com os dados do usuário recém-criado.
     */
    @Transactional(rollbackFor = Exception.class)
    public UsuarioResponseDTO criarUsuario(UsuarioRequestDTO dto) {
        String nomeApresentacao = dto.nome().trim();
        if (nomeApresentacao.isEmpty()) {
            throw new IllegalStateException("O nome de usuário não pode ser vazio.");
        }

        if (usuarioRepository.findByNomeIgnoreCase(nomeApresentacao).isPresent()) {
            throw new IllegalStateException("Nome de usuário já existe (ignorando maiúsculas/minúsculas).");
        }

        if (dto.cargo() == CargoUsuario.PROPRIETARIO) {
            if (usuarioRepository.existsByCargo(CargoUsuario.PROPRIETARIO)) {
                throw new IllegalStateException("O sistema já possui um Proprietário. Não é possível adicionar outro.");
            }
        }

        String senhaCriptografada = passwordEncoder.encode(dto.senha());

        Usuario novoUsuario = new Usuario(
                UUID.randomUUID().toString(),
                nomeApresentacao,
                senhaCriptografada,
                dto.cargo(),
                true,
                new ArrayList<>(),
                Instant.now()
        );

        Usuario usuarioSalvo = usuarioRepository.save(novoUsuario);
        return UsuarioMapper.toResponseDTO(usuarioSalvo);
    }

    /**
     * Lista usuários de forma paginada com base em um filtro de status (ativo, inativo ou todos).
     * @param filtroAtivo Um Boolean opcional. Se true, lista ativos. Se false, lista inativos. Se nulo, lista todos.
     * @param pageable Objeto com as informações de paginação e ordenação.
     * @return Uma página de DTOs de usuários.
     */
    @Transactional(readOnly = true)
    public Page<UsuarioResponseDTO> listarUsuarios(Boolean filtroAtivo, Pageable pageable) {
        Page<Usuario> usuariosPage;
        if (filtroAtivo == null) {
            usuariosPage = usuarioRepository.findAll(pageable);
        } else if (filtroAtivo) {
            usuariosPage = usuarioRepository.findAllByAtivoTrue(pageable);
        } else {
            usuariosPage = usuarioRepository.findAllByAtivoFalse(pageable);
        }
        return usuariosPage.map(UsuarioMapper::toResponseDTO);
    }

    /**
     * Atualiza os dados de um usuário existente.
     * IMPORTANTE: Este método agora suporta alteração de senha opcional.
     * Todas as alterações são feitas em uma única transação.
     * @param id O ID do usuário a ser atualizado.
     * @param dto Os novos dados para o usuário (incluindo senha opcional).
     * @return Os dados do usuário após a atualização.
     */
    @Transactional(rollbackFor = Exception.class)
    public UsuarioResponseDTO atualizarUsuario(String id, UsuarioUpdateRequestDTO dto) {
        Usuario usuarioExistente = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + id));

        if (usuarioExistente.getCargo() == CargoUsuario.PROPRIETARIO && dto.cargo() != CargoUsuario.PROPRIETARIO) {
            throw new IllegalStateException("O cargo do usuário Proprietário não pode ser alterado.");
        }

        String nomeApresentacao = dto.nome().trim();
        if (!nomeApresentacao.equals(usuarioExistente.getNome())) {
            if (usuarioRepository.findByNomeIgnoreCase(nomeApresentacao).isPresent()) {
                throw new IllegalStateException("Nome de usuário já existe.");
            }
            usuarioExistente.setNome(nomeApresentacao);
        }

        usuarioExistente.setCargo(dto.cargo());

        if (dto.novaSenha() != null && !dto.novaSenha().isBlank()) {
            if (!dto.novaSenha().equals(dto.confirmacaoNovaSenha())) {
                throw new IllegalArgumentException("A nova senha e a sua confirmação não correspondem.");
            }
            usuarioExistente.setSenha(passwordEncoder.encode(dto.novaSenha()));
        }

        Usuario usuarioAtualizado = usuarioRepository.save(usuarioExistente);
        return UsuarioMapper.toResponseDTO(usuarioAtualizado);
    }

    /**
     * Altera a senha do utilizador autenticado.
     * @param nomeUtilizador O nome do utilizador que está a fazer a requisição.
     * @param dto Os dados para a alteração da senha.
     */
    @Transactional(rollbackFor = Exception.class)
    public void alterarSenha(String nomeUtilizador, AlterarSenhaRequestDTO dto) {
        Usuario utilizador = usuarioRepository.findByNomeAndAtivoTrue(nomeUtilizador)
                .orElseThrow(() -> new UsernameNotFoundException("Utilizador não encontrado ou inativo."));

        if (!passwordEncoder.matches(dto.senhaAtual(), utilizador.getPassword())) {
            throw new IllegalArgumentException("A senha atual está incorreta.");
        }

        if (!dto.novaSenha().equals(dto.confirmacaoNovaSenha())) {
            throw new IllegalArgumentException("A nova senha e a sua confirmação não correspondem.");
        }

        utilizador.setSenha(passwordEncoder.encode(dto.novaSenha()));
        usuarioRepository.save(utilizador);
    }

    /**
     * Desativa um usuário, aplicando a lógica de "soft delete".
     * @param id O ID do usuário a ser desativado.
     */
    @Transactional(rollbackFor = Exception.class)
    public void desativarUsuario(String id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + id));

        if (usuario.getCargo() == CargoUsuario.PROPRIETARIO) {
            throw new IllegalStateException("O usuário Proprietário não pode ser desativado.");
        }

        usuario.setAtivo(false);
        usuarioRepository.save(usuario);
    }

    /**
     * Reativa a conta de um usuário que foi previamente desativado.
     * @param id O ID do usuário a ser reativado.
     * @return Os dados do usuário após a reativação.
     */
    @Transactional(rollbackFor = Exception.class)
    public UsuarioResponseDTO reativarUsuario(String id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + id));

        if (usuario.isAtivo()) {
            throw new IllegalStateException("Este usuário já está ativo.");
        }

        usuario.setAtivo(true);
        Usuario usuarioReativado = usuarioRepository.saveAndFlush(usuario);

        return UsuarioMapper.toResponseDTO(usuarioReativado);
    }

    /**
     * Permite que um administrador altere a senha de qualquer usuário.
     * Diferente de alterarSenha(), este método não requer a senha atual.
     * @param id O ID do usuário cuja senha será alterada.
     * @param dto Os dados para a alteração da senha.
     */
    @Transactional(rollbackFor = Exception.class)
    public void alterarSenhaAdmin(String id, AlterarSenhaAdminRequestDTO dto) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + id));

        if (!dto.novaSenha().equals(dto.confirmacaoNovaSenha())) {
            throw new IllegalArgumentException("A nova senha e a sua confirmação não correspondem.");
        }

        usuario.setSenha(passwordEncoder.encode(dto.novaSenha()));
        usuarioRepository.save(usuario);
    }

}
