package com.promissoria_condicional.repository.specification;

import com.promissoria_condicional.model.Condicional;
import com.promissoria_condicional.model.enums.StatusCondicional;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Construtor de critérios de busca dinâmicos para a entidade Condicional.
 */
@Component
public class CondicionalSpecification {

    /**
     * Cria uma especificação que filtra condicionais por um status específico.
     * @param status O status a ser buscado.
     * @return Uma Specification para o repositório.
     */
    public Specification<Condicional> comStatus(StatusCondicional status) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("status"), status);
    }

    /**
     * Cria uma especificação que filtra condicionais com data limite de devolução até uma data específica.
     * @param dataLimite A data máxima para devolução.
     * @return Uma Specification para o repositório.
     */
    public Specification<Condicional> comDataLimiteAte(LocalDate dataLimite) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("dataLimiteDevolucao"), dataLimite);
    }
}
