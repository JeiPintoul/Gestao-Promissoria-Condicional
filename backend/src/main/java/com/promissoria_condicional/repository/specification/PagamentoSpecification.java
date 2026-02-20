package com.promissoria_condicional.repository.specification;

import com.promissoria_condicional.model.Cliente;
import com.promissoria_condicional.model.Pagamento;
import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.enums.TipoPagamento;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;
import jakarta.persistence.criteria.Join;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Construtor de critérios de busca dinâmicos para a entidade Pagamento.
 * Usa a JPA Specification API para criar filtros de forma segura e combinável.
 */
@Component
public class PagamentoSpecification {

    /**
     * Cria uma especificação que filtra pagamentos pelo nome do cliente.
     * Requer joins através das entidades Parcela, Promissoria e Cliente.
     * @param nomeCliente O nome (ou parte do nome) do cliente a ser buscado.
     * @return Uma Specification para o repositório.
     */
    public Specification<Pagamento> comNomeClienteContendo(String nomeCliente) {
        return (root, query, criteriaBuilder) -> {
            query.distinct(true); // Evita resultados duplicados por causa dos joins
            Join<Pagamento, Parcela> parcelaJoin = root.join("parcela");
            Join<Parcela, Promissoria> promissoriaJoin = parcelaJoin.join("promissoria");
            Join<Promissoria, Cliente> clienteJoin = promissoriaJoin.join("cliente");

            return criteriaBuilder.like(criteriaBuilder.lower(clienteJoin.get("nome")), "%" + nomeCliente.toLowerCase() + "%");
        };
    }

    /**
     * Cria uma especificação que filtra pagamentos por um tipo específico.
     * @param tipo O TipoPagamento a ser buscado.
     * @return Uma Specification para o repositório.
     */
    public Specification<Pagamento> comTipo(TipoPagamento tipo) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("tipo"), tipo);
    }

    /**
     * Cria uma especificação que filtra pagamentos com data a partir de um momento inicial.
     * @param dataInicial O Instant de início do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Pagamento> comDataAPartirDe(Instant dataInicial) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.greaterThanOrEqualTo(root.get("dataPagamento"), dataInicial);
    }

    /**
     * Cria uma especificação que filtra pagamentos com data até um momento final.
     * @param dataFinal O Instant final do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Pagamento> comDataAte(Instant dataFinal) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("dataPagamento"), dataFinal);
    }

    /**
     * Cria uma especificação que filtra pagamentos com valor maior ou igual ao valor mínimo.
     * @param valorMinimo O valor mínimo do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Pagamento> comValorMinimo(BigDecimal valorMinimo) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.greaterThanOrEqualTo(root.get("valor"), valorMinimo);
    }

    /**
     * Cria uma especificação que filtra pagamentos com valor menor ou igual ao valor máximo.
     * @param valorMaximo O valor máximo do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Pagamento> comValorMaximo(BigDecimal valorMaximo) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("valor"), valorMaximo);
    }
}
