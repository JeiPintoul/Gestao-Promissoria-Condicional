package com.promissoria_condicional.runner;

import com.promissoria_condicional.repository.ConfiguracoesRepository;
import com.promissoria_condicional.model.Configuracoes;
import com.promissoria_condicional.model.Usuario;
import com.promissoria_condicional.model.enums.CargoUsuario;
import com.promissoria_condicional.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.UUID;

/**
 * Componente que roda na inicialização da aplicação para garantir
 * que os dados essenciais existam.
 */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final ConfiguracoesRepository configuracoesRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        criarProprietarioSeNaoExistir();
        criarConfiguracoesSeNaoExistir();
    }

    /**
     * Cria o usuário proprietário padrão caso não exista nenhum no sistema.
     */
    private void criarProprietarioSeNaoExistir() {
        if (!usuarioRepository.existsByCargo(CargoUsuario.PROPRIETARIO)) {
            System.out.println("Nenhum proprietário encontrado. Criando usuário padrão...");

            Usuario proprietario = new Usuario(
                    UUID.randomUUID().toString(),
                    "admin",
                    passwordEncoder.encode("admin"),
                    CargoUsuario.PROPRIETARIO,
                    true,
                    new ArrayList<>(),
                    Instant.now()
            );

            usuarioRepository.save(proprietario);
            System.out.println("Usuário 'admin' criado com sucesso. Por favor, altere a senha!");
        }
    }

    /**
     * Verifica se as configurações padrão do sistema já existem.
     * Se não existirem, cria um conjunto padrão.
     */
    private void criarConfiguracoesSeNaoExistir() {
        if (!configuracoesRepository.existsById("DEFAULT")) {
            System.out.println("Nenhuma configuração encontrada. Criando configurações padrão...");
            Configuracoes defaultConfig = new Configuracoes(
                    "DEFAULT",
                    new BigDecimal("300.00"),
                    3,
                    false,
                    0
            );
            configuracoesRepository.save(defaultConfig);
            System.out.println("Configurações padrão do sistema criadas com sucesso.");
        }
    }
}
