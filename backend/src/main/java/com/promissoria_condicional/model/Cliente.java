package com.promissoria_condicional.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import jakarta.persistence.Table;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Representa um cliente no sistema.
 */
@Entity
@EntityListeners(AuditingEntityListener.class)
@Table(name = "clientes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Cliente {

    @Id
    @Setter(AccessLevel.NONE)
    private String id;

    @Column(nullable = false)
    private String nome;

    private String apelido;

    @Column(nullable = false)
    private String telefone;

    @Column(nullable = false, unique = true)
    private String cpf;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String endereco;

    private String localDeTrabalho;

    /**
     * Controla se o cliente está apto a fazer novas promissórias.
     */
    @Column(nullable = false)
    private boolean elegivel;

    /**
     * Indica se o cliente foi desbloqueado manualmente por um gerente/proprietário.
     * Quando true, a rotina automática não re-bloqueia até que ocorra um novo evento.
     */
    @Column(nullable = false, name = "desbloqueio_manual")
    private boolean desbloqueioManual;

    @Column(nullable = false)
    private BigDecimal limiteDeCredito;

    @Column(nullable = false)
    private boolean permiteCobrancaAutomatica;

    @OneToMany(mappedBy = "cliente", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<Promissoria> promissorias;

    @OneToMany(mappedBy = "cliente", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<Condicional> condicionais;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;
}
