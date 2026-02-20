package com.promissoria_condicional.dto.promissoria;

import com.promissoria_condicional.dto.ParcelaResponseDTO;
import com.promissoria_condicional.dto.item.ItemResponseDTO;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * DTO para enviar os dados de uma promissória, incluindo suas parcelas e itens.
 * 
 * <p>Esta versão é usada no contexto da página de detalhes de um cliente,
 * por isso não precisa repetir o nome do cliente.</p>
 * 
 * @param id Identificador único da promissória
 * @param clienteId Identificador do cliente
 * @param sequencial Número sequencial da promissória para o cliente (1, 2, 3...)
 * @param valorTotal Valor total da promissória
 * @param valorPago Valor já pago
 * @param dataEmissao Data de emissão
 * @param dataVencimento Data de vencimento final
 * @param status Status atual da promissória
 * @param observacoes Observações adicionais
 * @param parcelas Lista de parcelas para pagamento
 * @param itens Lista de itens vendidos associados a esta promissória
 */
public record PromissoriaResponseDTO(
    String id,
    String clienteId,
    Integer sequencial,
    BigDecimal valorTotal,
    BigDecimal valorPago,
    LocalDate dataEmissao,
    LocalDate dataVencimento,
    StatusPromissoria status,
    String observacoes,
    List<ParcelaResponseDTO> parcelas,
    List<ItemResponseDTO> itens
) {}
