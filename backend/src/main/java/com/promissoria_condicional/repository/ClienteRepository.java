package com.promissoria_condicional.repository;

import com.promissoria_condicional.model.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface ClienteRepository extends JpaRepository<Cliente, String>, JpaSpecificationExecutor<Cliente> {
    /**
     * Método customizado para verificar se um cliente com um determinado CPF já existe.
     * O Spring Data JPA cria a consulta automaticamente a partir do nome do método.
     * @param cpf O CPF a ser verificado.
     * @return true se o cliente existir, false caso contrário.
     */
    boolean existsByCpf(String cpf);
}
