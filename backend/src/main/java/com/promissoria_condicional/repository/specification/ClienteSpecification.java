package com.promissoria_condicional.repository.specification;

import com.promissoria_condicional.model.Cliente;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

/**
 * Construtor de critérios de busca dinâmicos para a entidade Cliente.
 * Usa a JPA Specification API para criar filtros de forma segura.
 */
@Component
public class ClienteSpecification {

    /**
     * Cria uma especificação que filtra clientes cujo nome contém o texto fornecido (ignorando maiúsculas/minúsculas).
     * @param nome O texto a ser buscado no nome do cliente.
     * @return Uma Specification para ser usada pelo repositório.
     */
    public Specification<Cliente> nomeContem(String nome) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.like(criteriaBuilder.lower(root.get("nome")), "%" + nome.toLowerCase() + "%");
    }

    /**
     * Cria uma especificação que filtra clientes cujo CPF corresponde exatamente ao texto fornecido.
     * @param cpf O CPF a ser buscado.
     * @return Uma Specification para ser usada pelo repositório.
     */
    public Specification<Cliente> cpfIgualA(String cpf) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("cpf"), cpf);
    }

    /**
     * Cria uma especificação que filtra clientes cujo telefone contém os números fornecidos.
     * @param telefone Os números a serem buscados no telefone do cliente.
     * @return Uma Specification para ser usada pelo repositório.
     */
    public Specification<Cliente> telefoneContem(String telefone) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.like(root.get("telefone"), "%" + telefone + "%");
    }

    /**
     * Cria uma especificação que filtra clientes pelo status de elegibilidade.
     * @param elegivel O status de elegibilidade (true ou false).
     * @return Uma Specification para ser usada pelo repositório.
     */
    public Specification<Cliente> comElegibilidade(boolean elegivel) {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("elegivel"), elegivel);
    }
}
