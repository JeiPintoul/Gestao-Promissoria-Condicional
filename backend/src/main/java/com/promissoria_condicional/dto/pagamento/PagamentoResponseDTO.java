package com.promissoria_condicional.dto.pagamento;

import com.promissoria_condicional.model.enums.TipoPagamento;
import java.math.BigDecimal;
import java.time.Instant;

/**
 * DTO para enviar os dados de um pagamento de volta para o frontend.
 */
public record PagamentoResponseDTO(
    String id,
    String parcelaId,
    String clienteId,
    String promissoriaId,
    String nomeCliente,
    String nomeUsuario,
    BigDecimal valor,
    TipoPagamento tipo,
    Instant dataPagamento,
    String observacoes
) {}
