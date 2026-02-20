package com.promissoria_condicional.mapper;

import com.promissoria_condicional.dto.pagamento.PagamentoResponseDTO;
import com.promissoria_condicional.model.Pagamento;
import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.Cliente;
import jakarta.persistence.EntityNotFoundException;
import org.hibernate.Hibernate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class PagamentoMapper {
    
    private static final Logger logger = LoggerFactory.getLogger(PagamentoMapper.class);

    /**
     * Converte uma entidade Pagamento para um PagamentoResponseDTO.
     * Trata graciosamente casos onde a parcela referenciada não existe mais (pagamento órfão).
     * @param pagamento A entidade a ser convertida.
     * @return O DTO correspondente, ou null se o pagamento for órfão.
     */
    public static PagamentoResponseDTO toResponseDTO(Pagamento pagamento) {
        if (pagamento == null) {
            return null;
        }

        try {
            // Tenta inicializar a parcela de forma segura
            Parcela parcela = pagamento.getParcela();
            if (parcela == null) {
                logger.warn("Pagamento {} tem parcela nula", pagamento.getId());
                return criarDTOOrfao(pagamento);
            }
            
            // Força a inicialização do proxy para detectar EntityNotFoundException
            if (!Hibernate.isInitialized(parcela)) {
                Hibernate.initialize(parcela);
            }
            
            // Navega de forma segura pelos relacionamentos para obter os dados
            Promissoria promissoria = parcela.getPromissoria();
            Cliente cliente = promissoria != null ? promissoria.getCliente() : null;
            
            String nomeCliente = cliente != null ? cliente.getNome() : null;
            String nomeUsuario = pagamento.getUsuario() != null ? pagamento.getUsuario().getNome() : null;
            String clienteId = cliente != null ? cliente.getId() : null;
            String promissoriaId = promissoria != null ? promissoria.getId() : null;

            return new PagamentoResponseDTO(
                    pagamento.getId(),
                    parcela.getId(),
                    clienteId,
                    promissoriaId,
                    nomeCliente,
                    nomeUsuario,
                    pagamento.getValor(),
                    pagamento.getTipo(),
                    pagamento.getDataPagamento(),
                    pagamento.getObservacoes()
            );
        } catch (EntityNotFoundException e) {
            // A parcela referenciada não existe mais no banco - pagamento órfão
            logger.error("Pagamento órfão detectado: {} - Parcela não encontrada. Este pagamento será ignorado.", 
                    pagamento.getId());
            return null; // Retorna null para ser filtrado depois
        } catch (Exception e) {
            logger.error("Erro ao mapear pagamento {}: {}", pagamento.getId(), e.getMessage());
            return null;
        }
    }
    
    /**
     * Cria um DTO para pagamento órfão (sem parcela válida).
     * Mantém os dados básicos do pagamento para possível análise.
     */
    private static PagamentoResponseDTO criarDTOOrfao(Pagamento pagamento) {
        return new PagamentoResponseDTO(
                pagamento.getId(),
                null, // parcelaId
                null, // clienteId
                null, // promissoriaId
                "[Registro Órfão]", // nomeCliente
                pagamento.getUsuario() != null ? pagamento.getUsuario().getNome() : null,
                pagamento.getValor(),
                pagamento.getTipo(),
                pagamento.getDataPagamento(),
                pagamento.getObservacoes()
        );
    }
}
