-- 001_initial_schema.sql
-- Base multi-tenant para ingestão centralizada do PNCP (LicitRadar)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Catálogo único de editais do PNCP
CREATE TABLE IF NOT EXISTS editais_pncp (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_controle_pncp TEXT NOT NULL UNIQUE,
    uf CHAR(2),
    esfera TEXT CHECK (esfera IN ('FEDERAL', 'ESTADUAL', 'MUNICIPAL', 'NAO_INFORMADO')),
    orgao_razao_social TEXT NOT NULL,
    objeto_compra TEXT NOT NULL,
    valor_estimado NUMERIC(15, 2) NOT NULL DEFAULT 0,
    link_origem TEXT,
    data_publicacao TIMESTAMPTZ,
    resumo_ia TEXT,
    payload_raw JSONB NOT NULL DEFAULT '{}'::jsonb,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_editais_pncp_uf_data
    ON editais_pncp (uf, data_publicacao DESC);

CREATE INDEX IF NOT EXISTS idx_editais_pncp_valor
    ON editais_pncp (valor_estimado);

-- 2. Controle de cursor/estado do coletor (evita varredura duplicada e 429)
CREATE TABLE IF NOT EXISTS ingestao_estado (
    fonte TEXT PRIMARY KEY,
    ultimo_cursor TEXT,
    ultima_execucao_em TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'ok', 'error')),
    ultimo_erro TEXT,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO ingestao_estado (fonte, status)
VALUES ('pncp', 'idle')
ON CONFLICT (fonte) DO NOTHING;

-- 3. Empresas clientes (tenants)
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    plano TEXT NOT NULL DEFAULT 'trial' CHECK (plano IN ('trial', 'starter', 'pro', 'enterprise')),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Perfis de busca por tenant
CREATE TABLE IF NOT EXISTS tenant_perfis_busca (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    nome_perfil TEXT NOT NULL DEFAULT 'Principal',
    cnaes TEXT[] NOT NULL DEFAULT '{}',
    ufs TEXT[] NOT NULL DEFAULT '{}',
    keywords_incluir TEXT[] NOT NULL DEFAULT '{}',
    keywords_excluir TEXT[] NOT NULL DEFAULT '{}',
    valor_min NUMERIC(15, 2) NOT NULL DEFAULT 0,
    valor_max NUMERIC(15, 2),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenant_perfis_tenant
    ON tenant_perfis_busca (tenant_id) WHERE ativo = TRUE;

-- 5. Matches e controle de alerta (idempotente: 1 match por tenant + edital)
CREATE TABLE IF NOT EXISTS tenant_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    edital_id UUID NOT NULL REFERENCES editais_pncp(id) ON DELETE CASCADE,
    score NUMERIC(5, 2) NOT NULL DEFAULT 0,
    motivo_match TEXT,
    status_alerta TEXT NOT NULL DEFAULT 'pendente'
        CHECK (status_alerta IN ('pendente', 'enviado', 'falhou', 'ignorado')),
    enviado_em TIMESTAMPTZ,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, edital_id)
);

CREATE INDEX IF NOT EXISTS idx_tenant_matches_fila
    ON tenant_matches (status_alerta, criado_em ASC)
    WHERE status_alerta = 'pendente';
