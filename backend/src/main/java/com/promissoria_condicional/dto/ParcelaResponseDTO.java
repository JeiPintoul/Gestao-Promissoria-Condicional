package com.promissoria_condicional.dto;

import com.promissoria_condicional.model.enums.StatusPromissoria;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ParcelaResponseDTO(
    String id,
    int numeroDaParcela,
    BigDecimal valor,
    BigDecimal valorPago,
    LocalDate dataVencimento,
    Instant dataUltimoPagamento,
    StatusPromissoria status
) {}
