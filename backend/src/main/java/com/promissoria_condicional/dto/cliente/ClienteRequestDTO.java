package com.promissoria_condicional.dto.cliente;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * DTO para receber os dados de criação/atualização de um Cliente.
 * Contém anotações de validação para garantir a integridade dos dados.
 */
public record ClienteRequestDTO(
        @NotBlank(message = "O nome não pode estar em branco.")
        @Size(min = 3, max = 255, message = "O nome deve ter entre 3 e 255 caracteres.")
        String nome,

        String apelido,

        @NotBlank(message = "O telefone não pode estar em branco.")
        String telefone,

        @NotBlank(message = "O CPF não pode estar em branco.")
        @Pattern(regexp = "\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}", message = "O CPF deve estar no formato 999.999.999-99.")
        String cpf,

        @NotBlank(message = "O endereço não pode estar em branco.")
        String endereco,

        String localDeTrabalho,

        @NotNull(message = "O limite de crédito não pode ser nulo.")
        @PositiveOrZero(message = "O limite de crédito deve ser um valor positivo ou zero.")
        BigDecimal limiteDeCredito,

        @NotNull(message = "A permissão para cobrança automática não pode ser nula.")
        Boolean permiteCobrancaAutomatica
) {}
