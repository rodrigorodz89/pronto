-- Migration 038: padrões brasileiros para negócios novos (fork Duollab)
--
-- O Pronto original nasce em USD, UTC e inglês. Este fork é vendido para
-- barbearias no Brasil, então todo negócio novo já começa em reais, no fuso de
-- Brasília e com notificações em português. Negócios que já existem NÃO mudam:
-- só o valor padrão das colunas é trocado.

ALTER TABLE businesses ALTER COLUMN currency SET DEFAULT 'BRL';
ALTER TABLE businesses ALTER COLUMN timezone SET DEFAULT 'America/Sao_Paulo';
ALTER TABLE businesses ALTER COLUMN notification_language SET DEFAULT 'pt';
-- Código de idioma dos modelos de mensagem do WhatsApp (formato da Meta)
ALTER TABLE businesses ALTER COLUMN wa_template_language SET DEFAULT 'pt_BR';
