package com.promissoria_condicional.dto.item;

import java.math.BigDecimal;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * DTO para receber os dados de criação de um item.
 * 
 * <p>Utilizado tanto para adicionar itens em condicionais quanto em promissórias.</p>
 * 
 * @param descricaoProduto Descrição do produto ou serviço
 * @param valorUnitario Valor unitário do item
 * @param codigoProduto Código do produto (SKU, código de barras, etc.)
 * @param quantidade Quantidade de unidades (padrão: 1 se não informado)
 */
public record ItemRequestDTO(
    @NotBlank(message = "A descrição do produto não pode estar em branco.")
    String descricaoProduto,

    @NotNull(message = "O valor unitário não pode ser nulo.")
    @Positive(message = "O valor unitário deve ser positivo.")
    BigDecimal valorUnitario,

    @NotBlank(message = "O código do produto não pode estar em branco.")
    String codigoProduto,

    @Min(value = 1, message = "A quantidade deve ser pelo menos 1.")
    Integer quantidade
) {
    /**
     * Construtor de conveniência para manter compatibilidade com código existente.
     * Define quantidade como 1 quando não especificada.
     */
    public ItemRequestDTO(String descricaoProduto, BigDecimal valorUnitario, String codigoProduto) {
        this(descricaoProduto, valorUnitario, codigoProduto, 1);
    }

    /**
     * Retorna a quantidade, garantindo valor mínimo de 1.
     */
    @Override
    public Integer quantidade() {
        return quantidade != null && quantidade > 0 ? quantidade : 1;
    }

    /**
     * Calcula o valor total do item (valorUnitario × quantidade).
     */
    public BigDecimal valorTotal() {
        return valorUnitario.multiply(new BigDecimal(quantidade()));
    }
}
