package com.promissoria_condicional.repository;

import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface PromissoriaRepository extends JpaRepository<Promissoria, String>, JpaSpecificationExecutor<Promissoria> {

    /**
     * Busca todas as promissórias de um cliente específico.
     * @param clienteId O ID do cliente.
     * @return Uma lista de promissórias.
     */
    List<Promissoria> findByClienteId(String clienteId);

    /**
     * Busca promissórias que possuem parcelas com status dentro da lista informada.
     * Usa JOIN FETCH para carregar as parcelas junto com a promissória (evita LazyInitializationException).
     * Útil para rotinas de atualização de status.
     * @param statusList Lista de status de parcelas a buscar.
     * @return Lista de promissórias que possuem parcelas com os status informados.
     */
    @Query("SELECT DISTINCT p FROM Promissoria p JOIN FETCH p.parcelas parc WHERE parc.status IN :statusList")
    List<Promissoria> findByParcelasStatusIn(@Param("statusList") List<StatusPromissoria> statusList);

    /**
     * Calcula o saldo devedor total de um cliente somando o (valorTotal - valorPago)
     * de todas as suas promissórias que não estão com status PAGA.
     * @param clienteId O ID do cliente.
     * @return O valor total do saldo devedor.
     */
    @Query("SELECT SUM(p.valorTotal - p.valorPago) FROM Promissoria p WHERE p.cliente.id = :clienteId AND p.status NOT IN ('PAGA', 'PAGA_COM_ATRASO')")
    BigDecimal getSaldoDevedorPorCliente(@Param("clienteId") String clienteId);

    /**
     * Calcula o saldo devedor ATRASADO de um cliente.
     * @param clienteId O ID do cliente.
     * @return O valor total da dívida atrasada.
     */
    @Query("SELECT SUM(p.valorTotal - p.valorPago) FROM Promissoria p WHERE p.cliente.id = :clienteId AND p.status = 'ATRASADA'")
    BigDecimal getSaldoAtrasadoPorCliente(@Param("clienteId") String clienteId);

    /**
     * Retorna o maior valor de `sequencial` já atribuído para um determinado cliente.
     * Usado para calcular o próximo número sequencial a ser atribuído.
     */
    @Query("SELECT MAX(p.sequencial) FROM Promissoria p WHERE p.cliente.id = :clienteId")
    Integer findMaxSequencialByClienteId(@Param("clienteId") String clienteId);
}
