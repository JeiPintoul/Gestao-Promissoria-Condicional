package com.promissoria_condicional.repository;

import org.springframework.stereotype.Repository;
import com.promissoria_condicional.model.Usuario;
import com.promissoria_condicional.model.enums.CargoUsuario;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, String> {
    
    /**
     * Busca uma página de usuários ativos.
     * @param pageable Objeto com informações de paginação e ordenação.
     * @return Uma página de usuários ativos.
     */
    Page<Usuario> findAllByAtivoTrue(Pageable pageable);

    /**
     * Busca todos os usuários ativos (sem paginação).
     * Usado para listar usuários na tela de login.
     * @return Lista de todos os usuários ativos.
     */
    List<Usuario> findAllByAtivoTrue();

    /**
     * Busca uma página de usuários inativos.
     * @param pageable Objeto com informações de paginação e ordenação.
     * @return Uma página de usuários inativos.
     */
    Page<Usuario> findAllByAtivoFalse(Pageable pageable);

    /**
     * Método para buscar um usuário pelo nome, ignorando diferenças entre maiúsculas e minúsculas.
     * Ex: "Joao" e "joao" serão considerados o mesmo.
     * @param nome O nome a ser buscado.
     * @return Um Optional contendo o usuário, se encontrado.
     */
    Optional<Usuario> findByNomeIgnoreCase(String nome);

    // Método para verificar se já existe um usuário com um determinado cargo.
    boolean existsByCargo(CargoUsuario cargo);

    /**
     * Busca um utilizador pelo nome, mas apenas se ele estiver ativo.
     * Essencial para o processo de login do Spring Security.
     * @param nome O nome de utilizador a ser procurado.
     * @return Um Optional contendo o Utilizador se encontrado e ativo.
     */
    Optional<Usuario> findByNomeAndAtivoTrue(String nome);
}
