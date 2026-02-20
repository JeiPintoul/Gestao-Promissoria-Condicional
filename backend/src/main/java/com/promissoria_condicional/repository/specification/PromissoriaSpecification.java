package com.promissoria_condicional.repository.specification;

import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Construtor de critérios de busca dinâmicos para a entidade Promissoria.
 */
@Component
public class PromissoriaSpecification {

    /**
     * Cria uma especificação que filtra promissórias por um status específico.
     * @param status O status a ser buscado.
     * @return Uma Specification para o repositório.
     */
    public Specification<Promissoria> comStatus(StatusPromissoria status) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("status"), status);
    }

    /**
     * Cria uma especificação que filtra promissórias com data de vencimento até uma data limite.
     * @param dataLimite A data máxima de vencimento.
     * @return Uma Specification para o repositório.
     */
    public Specification<Promissoria> comVencimentoAte(LocalDate dataLimite) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("dataVencimento"), dataLimite);
    }

    /**
     * Cria uma especificação que filtra promissórias com data de emissão a partir de uma data.
     * @param dataInicial A data de início do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Promissoria> comEmissaoAPartirDe(LocalDate dataInicial) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.greaterThanOrEqualTo(root.get("dataEmissao"), dataInicial);
    }

    /**
     * Cria uma especificação que filtra promissórias com data de emissão até uma data.
     * @param dataFinal A data final do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Promissoria> comEmissaoAte(LocalDate dataFinal) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("dataEmissao"), dataFinal);
    }

    /**
     * Cria uma especificação que filtra promissórias com valor total maior ou igual ao valor mínimo.
     * @param valorMinimo O valor mínimo do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Promissoria> comValorMinimo(BigDecimal valorMinimo) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.greaterThanOrEqualTo(root.get("valorTotal"), valorMinimo);
    }

    /**
     * Cria uma especificação que filtra promissórias com valor total menor ou igual ao valor máximo.
     * @param valorMaximo O valor máximo do filtro.
     * @return Uma Specification para o repositório.
     */
    public Specification<Promissoria> comValorMaximo(BigDecimal valorMaximo) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("valorTotal"), valorMaximo);
    }
}
