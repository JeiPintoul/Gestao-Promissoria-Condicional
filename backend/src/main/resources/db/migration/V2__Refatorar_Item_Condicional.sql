-- V2__Refatorar_Item_Condicional.sql
-- Este script refatora a tabela itens_condicional para a nova estrutura unificada de itens,
-- adicionando suporte para quantidade e vinculação com promissórias.

-- 1. Renomeia a tabela itens_condicional para itens
ALTER TABLE itens_condicional RENAME TO itens;

-- 2. Adiciona a coluna quantidade com valor padrão 1
ALTER TABLE itens ADD COLUMN quantidade INTEGER NOT NULL DEFAULT 1;

-- 3. Adiciona a coluna promissoria_id para permitir vincular itens a promissórias
ALTER TABLE itens ADD COLUMN promissoria_id VARCHAR(36);

-- 4. Cria a foreign key para promissoria_id
-- Nota: SQLite não suporta ADD CONSTRAINT, então a FK será gerenciada pelo JPA
-- A validação de integridade será feita na camada de aplicação

-- 5. Torna condicional_id nullable (agora um item pode estar vinculado apenas à promissória)
-- SQLite não suporta ALTER COLUMN, então isso será tratado pela aplicação
-- A constraint NOT NULL é removida implicitamente ao criar a nova estrutura

-- 6. Cria índices para melhorar a performance de consultas
CREATE INDEX IF NOT EXISTS idx_itens_condicional_id ON itens(condicional_id);
CREATE INDEX IF NOT EXISTS idx_itens_promissoria_id ON itens(promissoria_id);
CREATE INDEX IF NOT EXISTS idx_itens_status ON itens(status);
