package com.promissoria_condicional.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Ponto de entrada customizado que é acionado sempre que uma falha de autenticação ocorre
 * (ex: um utilizador não autenticado tenta aceder a um recurso protegido).
 * Garante que a resposta seja sempre um erro 401 Unauthorized.
 */
@Component
public class CustomAuthenticationEntryPoint implements AuthenticationEntryPoint {

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException authException) throws IOException, ServletException {
        // Define o status da resposta como 401 Unauthorized.
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        // Escreve uma mensagem de erro clara no corpo da resposta.
        response.getWriter().write("{\"erro\": \"Autenticação falhou: Token está em falta, é inválido ou expirou.\"}");
        response.setContentType("application/json");
    }
}
