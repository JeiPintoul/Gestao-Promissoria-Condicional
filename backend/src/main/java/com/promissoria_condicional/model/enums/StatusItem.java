package com.promissoria_condicional.model.enums;

/**
 * Representa o status de um item que pode estar em uma condicional ou promissória.
 * 
 * <ul>
 *   <li>{@link #COM_CLIENTE} - O item está fisicamente com o cliente (em uma condicional aberta).</li>
 *   <li>{@link #DEVOLVIDO} - O item foi devolvido pelo cliente (condicional finalizada sem venda).</li>
 *   <li>{@link #VENDIDO} - O item foi vendido ao cliente (associado a uma promissória).</li>
 * </ul>
 */
public enum StatusItem {
    /** O item está fisicamente com o cliente, aguardando decisão de compra ou devolução. */
    COM_CLIENTE,
    
    /** O item foi devolvido pelo cliente após período de experiência. */
    DEVOLVIDO,
    
    /** O item foi vendido e está vinculado a uma promissória. */
    VENDIDO
}
