package com.promissoria_condicional.mapper;

import com.promissoria_condicional.dto.ParcelaResponseDTO;
import com.promissoria_condicional.dto.item.ItemResponseDTO;
import com.promissoria_condicional.dto.promissoria.BuscaPromissoriaResponseDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaResponseDTO;
import com.promissoria_condicional.model.Item;
import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;
import java.util.Collections;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

import com.promissoria_condicional.repository.PagamentoRepository;

/**
 * Mapper para conversão entre entidades de Promissória e seus DTOs.
 */
@Component
public class PromissoriaMapper {

    private final PagamentoRepository pagamentoRepository;

    public PromissoriaMapper(PagamentoRepository pagamentoRepository) {
        this.pagamentoRepository = pagamentoRepository;
    }

    /**
     * Converte uma entidade Promissoria para seu DTO de resposta detalhado.
     * 
     * @param promissoria A entidade a ser convertida
     * @return DTO com todos os dados da promissória, incluindo parcelas e itens
     */
    public PromissoriaResponseDTO toResponseDTO(Promissoria promissoria) {
        return new PromissoriaResponseDTO(
                promissoria.getId(),
                promissoria.getCliente().getId(),
                promissoria.getSequencial(),
                promissoria.getValorTotal(),
                promissoria.getValorPago(),
                promissoria.getDataEmissao(),
                promissoria.getDataVencimento(),
                promissoria.getStatus(),
                promissoria.getObservacoes(),
                promissoria.getParcelas().stream()
                        .map(this::toParcelaResponseDTO)
                        .collect(Collectors.toList()),
                // Inclui os itens, ou lista vazia se não houver
                promissoria.getItens() != null
                        ? promissoria.getItens().stream()
                                .map(this::toItemResponseDTO)
                                .collect(Collectors.toList())
                        : Collections.emptyList()
        );
    }

    /**
     * Converte uma entidade Promissoria para seu DTO de busca (listagem).
     * 
     * @param promissoria A entidade a ser convertida
     * @return DTO leve com dados resumidos para listagem
     */
    public BuscaPromissoriaResponseDTO toBuscaResponseDTO(Promissoria promissoria) {
        return new BuscaPromissoriaResponseDTO(
                promissoria.getId(),
                promissoria.getCliente().getId(),
                promissoria.getSequencial(),
                promissoria.getCliente().getNome(),
                promissoria.getValorTotal(),
                promissoria.getValorPago(),
                promissoria.getDataVencimento(),
                promissoria.getStatus()
        );
    }

    /**
     * Converte uma entidade Parcela para seu DTO de resposta.
     * 
     * @param parcela A parcela a ser convertida
     * @return DTO com todos os dados da parcela
     */
    private ParcelaResponseDTO toParcelaResponseDTO(Parcela parcela) {
        // Busca a data do último pagamento diretamente do repositório de pagamentos (pode ser null)
        java.time.Instant ultimoPagamento = pagamentoRepository.findLastPagamentoDateByParcelaId(parcela.getId());

        return new ParcelaResponseDTO(
                parcela.getId(),
                parcela.getNumeroDaParcela(),
                parcela.getValor(),
                parcela.getValorPago(),
                parcela.getDataVencimento(),
                ultimoPagamento,
                parcela.getStatus()
        );
    }

    /**
     * Converte uma entidade Item para seu DTO de resposta.
     * 
     * @param item O item a ser convertido
     * @return DTO com todos os dados do item
     */
    private ItemResponseDTO toItemResponseDTO(Item item) {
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
