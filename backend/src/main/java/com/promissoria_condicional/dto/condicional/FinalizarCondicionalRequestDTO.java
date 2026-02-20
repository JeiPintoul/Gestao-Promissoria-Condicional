package com.promissoria_condicional.dto.condicional;

import java.util.List;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * DTO para receber os dados necessários para finalizar uma condicional,
 * especificando quais itens foram vendidos e os termos do parcelamento.
 */
public record FinalizarCondicionalRequestDTO(
        @NotNull(message = "A lista de IDs de itens vendidos não pode ser nula (pode ser vazia).")
        List<String> idsItensVendidos,

        @NotNull(message = "O número de parcelas não pode ser nulo.")
        @Positive(message = "O número de parcelas deve ser pelo menos 1.")
        Integer numeroDeParcelas,

        /**
         * Intervalo em dias entre cada parcela.
         * Se não informado ou nulo, utiliza o padrão de 30 dias.
         * Ignorado se intervalosPorParcela estiver preenchido.
         */
        @Min(value = 1, message = "O intervalo entre parcelas deve ser pelo menos 1 dia.")
        Integer intervaloEntreParcelas,
        
        /**
         * Lista de intervalos personalizados por parcela (em dias).
         * Cada valor representa quantos dias após a data de emissão aquela parcela vence.
         * Se fornecido, sobrescreve o valor de intervaloEntreParcelas.
         * Exemplo: [30, 60, 90] = parcela 1 vence em 30 dias, parcela 2 em 60 dias, parcela 3 em 90 dias.
         */
        List<@Min(value = 1) Integer> intervalosPorParcela
) {}
