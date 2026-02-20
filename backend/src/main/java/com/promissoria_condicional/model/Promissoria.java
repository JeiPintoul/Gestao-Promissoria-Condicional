package com.promissoria_condicional.model;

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
 * Representa uma promissória, um compromisso de pagamento de um cliente.
 * 
 * <p>Uma promissória pode ser gerada de duas formas:</p>
 * <ol>
 *   <li>Diretamente, através do cadastro manual</li>
 *   <li>Automaticamente, a partir da finalização de uma condicional com itens vendidos</li>
 * </ol>
 * 
 * <p>A promissória contém parcelas para controle do pagamento e pode ter
 * itens associados descrevendo os produtos/serviços que foram vendidos.</p>
 */
@Entity
@Table(name = "promissorias")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Promissoria {

    @Id
    @Setter(AccessLevel.NONE)
    private String id;

    /**
     * Cliente responsável pelo pagamento desta promissória.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    /**
     * Valor total da promissória (soma dos valores dos itens ou valor informado manualmente).
     */
    @Column(nullable = false)
    private BigDecimal valorTotal;

    /**
     * Valor total que já foi pago para esta promissória.
     * Atualizado automaticamente quando pagamentos são registrados.
     */
    @Column(nullable = false)
    private BigDecimal valorPago;

    /**
     * Data em que a promissória foi emitida.
     */
    @Column(nullable = false)
    private LocalDate dataEmissao;

    /**
     * Data de vencimento final da promissória.
     * Para promissórias parceladas, corresponde à data da última parcela.
     */
    @Column(nullable = false)
    private LocalDate dataVencimento;

    /**
     * Status geral da promissória.
     * @see StatusPromissoria
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusPromissoria status;

    /**
     * Observações adicionais sobre a promissória.
     */
    @Column(columnDefinition = "TEXT")
    private String observacoes;

    /**
     * Lista de parcelas para controle do pagamento.
     */
    @OneToMany(mappedBy = "promissoria", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<Parcela> parcelas;

    /**
     * Lista de itens vendidos associados a esta promissória.
     * Pode ser vazia para promissórias criadas manualmente sem detalhamento de itens.
     */
    @OneToMany(mappedBy = "promissoria", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Item> itens;

    /**
     * Número sequencial legível por cliente (1, 2, 3...).
     * Usado para identificação mais amigável nas interfaces.
     * Único por combinação de (cliente_id, sequencial).
     */
    @Column(nullable = false)
    private Integer sequencial;

    /** Timestamp de criação do registro. */
    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    /** Timestamp da última atualização do registro. */
    @Column(name = "updated_at", nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;

    /**
     * Construtor para criação de promissórias sem lista de itens (compatibilidade).
     */
    public Promissoria(String id, Cliente cliente, BigDecimal valorTotal, BigDecimal valorPago,
                       LocalDate dataEmissao, LocalDate dataVencimento, StatusPromissoria status,
                       String observacoes, List<Parcela> parcelas, Integer sequencial,
                       Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.cliente = cliente;
        this.valorTotal = valorTotal;
        this.valorPago = valorPago;
        this.dataEmissao = dataEmissao;
        this.dataVencimento = dataVencimento;
        this.status = status;
        this.observacoes = observacoes;
        this.parcelas = parcelas;
        this.itens = null;
        this.sequencial = sequencial;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
}
