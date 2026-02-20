-- V1__Criar_Esquema_Inicial.sql
-- Este script cria toda a estrutura inicial do banco de dados.

-- Tabela para os usuários do sistema
CREATE TABLE usuarios (
    id VARCHAR(36) PRIMARY KEY,
    nome VARCHAR(255) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    cargo VARCHAR(50) NOT NULL,
    ativo BOOLEAN NOT NULL,
    created_at TIMESTAMP NOT NULL
);

-- Tabela para os clientes da loja
CREATE TABLE clientes (
    id VARCHAR(36) PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    apelido VARCHAR(100),
    telefone VARCHAR(20) NOT NULL,
    cpf VARCHAR(20) NOT NULL UNIQUE,
    endereco TEXT NOT NULL,
    local_de_trabalho TEXT,
    elegivel BOOLEAN NOT NULL,
    limite_de_credito NUMERIC(10, 2) NOT NULL,
    permite_cobranca_automatica BOOLEAN NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

-- Tabela para as promissórias (dívidas financeiras)
CREATE TABLE promissorias (
    id VARCHAR(36) PRIMARY KEY,
    cliente_id VARCHAR(36) NOT NULL,
    valor_total NUMERIC(10, 2) NOT NULL,
    -- Coluna sequencial por cliente (adicionada para manter referência sequencial das promissórias)
    sequencial INTEGER,
    valor_pago NUMERIC(10, 2) NOT NULL,
    data_emissao DATE NOT NULL,
    data_vencimento DATE NOT NULL,
    status VARCHAR(50) NOT NULL,
    observacoes TEXT,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
);

-- Tabela para as parcelas de uma promissória
CREATE TABLE parcelas (
    id VARCHAR(36) PRIMARY KEY,
    promissoria_id VARCHAR(36) NOT NULL,
    numero_da_parcela INTEGER NOT NULL,
    valor NUMERIC(10, 2) NOT NULL,
    valor_pago NUMERIC(10, 2) NOT NULL,
    data_vencimento DATE NOT NULL,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    FOREIGN KEY (promissoria_id) REFERENCES promissorias(id)
);

-- Tabela para registrar cada transação de pagamento individual
CREATE TABLE pagamentos (
    id VARCHAR(36) PRIMARY KEY,
    parcela_id VARCHAR(36) NOT NULL,
    usuario_id VARCHAR(36) NOT NULL,
    valor NUMERIC(10, 2) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    data_pagamento TIMESTAMP NOT NULL,
    observacoes TEXT,
    estornado BOOLEAN NOT NULL DEFAULT FALSE, -- Novo campo
    pagamento_original_id VARCHAR(36),      -- Novo campo
    created_at TIMESTAMP NOT NULL,
    FOREIGN KEY (parcela_id) REFERENCES parcelas(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Tabela para as condicionais (empréstimo de produtos)
CREATE TABLE condicionais (
    id VARCHAR(36) PRIMARY KEY,
    cliente_id VARCHAR(36) NOT NULL,
    data_retirada DATE NOT NULL,
    data_limite_devolucao DATE NOT NULL,
    valor_total NUMERIC(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    promissoria_gerada_id VARCHAR(36),
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
);

CREATE TABLE configuracoes (
    id VARCHAR(36) PRIMARY KEY,
    credito_padrao NUMERIC(10, 2) NOT NULL,
    parcelas_padrao INTEGER NOT NULL,
    parcelamento_travado BOOLEAN NOT NULL,
    backup_intervalo_horas INTEGER NOT NULL DEFAULT 0
);

-- Tabela para os itens dentro de uma condicional (agora representando itens físicos únicos)
CREATE TABLE itens_condicional (
    id VARCHAR(36) PRIMARY KEY,
    condicional_id VARCHAR(36) NOT NULL,
    descricao_produto VARCHAR(255) NOT NULL,
    valor_unitario NUMERIC(10, 2) NOT NULL,
    codigo_produto VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    FOREIGN KEY (condicional_id) REFERENCES condicionais(id)
);

-- A coluna `sequencial` foi adicionada ao esquema acima.
-- Criamos um índice único para garantir que, por cliente, o valor de `sequencial` seja único.
CREATE UNIQUE INDEX IF NOT EXISTS ux_promissoria_cliente_sequencial ON promissorias(cliente_id, sequencial);
