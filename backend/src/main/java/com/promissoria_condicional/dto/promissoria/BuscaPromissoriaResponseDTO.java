package com.promissoria_condicional.dto.promissoria;

import com.promissoria_condicional.model.enums.StatusPromissoria;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO para a tela de busca geral de promissórias.
 * Inclui o nome do cliente para facilitar a exibição dos resultados.
 * É uma visão "leve", sem a lista de parcelas.
 */
public record BuscaPromissoriaResponseDTO(
    String id,
    String clienteId,
    Integer sequencial,
    String nomeCliente, // <-- O campo que faltava
    BigDecimal valorTotal,
    BigDecimal valorPago,
    LocalDate dataVencimento,
    StatusPromissoria status
) {}
