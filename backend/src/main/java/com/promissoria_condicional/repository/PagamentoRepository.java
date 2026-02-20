package com.promissoria_condicional.repository;

import com.promissoria_condicional.model.Pagamento;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PagamentoRepository extends JpaRepository<Pagamento, String>, JpaSpecificationExecutor<Pagamento> {

    /**
     * Busca todos os pagamentos associados a uma parcela específica.
     * @param parcelaId O ID da parcela.
     * @return Uma lista de pagamentos.
     */
    List<Pagamento> findByParcelaId(String parcelaId);

    /**
     * Busca uma página de pagamentos de um cliente específico, navegando através das entidades.
     * A ordenação é fornecida dinamicamente pelo objeto Pageable.
     * @param clienteId O ID do cliente.
     * @param pageable Objeto que contém as informações de paginação e ordenação.
     * @return Uma página de pagamentos.
     */
    @Query("SELECT p FROM Pagamento p WHERE p.parcela.promissoria.cliente.id = :clienteId")
    Page<Pagamento> findByClienteId(@Param("clienteId") String clienteId, Pageable pageable);

    /**
     * Método otimizado e seguro para verificar se um pagamento já foi estornado.
     * Ele busca por um pagamento do tipo ESTORNO que referencie o ID do pagamento original.
     * @param pagamentoOriginalId O ID do pagamento que se deseja verificar.
     * @return true se um estorno para este pagamento já existe.
     */
    boolean existsByPagamentoOriginalId(String pagamentoOriginalId);

    /**
     * Retorna a data/hora do último pagamento para a parcela especificada.
     */
    @Query("SELECT MAX(p.dataPagamento) FROM Pagamento p WHERE p.parcela.id = :parcelaId")
    java.time.Instant findLastPagamentoDateByParcelaId(@Param("parcelaId") String parcelaId);

    /**
     * Encontra IDs de pagamentos órfãos (cuja parcela não existe mais).
     * Usa uma query nativa pois não é possível fazer LEFT JOIN em entidades inexistentes via JPQL.
     */
    @Query(value = "SELECT p.id FROM pagamentos p WHERE p.parcela_id NOT IN (SELECT pa.id FROM parcelas pa)", nativeQuery = true)
    List<String> findOrphanPagamentoIds();

    /**
     * Deleta pagamentos pelos IDs.
     */
    void deleteAllByIdIn(List<String> ids);

}
