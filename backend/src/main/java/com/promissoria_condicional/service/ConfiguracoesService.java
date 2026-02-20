package com.promissoria_condicional.service;

import com.promissoria_condicional.dto.ConfiguracoesDTO;
import com.promissoria_condicional.mapper.ConfiguracoesMapper;
import com.promissoria_condicional.model.Configuracoes;
import com.promissoria_condicional.repository.ConfiguracoesRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Serviço para gerenciar as configurações do sistema.
 * Permite obter e atualizar as configurações de crédito, parcelas e parcelamento.
 */
@Service
@RequiredArgsConstructor
public class ConfiguracoesService {

    private final ConfiguracoesRepository configuracoesRepository;
    public static final String CONFIG_ID = "DEFAULT";

    /**
     * Obtém as configurações atuais do sistema.
     * Se não existirem, cria e retorna um conjunto padrão.
     * @return O DTO com as configurações.
     */
    @Transactional
    public ConfiguracoesDTO obterConfiguracoes() {
        Configuracoes configs = configuracoesRepository.findById(CONFIG_ID)
                .orElseGet(() -> {
                    Configuracoes defaultConfig = new Configuracoes(
                            CONFIG_ID,
                            new BigDecimal("300.00"), // Crédito padrão
                            3, // Parcelas padrão
                            false, // Parcelamento destravado por padrão
                            0 // Intervalo de backup padrão
                    );
                    return configuracoesRepository.save(defaultConfig);
                });
        return ConfiguracoesMapper.toDTO(configs);
    }

    /**
     * Atualiza as configurações do sistema.
     * @param dto O DTO com as novas configurações.
     * @return O DTO com as configurações atualizadas.
     */
    @Transactional(rollbackFor = Exception.class)
    public ConfiguracoesDTO atualizarConfiguracoes(ConfiguracoesDTO dto) {
        Configuracoes configs = configuracoesRepository.findById(CONFIG_ID)
                .orElseThrow(() -> new IllegalStateException("Configurações não encontradas. Contacte o suporte."));
        
        configs.setCreditoPadrao(dto.creditoPadrao());
        configs.setParcelasPadrao(dto.parcelasPadrao());
        configs.setParcelamentoTravado(dto.parcelamentoTravado());
        configs.setBackupIntervaloHoras(dto.backupIntervaloHoras());

        Configuracoes configsAtualizadas = configuracoesRepository.saveAndFlush(configs);
        return ConfiguracoesMapper.toDTO(configsAtualizadas);
    }
}
