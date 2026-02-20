package com.promissoria_condicional.dto.promissoria;

import com.promissoria_condicional.dto.item.ItemRequestDTO;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Min;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * DTO para receber os dados de criação de uma nova promissória.
 * 
 * <p>Permite criar promissórias de duas formas:</p>
 * <ul>
 *   <li>Com valor total informado diretamente</li>
 *   <li>Com lista de itens (o valor total será calculado automaticamente)</li>
 * </ul>
 */
public record PromissoriaRequestDTO(
        @NotBlank(message = "O ID do cliente não pode ser nulo.")
        String clienteId,

        /**
         * Valor total da promissória.
         * Se não informado e houver itens, será calculado a partir da soma dos itens.
         */
        BigDecimal valorTotal,

        @NotNull(message = "A data de emissão não pode ser nula.")
        @PastOrPresent(message = "A data de emissão não pode ser no futuro.")
        LocalDate dataEmissao,

        @NotNull(message = "O número de parcelas não pode ser nulo.")
        @Positive(message = "O número de parcelas deve ser pelo menos 1.")
        Integer numeroDeParcelas,

        /**
         * Intervalo em dias entre cada parcela.
         * Se não informado ou nulo, utiliza o padrão de 30 dias.
         * Este campo é ignorado se intervalosPorParcela for informado.
         */
        @Min(value = 1, message = "O intervalo entre parcelas deve ser pelo menos 1 dia.")
        Integer intervaloEntreParcelas,

        /**
         * Lista de intervalos personalizados entre parcelas consecutivas (em dias).
         * Se informado, deve ter exatamente o mesmo tamanho que numeroDeParcelas.
         * Cada elemento representa quantos dias entre a parcela anterior e a atual.
         * Os intervalos são ACUMULATIVOS a partir da data de emissão.
         * 
         * Exemplo para 3 parcelas: [15, 30, 20] significa:
         *   - Parcela 1 vence em: dataEmissao + 15 dias
         *   - Parcela 2 vence em: dataEmissao + 15 + 30 = 45 dias
         *   - Parcela 3 vence em: dataEmissao + 15 + 30 + 20 = 65 dias
         * 
         * Se não informado, usa intervaloEntreParcelas para calcular automaticamente.
         */
        List<@Min(value = 1, message = "Cada intervalo deve ser pelo menos 1 dia.") Integer> intervalosPorParcela,

        String observacoes,
        
        /**
         * Lista de itens a serem vinculados à promissória.
         * Opcional: se não informado, a promissória terá apenas o valor total sem itens.
         */
        @Valid
        List<ItemRequestDTO> itens
) {
    /**
     * Construtor de compatibilidade para código existente que não usa intervalos personalizados nem itens.
     */
    public PromissoriaRequestDTO(String clienteId, BigDecimal valorTotal, LocalDate dataEmissao,
                                  Integer numeroDeParcelas, Integer intervaloEntreParcelas, String observacoes) {
        this(clienteId, valorTotal, dataEmissao, numeroDeParcelas, intervaloEntreParcelas, null, observacoes, null);
    }
    
    /**
     * Construtor de compatibilidade para código existente que não usa intervalo nem itens.
     */
    public PromissoriaRequestDTO(String clienteId, BigDecimal valorTotal, LocalDate dataEmissao,
                                  Integer numeroDeParcelas, String observacoes) {
        this(clienteId, valorTotal, dataEmissao, numeroDeParcelas, null, null, observacoes, null);
    }
}
