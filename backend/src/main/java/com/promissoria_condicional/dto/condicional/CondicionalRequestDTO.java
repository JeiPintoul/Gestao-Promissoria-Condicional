package com.promissoria_condicional.dto.condicional;

import com.promissoria_condicional.dto.item.ItemRequestDTO;

import jakarta.validation.Valid;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;

import java.time.LocalDate;
import java.util.List;

/**
 * DTO para criar uma nova condicional com seus itens.
 * 
 * @param clienteId ID do cliente que está pegando a condicional
 * @param dataRetirada Data em que o cliente retirou os produtos
 * @param dataLimiteDevolucao Data limite para devolução ou compra
 * @param itens Lista de itens que compõem a condicional
 */
public record CondicionalRequestDTO(
        @NotBlank(message = "O ID do cliente não pode ser nulo.")
        String clienteId,

        @NotNull(message = "A data de retirada não pode ser nula.")
        @PastOrPresent(message = "A data de retirada não pode ser no futuro.")
        LocalDate dataRetirada,

        @NotNull(message = "A data limite de devolução não pode ser nula.")
        @FutureOrPresent(message = "A data limite de devolução não pode ser no passado.")
        LocalDate dataLimiteDevolucao,

        @NotEmpty(message = "A condicional deve ter pelo menos um item.")
        @Valid
        List<ItemRequestDTO> itens
) {}
