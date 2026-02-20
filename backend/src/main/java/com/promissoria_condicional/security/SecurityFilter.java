package com.promissoria_condicional.security;

import com.promissoria_condicional.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Filtro que é executado uma vez para cada requisição para verificar e validar o token JWT.
 */
@Component
@RequiredArgsConstructor
public class SecurityFilter extends OncePerRequestFilter {

    private final TokenService tokenService;
    private final UsuarioRepository usuarioRepository;

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain) throws ServletException, IOException  {
        try {
            var tokenJWT = recuperarToken(request);

            if (tokenJWT != null) {
                var subject = tokenService.validarToken(tokenJWT);
                if (subject != null && !subject.isEmpty()) {
                    UserDetails usuario = usuarioRepository.findByNomeAndAtivoTrue(subject).orElse(null);

                    if (usuario != null) {
                        var authentication = new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities());
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    } else {
                        System.err.println("SecurityFilter: Usuário '" + subject + "' não encontrado ou inativo no banco de dados");
                    }
                } else {
                    System.err.println("SecurityFilter: Token JWT inválido ou expirado");
                }
            }

            filterChain.doFilter(request, response);
        } catch (Exception e) {
            // Captura qualquer exceção durante o processamento do filtro
            System.err.println("SecurityFilter: Erro ao processar filtro de segurança: " + e.getMessage());
            e.printStackTrace();
            // Continua o fluxo para que o erro seja tratado pelos handlers apropriados
            filterChain.doFilter(request, response);
        }
    }

    /**
     * Extrai o token do cabeçalho "Authorization".
     */
    private String recuperarToken(HttpServletRequest request) {
        var authorizationHeader = request.getHeader("Authorization");
        if (authorizationHeader != null) {
            return authorizationHeader.replace("Bearer ", "").trim();
        }
        return null;
    }
}
