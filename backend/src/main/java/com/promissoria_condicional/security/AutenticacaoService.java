package com.promissoria_condicional.security;

import com.promissoria_condicional.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Implementação de {@link UserDetailsService} para carregar utilizadores do banco de dados.
 */
@Service
@RequiredArgsConstructor
public class AutenticacaoService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    /**
     * O Spring Security chama este método quando um utilizador tenta fazer login.
     * @param username O nome de utilizador fornecido na tentativa de login.
     * @return Os detalhes do utilizador (incluindo a senha hashada e as permissões).
     * @throws UsernameNotFoundException Se o utilizador não for encontrado ou estiver inativo.
     */
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return usuarioRepository.findByNomeAndAtivoTrue(username)
                .orElseThrow(() -> new UsernameNotFoundException("Utilizador não encontrado ou inativo."));
    }
}
