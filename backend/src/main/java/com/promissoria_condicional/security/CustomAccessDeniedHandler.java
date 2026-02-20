package com.promissoria_condicional.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;

/**
 * Componente que trata as exceções do tipo AccessDeniedException lançadas pelo Spring Security.
 * É acionado quando um usuário autenticado tenta acessar um recurso para o qual não tem permissão.
 * Retorna uma resposta HTTP 403 (Forbidden) padronizada em formato JSON.
 */
@Component
public class CustomAccessDeniedHandler implements AccessDeniedHandler {

    // ObjectMapper para converter o nosso mapa de erro em uma string JSON.
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException) throws IOException, ServletException {

        // Define o status da resposta como 403 Forbidden.
        response.setStatus(HttpStatus.FORBIDDEN.value());

        // Define o tipo de conteúdo da resposta como JSON.
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);

        // Cria o corpo da resposta de erro.
        Map<String, String> body = Map.of("erro", "Acesso negado. Você não tem permissão para executar esta ação.");

        // Escreve o corpo da resposta no output stream.
        response.getWriter().write(objectMapper.writeValueAsString(body));
    }
}
