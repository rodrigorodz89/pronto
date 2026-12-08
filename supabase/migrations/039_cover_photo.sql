-- Migration 039: foto de capa da barbearia (fork Duollab)
--
-- Mostrada no topo da página pública de agendamento (/book/<slug>). O arquivo
-- fica no bucket público `logos`, ao lado do logo (ver app/api/business/cover).
-- A coluna é coberta pelos GRANTs de tabela de businesses (037), então não
-- precisa de GRANT novo; a página pública lê pelo service client.

ALTER TABLE businesses ADD COLUMN IF NOT EXISTS cover_url text;
