package com.promissoria_condicional.model.enums;

/**
 * Enum para representar os possíveis status de uma Condicional.
 */
public enum StatusCondicional {
    ABERTA,      // O cliente está com os produtos dentro do prazo.
    FINALIZADA,  // Todos os produtos foram devolvidos ou comprados.
    VENCIDA      // O prazo de devolução expirou e há itens pendentes.
}
