package com.promissoria_condicional.dto.condicional;

import com.promissoria_condicional.dto.item.ItemResponseDTO;
import com.promissoria_condicional.model.enums.StatusCondicional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * DTO para enviar os dados completos de uma condicional.
 * 
 * @param id Identificador único da condicional
 * @param clienteId ID do cliente associado
 * @param nomeCliente Nome do cliente para exibição
 * @param dataRetirada Data em que os produtos foram retirados
 * @param dataLimiteDevolucao Data limite para devolução ou compra
 * @param valorTotal Soma dos valores totais de todos os itens
 * @param status Status atual da condicional
 * @param promissoriaGeradaId ID da promissória gerada (se houver)
 * @param itens Lista de itens da condicional
 */
public record CondicionalResponseDTO(
    String id,
    String clienteId,
    String nomeCliente,
    LocalDate dataRetirada,
    LocalDate dataLimiteDevolucao,
    BigDecimal valorTotal,
    StatusCondicional status,
    String promissoriaGeradaId,
    List<ItemResponseDTO> itens
) {}
