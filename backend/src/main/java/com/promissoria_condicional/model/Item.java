package com.promissoria_condicional.model;

import com.promissoria_condicional.model.enums.StatusItem;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Representa um item de produto ou serviço que pode estar associado a uma
 * condicional (enquanto o cliente experimenta) ou a uma promissória (após a venda).
 * 
 * <p>O item possui um valor unitário e uma quantidade, permitindo representar
 * múltiplas unidades do mesmo produto em uma única entrada.</p>
 * 
 * <p><strong>Fluxo típico:</strong></p>
 * <ol>
 *   <li>Item é criado com status {@code COM_CLIENTE} ao ser adicionado a uma condicional</li>
 *   <li>Ao finalizar a condicional, o item passa para {@code VENDIDO} ou {@code DEVOLVIDO}</li>
 *   <li>Se vendido, o item será vinculado a uma promissória gerada</li>
 * </ol>
 */
@Entity
@Table(name = "itens")
@Getter
@Setter
@NoArgsConstructor
@EqualsAndHashCode(of = "id")
public class Item {

    /**
     * ID único do item (UUID).
     */
    @Id
    @Setter(AccessLevel.NONE)
    private String id;

    /**
     * Relacionamento com a condicional à qual este item pertence.
     * Pode ser nulo se o item estiver associado diretamente a uma promissória.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "condicional_id")
    private Condicional condicional;

    /**
     * Relacionamento com a promissória à qual este item está vinculado.
     * Será preenchido quando o item for vendido.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "promissoria_id")
    private Promissoria promissoria;

    /**
     * Descrição do produto ou serviço.
     * Ex: "Camiseta Polo Azul M", "Calça Jeans 42"
     */
    @Column(nullable = false)
    private String descricaoProduto;

    /**
     * Valor unitário do produto ou serviço.
     */
    @Column(nullable = false)
    private BigDecimal valorUnitario;

    /**
     * Código do produto (SKU, código de barras, etc.).
     */
    @Column(nullable = false)
    private String codigoProduto;

    /**
     * Quantidade de unidades deste item.
     * Valor padrão: 1.
     */
    @Column(nullable = false)
    private Integer quantidade;

    /**
     * Status atual do item.
     * @see StatusItem
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusItem status;

    /**
     * Construtor completo para criação de novos itens.
     * 
     * @param id Identificador único (UUID)
     * @param condicional Condicional associada (pode ser null)
     * @param promissoria Promissória associada (pode ser null)
     * @param descricaoProduto Descrição do produto
     * @param valorUnitario Valor unitário
     * @param codigoProduto Código do produto
     * @param quantidade Quantidade de unidades
     * @param status Status inicial do item
     */
    public Item(String id, Condicional condicional, Promissoria promissoria,
                String descricaoProduto, BigDecimal valorUnitario, String codigoProduto,
                Integer quantidade, StatusItem status) {
        this.id = id;
        this.condicional = condicional;
        this.promissoria = promissoria;
        this.descricaoProduto = descricaoProduto;
        this.valorUnitario = valorUnitario;
        this.codigoProduto = codigoProduto;
        this.quantidade = quantidade != null ? quantidade : 1;
        this.status = status;
    }

    /**
     * Construtor de conveniência para itens de condicional (sem promissória).
     * 
     * @param id Identificador único (UUID)
     * @param condicional Condicional associada
     * @param descricaoProduto Descrição do produto
     * @param valorUnitario Valor unitário
     * @param codigoProduto Código do produto
     * @param quantidade Quantidade de unidades
     * @param status Status inicial do item
     */
    public Item(String id, Condicional condicional, String descricaoProduto,
                BigDecimal valorUnitario, String codigoProduto, Integer quantidade, StatusItem status) {
        this(id, condicional, null, descricaoProduto, valorUnitario, codigoProduto, quantidade, status);
    }

    /**
     * Calcula o valor total deste item (valorUnitario × quantidade).
     * 
     * @return O valor total do item
     */
    public BigDecimal getValorTotal() {
        return valorUnitario.multiply(new BigDecimal(quantidade));
    }
}
