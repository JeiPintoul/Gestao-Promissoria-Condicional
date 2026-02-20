package com.promissoria_condicional.dto.cliente;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * DTO para enviar dados de um cliente de volta para o frontend.
 * Permite controlar quais informações são expostas na API.
 */
public record ClienteResponseDTO(
    String id,
    String nome,
    String apelido,
    String telefone,
    String cpf,
    String endereco,
    String localDeTrabalho,
    boolean elegivel,
    BigDecimal limiteDeCredito,
    boolean permiteCobrancaAutomatica,
    Instant createdAt,
    Instant updatedAt
) {}