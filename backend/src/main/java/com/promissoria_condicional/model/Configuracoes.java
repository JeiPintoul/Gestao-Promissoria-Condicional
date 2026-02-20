package com.promissoria_condicional.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Entidade para armazenar as configurações globais do sistema.
 * Haverá apenas uma linha nesta tabela, com um ID fixo.
 */
@Entity
@Table(name = "configuracoes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Configuracoes {

    @Id
    private String id; // Usaremos um ID fixo, ex: "DEFAULT"

    @Column(nullable = false)
    private BigDecimal creditoPadrao;

    @Column(nullable = false)
    private Integer parcelasPadrao;

    @Column(nullable = false)
    private boolean parcelamentoTravado;

    @Column(nullable = false)
    private Integer backupIntervaloHoras;
}
