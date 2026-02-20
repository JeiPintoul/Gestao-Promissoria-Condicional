package com.promissoria_condicional.config;

import java.util.Arrays;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.promissoria_condicional.security.CustomAccessDeniedHandler;
import com.promissoria_condicional.security.CustomAuthenticationEntryPoint;
import com.promissoria_condicional.security.SecurityFilter;

import lombok.RequiredArgsConstructor;


@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final SecurityFilter securityFilter;
    private final CustomAuthenticationEntryPoint customAuthenticationEntryPoint;
    private final CustomAccessDeniedHandler customAccessDeniedHandler;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    /**
     * Configura a cadeia de filtros de segurança que protege os endpoints.
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(customAuthenticationEntryPoint)
                        .accessDeniedHandler(customAccessDeniedHandler)
                )
                .authorizeHttpRequests(req -> {

                    req.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll();

                    // Health check (Docker)
                    req.requestMatchers("/actuator/**").permitAll();

                    // Autenticação
                    req.requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll();
                    req.requestMatchers(HttpMethod.GET, "/api/auth/usuarios-ativos").permitAll();

                    // Usuários: apenas Gerentes e Proprietários
                    req.requestMatchers("/api/usuarios/**").hasAnyRole("GERENTE", "PROPRIETARIO");
                    
                    // Clientes: qualquer autenticado pode visualizar, criar e editar
                    req.requestMatchers(HttpMethod.GET, "/api/clientes/**").authenticated();
                    req.requestMatchers(HttpMethod.POST, "/api/clientes").authenticated();
                    req.requestMatchers(HttpMethod.PUT, "/api/clientes/**").authenticated();

                    // Apenas Gerentes e Proprietários podem alterar elegibilidade ou excluir clientes
                    req.requestMatchers(HttpMethod.POST, "/api/clientes/{id}/alterar-elegibilidade").hasAnyRole("GERENTE", "PROPRIETARIO");
                    req.requestMatchers(HttpMethod.DELETE, "/api/clientes/**").hasAnyRole("GERENTE", "PROPRIETARIO");

                    // Promissórias, condicionais e pagamentos: qualquer autenticado
                    req.requestMatchers("/api/promissorias/**").authenticated();
                    req.requestMatchers("/api/condicionais/**").authenticated();
                    req.requestMatchers("/api/pagamentos/**").authenticated();

                    req.anyRequest().authenticated();
                })
                .addFilterBefore(securityFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        
        configuration.setAllowedOriginPatterns(Arrays.asList(
            "http://localhost:*",
            "http://127.0.0.1:*",
            "http://192.168.*.*:*",
            "http://10.*.*.*:*",
            "http://172.16.*.*:*",
            "http://172.17.*.*:*",
            "http://172.18.*.*:*",
            "http://loja:*",
            "http://gestao:*"
        ));
        
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "Accept", "X-Requested-With", "Origin", "Cache-Control", "X-Auth-Token"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        
        return source;
    }
}
