package com.promissoria_condicional.mapper;

import com.promissoria_condicional.dto.ConfiguracoesDTO;
import com.promissoria_condicional.model.Configuracoes;
import org.springframework.stereotype.Component;

/**
 * Mapper para converter entre Configuracoes e ConfiguracoesDTO.
 * Facilita a transferência de dados entre a camada de serviço e a camada de apresentação.
 */
@Component
public class ConfiguracoesMapper {
    public static ConfiguracoesDTO toDTO(Configuracoes configuracoes) {
        return new ConfiguracoesDTO(
                configuracoes.getCreditoPadrao(),
                configuracoes.getParcelasPadrao(),
                configuracoes.isParcelamentoTravado(),
                configuracoes.getBackupIntervaloHoras()
        );
    }
}
