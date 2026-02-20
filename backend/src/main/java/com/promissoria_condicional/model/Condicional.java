package com.promissoria_condicional.model;

import com.promissoria_condicional.model.enums.StatusCondicional;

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
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Representa uma "condicional", onde um cliente leva produtos para experimentar.
 * 
 * <p>Quando o cliente decide comprar os itens a prazo, esta condicional é finalizada
 * e uma nova Promissória é gerada com os itens vendidos.</p>
 * 
 * <p><strong>Ciclo de vida:</strong></p>
 * <ol>
 *   <li>Condicional é criada com status {@code ABERTA}</li>
 *   <li>Itens podem ser adicionados enquanto estiver aberta</li>
 *   <li>Ao finalizar, itens são marcados como vendidos/devolvidos</li>
 *   <li>Se houver itens vendidos, uma promissória é gerada automaticamente</li>
 * </ol>
 */
@Entity
@Table(name = "condicionais")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Condicional {

    /** ID único da condicional (UUID). */
    @Id
    @Setter(AccessLevel.NONE)
    private String id;

    /**
     * Cliente que pegou a condicional.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    /**
     * Data em que o cliente retirou os produtos.
     */
    @Column(nullable = false)
    private LocalDate dataRetirada;

    /**
     * Data limite para o cliente devolver os produtos ou efetuar a compra.
     */
    @Column(nullable = false)
    private LocalDate dataLimiteDevolucao;

    /**
     * Lista de itens que compõem esta condicional.
     * Cada item pode ter quantidade > 1.
     */
    @OneToMany(mappedBy = "condicional", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<Item> itens;

    /**
     * Valor total de todos os itens na condicional (soma de valorUnitario × quantidade).
     */
    @Column(nullable = false)
    private BigDecimal valorTotal;

    /**
     * Status geral da condicional.
     * @see StatusCondicional
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusCondicional status;

    /**
     * ID da Promissória gerada quando a condicional foi finalizada com itens vendidos.
     * Será nulo se nenhum item foi vendido ou se a condicional ainda está aberta.
     */
    @Column(name = "promissoria_gerada_id")
    private String promissoriaGeradaId;

    /** Timestamp de criação do registro. */
    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    /** Timestamp da última atualização do registro. */
    @Column(name = "updated_at", nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;
}
