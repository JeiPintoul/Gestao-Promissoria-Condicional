package com.promissoria_condicional.repository;

import com.promissoria_condicional.model.Configuracoes;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repositório para gerenciar as configurações do sistema.
 * Permite obter e atualizar as configurações de crédito, parcelas e parcelamento.
 */
@Repository
public interface ConfiguracoesRepository extends JpaRepository<Configuracoes, String> {
}
