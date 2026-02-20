package com.promissoria_condicional.dto.item;

import com.promissoria_condicional.model.enums.StatusItem;
import java.math.BigDecimal;

/**
 * DTO para enviar os dados de um item.
 * 
 * <p>Utilizado nas respostas de condicionais e promissórias para detalhar os itens.</p>
 * 
 * @param id Identificador único do item
 * @param descricaoProduto Descrição do produto ou serviço
 * @param valorUnitario Valor unitário do item
 * @param codigoProduto Código do produto (SKU, código de barras, etc.)
 * @param quantidade Quantidade de unidades
 * @param valorTotal Valor total calculado (valorUnitario × quantidade)
 * @param status Status atual do item
 */
public record ItemResponseDTO(
    String id,
    String descricaoProduto,
    BigDecimal valorUnitario,
    String codigoProduto,
    Integer quantidade,
    BigDecimal valorTotal,
    StatusItem status
) {}
