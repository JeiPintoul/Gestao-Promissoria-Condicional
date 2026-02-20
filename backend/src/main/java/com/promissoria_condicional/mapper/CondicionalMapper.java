package com.promissoria_condicional.mapper;

import com.promissoria_condicional.dto.condicional.BuscaCondicionalResponseDTO;
import com.promissoria_condicional.dto.condicional.CondicionalResponseDTO;
import com.promissoria_condicional.dto.item.ItemResponseDTO;
import com.promissoria_condicional.model.Condicional;
import com.promissoria_condicional.model.Item;
import org.springframework.stereotype.Component;

import java.util.stream.Collectors;

/**
 * Mapper para conversão entre entidades de Condicional e seus DTOs.
 */
@Component
public class CondicionalMapper {

    /**
     * Converte uma entidade Condicional para seu DTO de resposta completo.
     * 
     * @param condicional A entidade a ser convertida
     * @return DTO com todos os dados da condicional, incluindo itens
     */
    public static CondicionalResponseDTO toResponseDTO(Condicional condicional) {
        return new CondicionalResponseDTO(
                condicional.getId(),
                condicional.getCliente().getId(),
                condicional.getCliente().getNome(),
                condicional.getDataRetirada(),
                condicional.getDataLimiteDevolucao(),
                condicional.getValorTotal(),
                condicional.getStatus(),
                condicional.getPromissoriaGeradaId(),
                condicional.getItens().stream()
                        .map(CondicionalMapper::toItemResponseDTO)
                        .collect(Collectors.toList())
        );
    }

    /**
     * Converte uma entidade Condicional para seu DTO de busca (listagem).
     * 
     * @param condicional A entidade a ser convertida
     * @return DTO leve com dados resumidos para listagem
     */
    public static BuscaCondicionalResponseDTO toBuscaResponseDTO(Condicional condicional) {
        return new BuscaCondicionalResponseDTO(
                condicional.getId(),
                condicional.getCliente().getId(),
                condicional.getCliente().getNome(),
                condicional.getDataLimiteDevolucao(),
                condicional.getValorTotal(),
                condicional.getStatus()
        );
    }

    /**
     * Converte uma entidade Item para seu DTO de resposta.
     * 
     * @param item A entidade item a ser convertida
     * @return DTO com todos os dados do item
     */
    public static ItemResponseDTO toItemResponseDTO(Item item) {
        return new ItemResponseDTO(
                item.getId(),
                item.getDescricaoProduto(),
                item.getValorUnitario(),
                item.getCodigoProduto(),
                item.getQuantidade(),
                item.getValorTotal(),
                item.getStatus()
        );
    }
}
