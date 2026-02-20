package com.promissoria_condicional.model; // O pacote pode ser diferente no seu projeto

import com.promissoria_condicional.model.enums.StatusPromissoria;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Representa uma única parcela de uma Promissória.
 */
@Entity
@Table(name = "parcelas")
@Getter
@Setter
@NoArgsConstructor
@EqualsAndHashCode(of = "id")
public class Parcela {

    @Id
    @Setter(AccessLevel.NONE)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "promissoria_id", nullable = false)
    private Promissoria promissoria;

    @Column(nullable = false)
    private int numeroDaParcela;

    @Column(nullable = false)
    private BigDecimal valor;

    @Column(nullable = false)
    private BigDecimal valorPago;

    @Column(nullable = false)
    private LocalDate dataVencimento;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusPromissoria status;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;

    @OneToMany(mappedBy = "parcela", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<Pagamento> pagamentos = new ArrayList<>();
    
    /**
     * Construtor completo para criação de parcelas.
     */
    public Parcela(String id, Promissoria promissoria, int numeroDaParcela, BigDecimal valor,
                   BigDecimal valorPago, LocalDate dataVencimento, StatusPromissoria status,
                   Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.promissoria = promissoria;
        this.numeroDaParcela = numeroDaParcela;
        this.valor = valor;
        this.valorPago = valorPago;
        this.dataVencimento = dataVencimento;
        this.status = status;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.pagamentos = new ArrayList<>();
    }
}
