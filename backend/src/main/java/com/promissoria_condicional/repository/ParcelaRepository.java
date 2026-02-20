package com.promissoria_condicional.repository;

import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ParcelaRepository extends JpaRepository<Parcela, String> {

    /**
     * Busca a Promissória "mãe" de uma Parcela específica.
     * @param parcelaId O ID da parcela.
     * @return Um Optional contendo a Promissória.
     */
    @Query("SELECT p.promissoria FROM Parcela p WHERE p.id = :parcelaId")
    Optional<Promissoria> findPromissoriaByParcelaId(@Param("parcelaId") String parcelaId);

    /**
     * Busca todas as parcelas em aberto (pendentes ou atrasadas) de um cliente,
     * ordenadas pela data de vencimento, da mais antiga para a mais nova.
     * @param clienteId O ID do cliente.
     * @return Uma lista ordenada de parcelas em aberto.
     */
    @Query("SELECT p FROM Parcela p WHERE p.promissoria.cliente.id = :clienteId AND p.status IN ('PENDENTE', 'ATRASADA') ORDER BY p.dataVencimento ASC")
    List<Parcela> findParcelasEmAbertoPorCliente(@Param("clienteId") String clienteId);

    /**
     * Busca todas as parcelas que estão com status PENDENTE e cuja data de vencimento já passou.
     * @param hoje A data atual.
     * @return Uma lista de parcelas vencidas.
     */
    @Query("SELECT p FROM Parcela p JOIN FETCH p.promissoria WHERE p.status = 'PENDENTE' AND p.dataVencimento < :hoje")
    List<Parcela> findParcelasPendentesVencidas(@Param("hoje") LocalDate hoje);

    /**
     * Conta o número de parcelas em atraso (status = 'ATRASADA') de um cliente específico.
     * 
     * @param clienteId O ID do cliente.
     * @return O número de parcelas em atraso.
     */
    @Query("SELECT COUNT(p) FROM Parcela p WHERE p.promissoria.cliente.id = :clienteId AND p.status = 'ATRASADA'")
    Long countParcelasAtrasadasPorCliente(@Param("clienteId") String clienteId);

}
