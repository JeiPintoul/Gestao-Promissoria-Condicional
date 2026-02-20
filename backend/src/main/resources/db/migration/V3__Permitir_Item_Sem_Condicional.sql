-- V3__Permitir_Item_Sem_Condicional.sql
-- Este script recria a tabela itens permitindo que condicional_id seja NULL,
-- possibilitando criar itens diretamente em promissórias (sem passar por condicional).

-- SQLite não suporta ALTER COLUMN para remover NOT NULL, então precisamos recriar a tabela.

-- 1. Cria tabela temporária com a nova estrutura (condicional_id nullable)
CREATE TABLE itens_new (
    id VARCHAR(36) PRIMARY KEY,
    condicional_id VARCHAR(36),
    promissoria_id VARCHAR(36),
    descricao_produto TEXT NOT NULL,
    valor_unitario DECIMAL(10,2) NOT NULL,
    codigo_produto VARCHAR(100) NOT NULL,
    quantidade INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL,
    FOREIGN KEY (condicional_id) REFERENCES condicionais(id),
    FOREIGN KEY (promissoria_id) REFERENCES promissorias(id)
);

-- 2. Copia os dados da tabela antiga para a nova
INSERT INTO itens_new (id, condicional_id, promissoria_id, descricao_produto, valor_unitario, codigo_produto, quantidade, status)
SELECT id, condicional_id, promissoria_id, descricao_produto, valor_unitario, codigo_produto, quantidade, status
FROM itens;

-- 3. Remove a tabela antiga
DROP TABLE itens;

-- 4. Renomeia a nova tabela
ALTER TABLE itens_new RENAME TO itens;

-- 5. Recria os índices
CREATE INDEX IF NOT EXISTS idx_itens_condicional_id ON itens(condicional_id);
CREATE INDEX IF NOT EXISTS idx_itens_promissoria_id ON itens(promissoria_id);
CREATE INDEX IF NOT EXISTS idx_itens_status ON itens(status);
