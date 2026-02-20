package com.promissoria_condicional.dto.condicional;

import com.promissoria_condicional.model.enums.StatusCondicional;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO para a tela de busca geral de condicionais.
 * Inclui o nome do cliente para facilitar a exibição dos resultados.
 * É uma visão "leve", sem a lista de itens.
 */
public record BuscaCondicionalResponseDTO(
    String id,
    String clienteId,
    String nomeCliente,
    LocalDate dataLimiteDevolucao,
    BigDecimal valorTotal,
    StatusCondicional status
) {}
