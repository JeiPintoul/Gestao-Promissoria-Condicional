package com.promissoria_condicional.security;

import com.promissoria_condicional.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import com.promissoria_condicional.config.TokenProperties;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

/**
 * Serviço responsável por gerar e validar Tokens JWT.
 */
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TokenService {

    private final TokenProperties tokenProperties;

    public String gerarToken(Usuario usuario) {
        SecretKey chaveSecreta = Keys.hmacShaKeyFor(tokenProperties.getSecret().getBytes(StandardCharsets.UTF_8));
        Instant agora = Instant.now();
        Instant dataExpiracao = agora.plus(2, ChronoUnit.HOURS);

        return Jwts.builder()
                .issuer("API Promissoria Condicional")
                .subject(usuario.getUsername())
                .issuedAt(Date.from(agora))
                .expiration(Date.from(dataExpiracao))
                .signWith(chaveSecreta)
                .compact();
    }

    public String validarToken(String token) {
        try {
            SecretKey chaveSecreta = Keys.hmacShaKeyFor(tokenProperties.getSecret().getBytes(StandardCharsets.UTF_8));

            Claims claims = Jwts.parser()
                    .verifyWith(chaveSecreta)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            return claims.getSubject();
        } catch (Exception e) {
            return "";
        }
    }
}