package com.promissoria_condicional.controller;

import com.promissoria_condicional.dto.ConfiguracoesDTO;
import com.promissoria_condicional.service.ConfiguracoesService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/configuracoes")
@RequiredArgsConstructor
public class ConfiguracoesController {

    private final ConfiguracoesService configuracoesService;

    /**
     * Endpoint para obter as configurações atuais do sistema.
     * Se não existirem, cria e retorna um conjunto padrão.
     * @return Uma resposta HTTP 200 (OK) com as configurações atuais.
     */
    @GetMapping
    public ResponseEntity<ConfiguracoesDTO> obterConfiguracoes() {
        return ResponseEntity.ok(configuracoesService.obterConfiguracoes());
    }

    /**
     * Endpoint para atualizar as configurações do sistema.
     * @param dto O DTO com as novas configurações.
     * @return Uma resposta HTTP 200 (OK) com as configurações atualizadas.
     */
    @PutMapping
    public ResponseEntity<ConfiguracoesDTO> atualizarConfiguracoes(@Valid @RequestBody ConfiguracoesDTO dto) {
        return ResponseEntity.ok(configuracoesService.atualizarConfiguracoes(dto));
    }
}
