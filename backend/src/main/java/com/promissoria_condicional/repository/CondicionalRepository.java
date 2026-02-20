package com.promissoria_condicional.repository;

import com.promissoria_condicional.model.Condicional;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface CondicionalRepository extends JpaRepository<Condicional, String>, JpaSpecificationExecutor<Condicional> {

    /**
     * Busca todas as condicionais de um cliente específico.
     * @param clienteId O ID do cliente.
     * @return Uma lista de condicionais.
     */
    List<Condicional> findByClienteId(String clienteId);

    /**
     * Busca todas as condicionais que estão com status ABERTA e cuja data limite de devolução já passou.
     * @param hoje A data atual.
     * @return Uma lista de condicionais vencidas.
     */
    @Query("SELECT c FROM Condicional c WHERE c.status = 'ABERTA' AND c.dataLimiteDevolucao < :hoje")
    List<Condicional> findCondicionaisAbertasVencidas(@Param("hoje") LocalDate hoje);

    /**
     * Busca uma condicional pela promissória que ela gerou.
     * @param promissoriaId O ID da promissória gerada.
     * @return A condicional que gerou essa promissória, se existir.
     */
    @Query("SELECT c FROM Condicional c WHERE c.promissoriaGeradaId = :promissoriaId")
    Condicional findByPromissoriaGeradaId(@Param("promissoriaId") String promissoriaId);

}
